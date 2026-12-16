'use client';

import { ChefHat, Lock } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

interface KitchenLoginGateProps {
  restaurantName: string;
}

export function KitchenLoginGate({ restaurantName }: KitchenLoginGateProps) {
  const router = useRouter();
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passcode.trim() || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/kitchen/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? 'Incorrect passcode.');
        return;
      }
      router.refresh();
    } catch {
      setError('Unable to sign in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main
      className="kitchen-glass flex min-h-screen items-center justify-center px-4 py-12"
      data-theme="dark"
    >
      <div
        className="w-full max-w-sm rounded-[20px] border bg-[var(--bg-card)] p-6"
        style={{
          borderColor: 'var(--hairline)',
          boxShadow: 'var(--shadow-sm)',
          backdropFilter: 'blur(14px)',
        }}
      >
        <div className="flex items-center gap-3">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-[12px] bg-[#2563EB] text-white">
            <ChefHat className="h-5 w-5" strokeWidth={1.9} />
          </span>
          <div>
            <h1 className="font-display text-[19px] font-semibold text-[var(--text-primary)]">
              {restaurantName}
            </h1>
            <p className="text-[12px] text-[var(--text-muted)]">
              Kitchen Staff Access
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          <div>
            <label
              htmlFor="kitchen-passcode"
              className="mb-1.5 block text-[12px] font-medium text-[var(--text-secondary)]"
            >
              Staff Passcode
            </label>
            <div
              className="flex h-11 items-center gap-2 rounded-[10px] border bg-[var(--bg-page)] px-3"
              style={{ borderColor: 'var(--hairline)' }}
            >
              <Lock className="h-4 w-4 text-[var(--text-muted)]" />
              <input
                id="kitchen-passcode"
                type="password"
                autoFocus
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="Enter kitchen passcode"
                className="h-full w-full bg-transparent text-[14px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <p className="text-[12px] font-medium text-red-400">{error}</p>
          )}

          <button
            type="submit"
            disabled={submitting || !passcode.trim()}
            className="flex h-11 w-full items-center justify-center rounded-[10px] bg-[#2563EB] text-[14px] font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {submitting ? 'Verifying...' : 'Unlock Kitchen Display'}
          </button>
        </form>
      </div>
    </main>
  );
}
