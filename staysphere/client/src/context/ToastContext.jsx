import { createContext, useContext, useReducer, useCallback } from 'react';
import { CheckCircle, AlertCircle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

const toastReducer = (state, action) => {
  switch (action.type) {
    case 'ADD':
      return [...state, action.payload].slice(-4);
    case 'REMOVE':
      return state.filter((t) => t.id !== action.payload);
    default:
      return state;
  }
};

const TOAST_STYLES = {
  success: 'bg-emerald-900 text-white border-emerald-700',
  error: 'bg-red-900 text-white border-red-700',
  info: 'bg-slate-900 text-white border-slate-700',
};

const TOAST_ICONS = {
  success: <CheckCircle className="h-4 w-4 text-emerald-400 flex-shrink-0" />,
  error: <AlertCircle className="h-4 w-4 text-red-400 flex-shrink-0" />,
  info: <Info className="h-4 w-4 text-sky-400 flex-shrink-0" />,
};

export const ToastProvider = ({ children }) => {
  const [toasts, dispatch] = useReducer(toastReducer, []);

  const dismiss = useCallback((id) => {
    dispatch({ type: 'REMOVE', payload: id });
  }, []);

  const showToast = useCallback(
    (message, type = 'info', durationMs = 3500) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      dispatch({ type: 'ADD', payload: { id, message, type } });
      if (durationMs > 0) {
        setTimeout(() => dispatch({ type: 'REMOVE', payload: id }), durationMs);
      }
      return id;
    },
    []
  );

  return (
    <ToastContext.Provider value={{ showToast, dismiss }}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl border shadow-lg text-sm font-medium transition-all ${
              TOAST_STYLES[toast.type] || TOAST_STYLES.info
            }`}
          >
            {TOAST_ICONS[toast.type] || TOAST_ICONS.info}
            <span className="flex-1">{toast.message}</span>
            <button
              type="button"
              onClick={() => dismiss(toast.id)}
              aria-label="Dismiss notification"
              className="text-white/70 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
};
