'use client';

import { KeyRound } from 'lucide-react';
import { useState } from 'react';
import { apiClient } from '@/lib/api';
import type { Restaurant, TableSession } from '@/types';

interface JoinTablePinScreenProps {
  restaurant: Restaurant;
  tableCode: string;
  sessionId: string;
  onJoined: (session: TableSession) => void;
}

export function JoinTablePinScreen({
  restaurant,
  tableCode,
  sessionId,
  onJoined,
}: JoinTablePinScreenProps) {
  const [pin, setPin] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pin.length !== 4) {
      setError('Enter the 4-digit table PIN.');
      return;
    }
    setError(null);
    setIsSubmitting(true);
    try {
      const updated = await apiClient.joinWithPin(sessionId, pin);
      onJoined(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to join table.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-[80vh] max-w-[440px] flex-col justify-center px-5 py-8">
      <div
        className="rounded-[16px] border bg-[var(--bg-card)] p-6"
        style={{
          borderColor: 'var(--hairline)',
          boxShadow: 'var(--shadow-sm)',
        }}
      >
        <div className="flex items-center gap-3">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-[10px] bg-[var(--bg-raised)] text-[var(--text-primary)]">
            <KeyRound className="h-5 w-5" strokeWidth={1.5} />
          </span>
          <div>
            <p className="font-mono text-[12px] text-[var(--text-muted)]">
              {restaurant.name} · {tableCode.toUpperCase()}
            </p>
            <h1 className="text-[18px] font-semibold text-[var(--text-primary)]">
              Join active table session
            </h1>
          </div>
        </div>

        <p className="mt-3 text-[14px] leading-5 text-[var(--text-secondary)]">
          A group is already ordering at this table. Enter the 4-digit table PIN
          shown on their screen or ask your server.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="table-pin" className="sr-only">
              4-digit table PIN
            </label>
            <input
              id="table-pin"
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
              placeholder="••••"
              autoFocus
              className="h-14 w-full rounded-[10px] border bg-[var(--bg-page)] px-4 text-center font-mono text-[24px] tracking-[0.45em] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
              style={{ borderColor: 'var(--hairline)' }}
            />
          </div>

          {error && (
            <p role="alert" className="text-[13px] font-medium text-[var(--negative)]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="flex h-12 w-full items-center justify-center rounded-[10px] bg-[var(--accent)] text-[15px] font-medium text-[var(--accent-fg)] transition-colors duration-150 hover:bg-[var(--accent-hover)] disabled:opacity-60"
          >
            {isSubmitting ? 'Joining table...' : 'Join table'}
          </button>
        </form>
      </div>
    </main>
  );
}
