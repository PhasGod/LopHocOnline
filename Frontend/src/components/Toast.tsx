import React, { createContext, useContext, useState, useCallback, type ReactNode } from 'react';
import { CheckCircle2, AlertTriangle, XCircle, Info, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastMessage {
  id: string;
  type: ToastType;
  message: string;
  description?: string;
}

interface ToastContextType {
  showToast: (message: string, type?: ToastType, description?: string) => void;
  success: (message: string, description?: string) => void;
  error: (message: string, description?: string) => void;
  warning: (message: string, description?: string) => void;
  info: (message: string, description?: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const ToastProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, type: ToastType = 'info', description?: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      const newToast: ToastMessage = { id, type, message, description };

      setToasts((prev) => [...prev, newToast]);

      // Tự động đóng sau 4 giây
      setTimeout(() => {
        removeToast(id);
      }, 4000);
    },
    [removeToast]
  );

  const success = useCallback(
    (message: string, description?: string) => showToast(message, 'success', description),
    [showToast]
  );
  const error = useCallback(
    (message: string, description?: string) => showToast(message, 'error', description),
    [showToast]
  );
  const warning = useCallback(
    (message: string, description?: string) => showToast(message, 'warning', description),
    [showToast]
  );
  const info = useCallback(
    (message: string, description?: string) => showToast(message, 'info', description),
    [showToast]
  );

  return (
    <ToastContext.Provider value={{ showToast, success, error, warning, info }}>
      {children}
      {/* Toast Container */}
      <div className="fixed top-20 right-4 z-50 flex flex-col space-y-3 pointer-events-none max-w-sm w-full">
        {toasts.map((toast) => {
          const typeConfig = {
            success: {
              bg: 'bg-white border-emerald-200 text-slate-800 shadow-emerald-100/50',
              icon: <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />,
              borderLeft: 'border-l-4 border-l-emerald-500',
            },
            error: {
              bg: 'bg-white border-rose-200 text-slate-800 shadow-rose-100/50',
              icon: <XCircle className="w-5 h-5 text-rose-500 shrink-0" />,
              borderLeft: 'border-l-4 border-l-rose-500',
            },
            warning: {
              bg: 'bg-white border-amber-200 text-slate-800 shadow-amber-100/50',
              icon: <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" />,
              borderLeft: 'border-l-4 border-l-amber-500',
            },
            info: {
              bg: 'bg-white border-indigo-200 text-slate-800 shadow-indigo-100/50',
              icon: <Info className="w-5 h-5 text-indigo-500 shrink-0" />,
              borderLeft: 'border-l-4 border-l-indigo-500',
            },
          }[toast.type];

          return (
            <div
              key={toast.id}
              className={`pointer-events-auto p-4 rounded-xl border shadow-lg transition-all duration-300 transform translate-y-0 opacity-100 flex items-start space-x-3 ${typeConfig.bg} ${typeConfig.borderLeft}`}
            >
              <div className="mt-0.5">{typeConfig.icon}</div>
              <div className="flex-1 text-sm">
                <p className="font-semibold text-slate-900 leading-snug">{toast.message}</p>
                {toast.description && (
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                    {toast.description}
                  </p>
                )}
              </div>
              <button
                onClick={() => removeToast(toast.id)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg transition"
                title="Đóng thông báo"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = (): ToastContextType => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};

export default ToastProvider;
