import { useEffect } from 'react';
import { useSkillSwapStore, type Toast } from '../../store/useSkillSwapStore';

function ToastItem({
  toast,
  onDismiss,
}: {
  toast: Toast;
  onDismiss: (id: string) => void;
}) {
  useEffect(() => {
    const timer = window.setTimeout(() => {
      onDismiss(toast.id);
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [toast.id, onDismiss]);

  return (
    <div
      className={`toast-item toast-item--${toast.kind}`}
      role="status"
    >
      <span>{toast.message}</span>
      <button
        type="button"
        className="toast-close"
        aria-label="Dismiss notification"
        onClick={() => onDismiss(toast.id)}
      >
        Close
      </button>
    </div>
  );
}

export function ToastContainer() {
  const toasts = useSkillSwapStore((s) => s.toasts);
  const dismissToast = useSkillSwapStore((s) => s.dismissToast);

  return (
    <div className="toast-region" aria-live="polite" aria-relevant="additions">
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onDismiss={dismissToast} />
      ))}
    </div>
  );
}
