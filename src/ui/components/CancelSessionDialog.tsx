import { useEffect, useRef, useState } from 'react';
import { previewRefund, type Booking } from '../../engine';
import { formatSlot } from '../formatTime';

interface CancelSessionDialogProps {
  booking: Booking | null;
  skillTitle: string;
  durationMin: number;
  onConfirm: (bookingId: string) => { ok: boolean; error?: string };
  onClose: () => void;
}

export function CancelSessionDialog({
  booking,
  skillTitle,
  durationMin,
  onConfirm,
  onClose,
}: CancelSessionDialogProps) {
  const [inlineError, setInlineError] = useState<string | null>(null);
  const confirmBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    setInlineError(null);
  }, [booking?.id]);

  useEffect(() => {
    if (!booking) return;
    confirmBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [booking, onClose]);

  if (!booking) return null;

  const nowMs = Date.now();
  const refund = previewRefund(booking, nowMs);
  const creditWord = refund === 1 ? 'credit' : 'credits';
  const isFullRefund = refund === booking.cost;
  const hasStarted = booking.startMs <= nowMs;

  const refundSummary = isFullRefund
    ? `Full refund: ${refund} ${creditWord}`
    : hasStarted
      ? `Partial refund: ${refund} ${creditWord} (session already started; 50% rule applies)`
      : `Partial refund: ${refund} ${creditWord} (it starts in under 2 hours)`;

  const handleConfirm = () => {
    const res = onConfirm(booking.id);
    if (!res.ok) {
      setInlineError(res.error ?? 'Could not cancel session.');
      return;
    }
    onClose();
  };

  return (
    <div
      className="dialog-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="dialog-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cancel-dialog-title"
      >
        <div className="dialog-header">
          <div>
            <h2 id="cancel-dialog-title" className="dialog-title">
              Cancel session
            </h2>
            <p className="dialog-subtitle tabular-nums">
              {skillTitle} · {booking.id}
            </p>
          </div>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Close
          </button>
        </div>

        <p className="tabular-nums">
          Scheduled: {formatSlot(booking.startMs, durationMin).fullLabel}
        </p>

        <div className="dialog-note tabular-nums">{refundSummary}</div>

        {inlineError && (
          <div className="inline-error" role="alert">
            {inlineError}
          </div>
        )}

        <div className="dialog-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Keep session
          </button>
          <button
            ref={confirmBtnRef}
            type="button"
            className="btn btn-danger"
            onClick={handleConfirm}
          >
            Confirm cancellation
          </button>
        </div>
      </div>
    </div>
  );
}
