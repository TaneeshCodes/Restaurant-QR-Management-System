'use client';

import { Phone, X } from 'lucide-react';
import { useState } from 'react';
import { apiClient } from '@/lib/api';

interface OtpModalProps {
  open: boolean;
  onClose: () => void;
  onVerified: (maskedPhone: string) => void;
}

export function OtpModal({ open, onClose, onVerified }: OtpModalProps) {
  const [step, setStep] = useState<'phone' | 'code'>('phone');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleSendOtp = (e: React.FormEvent) => {
    e.preventDefault();
    const digits = phone.replace(/\D/g, '');
    if (digits.length !== 10) {
      setError('Enter a 10-digit mobile number.');
      return;
    }
    setError(null);
    setStep('code');
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      const res = await apiClient.verifyOtp(phone, code);
      if (res.verified) {
        onVerified(res.maskedPhone);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="animate-backdrop-fade fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="otp-modal-title"
      onClick={onClose}
    >
      <div
        className="animate-sheet-rise w-full max-w-[440px] rounded-t-[20px] border bg-[var(--bg-card)] p-5 sm:rounded-[20px]"
        style={{
          borderColor: 'var(--hairline)',
          boxShadow: 'var(--shadow-float)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] bg-[var(--bg-raised)] text-[var(--text-primary)]">
              <Phone className="h-[18px] w-[18px]" strokeWidth={1.5} />
            </span>
            <div>
              <h2
                id="otp-modal-title"
                className="text-[16px] font-semibold text-[var(--text-primary)]"
              >
                Verify your mobile number
              </h2>
              <p className="text-[12px] text-[var(--text-muted)]">
                Required once per table session
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close verification"
            className="inline-flex h-11 w-11 items-center justify-center rounded-[10px] text-[var(--text-secondary)] hover:bg-[var(--bg-raised)]"
          >
            <X className="h-5 w-5" strokeWidth={1.5} />
          </button>
        </div>

        {step === 'phone' ? (
          <form onSubmit={handleSendOtp} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="guest-phone"
                className="block text-[13px] font-medium text-[var(--text-secondary)]"
              >
                Mobile number
              </label>
              <div
                className="mt-1.5 flex h-12 items-center gap-2 rounded-[10px] border bg-[var(--bg-page)] px-3.5 focus-within:border-[var(--accent)]"
                style={{ borderColor: 'var(--hairline)' }}
              >
                <span className="font-mono text-[14px] text-[var(--text-muted)]">
                  +91
                </span>
                <input
                  id="guest-phone"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                  placeholder="9876543210"
                  autoFocus
                  className="h-full w-full bg-transparent font-mono text-[15px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
                />
              </div>
            </div>

            {error && (
              <p role="alert" className="text-[13px] font-medium text-[var(--negative)]">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="flex h-12 w-full items-center justify-center rounded-[10px] bg-[var(--accent)] text-[15px] font-medium text-[var(--accent-fg)] transition-colors duration-150 hover:bg-[var(--accent-hover)]"
            >
              Send OTP
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerify} className="mt-5 space-y-4">
            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="otp-code"
                  className="block text-[13px] font-medium text-[var(--text-secondary)]"
                >
                  Enter 4-digit code sent to +91 {phone}
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setStep('phone');
                    setCode('');
                    setError(null);
                  }}
                  className="text-[12px] font-medium text-[var(--accent)]"
                >
                  Change
                </button>
              </div>
              <input
                id="otp-code"
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                placeholder="1234"
                autoFocus
                className="mt-1.5 h-12 w-full rounded-[10px] border bg-[var(--bg-page)] px-3.5 text-center font-mono text-[18px] tracking-[0.3em] text-[var(--text-primary)] placeholder:tracking-normal placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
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
              {isSubmitting ? 'Verifying...' : 'Verify and place order'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
