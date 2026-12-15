import { AnimatePresence, motion } from 'motion/react';
import { Check, AlertCircle, X } from 'lucide-react';
import { useGames } from '../context/GamesContext';

function formatToastMessage(raw: string): string {
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.error === 'string') {
      return parsed.error;
    }
  } catch {
    // plain text toast
  }
  return raw;
}

export function ToastContainer() {
  const { toasts, dismissToast } = useGames();

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed right-4 bottom-4 z-[90] flex flex-col gap-2 sm:right-6 sm:bottom-6"
    >
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            className="pointer-events-auto glass-panel-strong flex items-start gap-3 rounded-xl px-4 py-3 text-sm text-[#F2F0EB] max-w-sm"
          >
            {toast.tone === 'success' && (
              <Check className="h-4 w-4 shrink-0 text-[#D4AF6A] mt-0.5" aria-hidden="true" />
            )}
            {toast.tone === 'error' && (
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" aria-hidden="true" />
            )}
            <span className="min-w-0 flex-1 break-words leading-snug">
              {formatToastMessage(toast.message)}
            </span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="ml-auto shrink-0 text-[#697282] hover:text-[#F2F0EB] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
