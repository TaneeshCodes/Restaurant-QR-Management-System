import {
  getServerKitchenOrders,
  getServerMenu,
  getServerOrdersBySession,
  getServerTableRequests,
  getServerTableState,
  getServerTablesOverview,
  subscribeServerEvents,
} from '@/lib/server/store';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const sessionId = searchParams.get('sessionId');
  const restaurantSlug = searchParams.get('restaurantSlug');
  const tableCode = searchParams.get('tableCode');

  const encoder = new TextEncoder();
  let unsubscribe: (() => void) | null = null;
  let heartbeat: ReturnType<typeof setInterval> | null = null;

  const stream = new ReadableStream({
    start(controller) {
      const sendPayload = (payload: unknown) => {
        try {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(payload)}\n\n`)
          );
        } catch {
          // Stream closed
        }
      };

      // Send initial snapshot immediately
      if (sessionId) {
        sendPayload({
          type: 'orders',
          orders: getServerOrdersBySession(sessionId),
        });
      } else if (restaurantSlug) {
        sendPayload({
          type: 'kitchen',
          orders: getServerKitchenOrders(restaurantSlug),
          requests: getServerTableRequests(restaurantSlug),
          menu: getServerMenu(restaurantSlug),
          tables: getServerTablesOverview(restaurantSlug),
        });
      }

      unsubscribe = subscribeServerEvents((event) => {
        if (sessionId) {
          if (
            event.type === 'orders' &&
            (!event.sessionId || event.sessionId === sessionId)
          ) {
            sendPayload({
              type: 'orders',
              orders: getServerOrdersBySession(sessionId),
            });
          } else if (
            event.type === 'menu' &&
            restaurantSlug &&
            event.restaurantSlug === restaurantSlug
          ) {
            sendPayload({
              type: 'menu',
              menu: getServerMenu(restaurantSlug),
            });
          } else if (
            event.type === 'table' &&
            restaurantSlug &&
            tableCode &&
            event.restaurantSlug === restaurantSlug
          ) {
            sendPayload({
              type: 'table',
              tableState: getServerTableState(restaurantSlug, tableCode),
            });
          }
        } else if (restaurantSlug && event.restaurantSlug === restaurantSlug) {
          sendPayload({
            type: 'kitchen',
            orders: getServerKitchenOrders(restaurantSlug),
            requests: getServerTableRequests(restaurantSlug),
            menu: getServerMenu(restaurantSlug),
            tables: getServerTablesOverview(restaurantSlug),
          });
        }
      });

      heartbeat = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(': ping\n\n'));
        } catch {
          // Stream closed
        }
      }, 20000);
    },
    cancel() {
      if (heartbeat) clearInterval(heartbeat);
      if (unsubscribe) unsubscribe();
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    },
  });
}
