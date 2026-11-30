import { useEffect } from 'react';
import { CheckCircle2, XCircle, X } from 'lucide-react';

export default function Toast({ message, type = 'success', onClose }) {
  useEffect(() => {
    if (!message) return undefined;
    const timer = window.setTimeout(onClose, 4500);
    return () => window.clearTimeout(timer);
  }, [message, onClose]);

  if (!message) return null;
  const Icon = type === 'error' ? XCircle : CheckCircle2;
  return (
    <div className={`toast ${type === 'error' ? 'toast-error' : 'toast-success'}`} role="status">
      <Icon size={19} />
      <span>{message}</span>
      <button className="ml-auto opacity-70 hover:opacity-100" onClick={onClose} aria-label="Dismiss notification">
        <X size={17} />
      </button>
    </div>
  );
}
