import { isKitchenAuthorized } from '@/lib/server/kitchenAuth';
import {
  getServerKitchenOrders,
  getServerMenu,
  getServerOrdersBySession,
  getServerSessionBillState,
  getServerTableRequests,
  getServerTableState,
  getServerTablesOverview,
  subscribeServerEvents,
} from '@/lib/server/store';
import { isSupabaseEnabled } from '@/lib/server/supabase';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const sessionId = searchParams.get('sessionId');
  const restaurantSlug = searchParams.get('restaurantSlug');
  const tableCode = searchParams.get('tableCode');

  // Kitchen-wide SSE stream requires kitchen authentication
  if (!sessionId && restaurantSlug && !(await isKitchenAuthorized())) {
    return new Response('Unauthorized', { status: 401 });
  }

  const encoder = new TextEncoder();
  let unsubscribe: (() => void) | null = null;
  let heartbeat: ReturnType<typeof setInterval> | null = null;
  let supabasePoller: ReturnType<typeof setInterval> | null = null;
  let closed = false;

  const stream = new ReadableStream({
    async start(controller) {
      let lastOrdersJson = '';
      let lastKitchenJson = '';
      let lastMenuJson = '';
      let lastTableJson = '';

      const sendPayload = (payload: unknown) => {
        if (closed) return;
        try {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(payload)}\n\n`)
          );
        } catch {
          // Stream closed
        }
      };

      const pushSessionOrders = async () => {
        if (!sessionId || closed) return;
        const [orders, sessionState] = await Promise.all([
          getServerOrdersBySession(sessionId),
          getServerSessionBillState(sessionId),
        ]);
        const payload = { type: 'orders', orders, sessionState };
        const json = JSON.stringify(payload);
        if (json !== lastOrdersJson) {
          lastOrdersJson = json;
          sendPayload(payload);
        }
      };

      const pushMenuSnapshot = async () => {
        if (!restaurantSlug || closed) return;
        const menu = await getServerMenu(restaurantSlug);
        const payload = { type: 'menu', menu };
        const json = JSON.stringify(payload);
        if (json !== lastMenuJson) {
          lastMenuJson = json;
          sendPayload(payload);
        }
      };

      const pushTableSnapshot = async () => {
        if (!restaurantSlug || !tableCode || closed) return;
        const tableState = await getServerTableState(restaurantSlug, tableCode);
        const payload = { type: 'table', tableState };
        const json = JSON.stringify(payload);
        if (json !== lastTableJson) {
          lastTableJson = json;
          sendPayload(payload);
        }
      };

      const pushKitchenSnapshot = async () => {
        if (!restaurantSlug || closed) return;
        const [orders, requests, menu, tables] = await Promise.all([
          getServerKitchenOrders(restaurantSlug),
          getServerTableRequests(restaurantSlug),
          getServerMenu(restaurantSlug),
          getServerTablesOverview(restaurantSlug),
        ]);
        const payload = { type: 'kitchen', orders, requests, menu, tables };
        const json = JSON.stringify(payload);
        if (json !== lastKitchenJson) {
          lastKitchenJson = json;
          sendPayload(payload);
        }
      };

      // Send initial snapshot immediately
      try {
        if (sessionId) {
          await Promise.all([
            pushSessionOrders(),
            pushMenuSnapshot(),
            pushTableSnapshot(),
          ]);
        } else if (restaurantSlug) {
          await pushKitchenSnapshot();
        }
      } catch {
        // Ignore initial fetch errors; poller/next event will retry
      }

      unsubscribe = subscribeServerEvents((event) => {
        void (async () => {
          if (closed) return;
          if (sessionId) {
            if (
              (event.type === 'orders' || event.type === 'requests') &&
              (!event.sessionId || event.sessionId === sessionId)
            ) {
              await pushSessionOrders();
            } else if (
              event.type === 'menu' &&
              restaurantSlug &&
              event.restaurantSlug === restaurantSlug
            ) {
              await pushMenuSnapshot();
            } else if (
              event.type === 'table' &&
              restaurantSlug &&
              tableCode &&
              event.restaurantSlug === restaurantSlug
            ) {
              await pushTableSnapshot();
            }
          } else if (restaurantSlug && event.restaurantSlug === restaurantSlug) {
            await pushKitchenSnapshot();
          }
        })();
      });

      // When backed by Supabase across separate Vercel deployments, poll DB for cross-instance updates
      if (isSupabaseEnabled()) {
        let polling = false;
        supabasePoller = setInterval(() => {
          if (closed || polling) return;
          polling = true;
          void (async () => {
            try {
              if (sessionId) {
                await Promise.all([
                  pushSessionOrders(),
                  pushMenuSnapshot(),
                  pushTableSnapshot(),
                ]);
              } else if (restaurantSlug) {
                await pushKitchenSnapshot();
              }
            } catch {
              // Ignore transient polling errors
            } finally {
              polling = false;
            }
          })();
        }, 1000);
      }

      heartbeat = setInterval(() => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(': ping\n\n'));
        } catch {
          // Stream closed
        }
      }, 20000);
    },
    cancel() {
      closed = true;
      if (heartbeat) clearInterval(heartbeat);
      if (supabasePoller) clearInterval(supabasePoller);
      if (unsubscribe) unsubscribe();
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'X-Accel-Buffering': 'no',
      Connection: 'keep-alive',
    },
  });
}
