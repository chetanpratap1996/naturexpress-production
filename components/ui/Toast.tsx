// components/ui/Toast.tsx
// Toast notification system - replaces all alert() calls

'use client';

import { useState, useEffect, createContext, useContext, useCallback, ReactNode } from 'react';
import { CheckCircle, XCircle, AlertTriangle, Info, X } from 'lucide-react';

// ==================== TYPES ====================
type ToastType = 'success' | 'error' | 'warning' | 'info';

interface Toast {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
  duration?: number;
}

interface ToastContextType {
  showToast: (toast: Omit<Toast, 'id'>) => void;
  success: (title: string, message?: string) => void;
  error: (title: string, message?: string) => void;
  warning: (title: string, message?: string) => void;
  info: (title: string, message?: string) => void;
}

// ==================== CONTEXT ====================
const ToastContext = createContext<ToastContextType | null>(null);

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}

// ==================== PROVIDER ====================
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const showToast = useCallback((toast: Omit<Toast, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random()}`;
    setToasts(prev => [...prev, { ...toast, id }]);

    setTimeout(() => removeToast(id), toast.duration || 4000);
  }, [removeToast]);

  const success = useCallback((title: string, message?: string) =>
    showToast({ type: 'success', title, message }), [showToast]);

  const error = useCallback((title: string, message?: string) =>
    showToast({ type: 'error', title, message, duration: 6000 }), [showToast]);

  const warning = useCallback((title: string, message?: string) =>
    showToast({ type: 'warning', title, message }), [showToast]);

  const info = useCallback((title: string, message?: string) =>
    showToast({ type: 'info', title, message }), [showToast]);

  return (
    <ToastContext.Provider value={{ showToast, success, error, warning, info }}>
      {children}
      {/* Toast Container */}
      <div className="fixed bottom-6 right-6 z-[100] flex flex-col gap-3 max-w-sm w-full pointer-events-none">
        {toasts.map(toast => (
          <ToastItem key={toast.id} toast={toast} onRemove={removeToast} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

// ==================== TOAST ITEM ====================
function ToastItem({ toast, onRemove }: { toast: Toast; onRemove: (id: string) => void }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // Animate in
    requestAnimationFrame(() => setVisible(true));
  }, []);

  const configs = {
    success: {
      icon: <CheckCircle size={22} className="text-green-500 flex-shrink-0" />,
      border: 'border-l-4 border-green-500',
      bg: 'bg-white',
    },
    error: {
      icon: <XCircle size={22} className="text-red-500 flex-shrink-0" />,
      border: 'border-l-4 border-red-500',
      bg: 'bg-white',
    },
    warning: {
      icon: <AlertTriangle size={22} className="text-yellow-500 flex-shrink-0" />,
      border: 'border-l-4 border-yellow-500',
      bg: 'bg-white',
    },
    info: {
      icon: <Info size={22} className="text-blue-500 flex-shrink-0" />,
      border: 'border-l-4 border-blue-500',
      bg: 'bg-white',
    },
  };

  const config = configs[toast.type];

  return (
    <div
      className={`
        pointer-events-auto ${config.bg} ${config.border} rounded-xl shadow-xl p-4
        flex items-start gap-3 transition-all duration-300
        ${visible ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'}
      `}
    >
      {config.icon}
      <div className="flex-1 min-w-0">
        <p className="font-bold text-gray-900 text-sm">{toast.title}</p>
        {toast.message && (
          <p className="text-gray-600 text-xs mt-0.5 leading-relaxed">{toast.message}</p>
        )}
      </div>
      <button
        onClick={() => onRemove(toast.id)}
        className="text-gray-400 hover:text-gray-600 flex-shrink-0 p-0.5 rounded transition-colors"
      >
        <X size={16} />
      </button>
    </div>
  );
}

// ==================== ERROR DISPLAY COMPONENT ====================
export function ErrorDisplay({
  title = 'Something went wrong',
  message,
  onRetry,
  compact = false,
}: {
  title?: string;
  message?: string;
  onRetry?: () => void;
  compact?: boolean;
}) {
  if (compact) {
    return (
      <div className="flex items-center gap-3 p-4 bg-red-50 border-2 border-red-200 rounded-xl">
        <XCircle size={20} className="text-red-500 flex-shrink-0" />
        <div className="flex-1">
          <p className="font-semibold text-red-800 text-sm">{title}</p>
          {message && <p className="text-red-600 text-xs mt-0.5">{message}</p>}
        </div>
        {onRetry && (
          <button
            onClick={onRetry}
            className="text-xs font-bold text-red-600 hover:text-red-800 border border-red-300 px-3 py-1 rounded-lg"
          >
            Retry
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="text-center py-12 px-6">
      <div className="p-5 bg-red-100 rounded-full inline-block mb-4">
        <XCircle size={48} className="text-red-500" />
      </div>
      <h3 className="text-xl font-bold text-gray-900 mb-2">{title}</h3>
      {message && <p className="text-gray-600 mb-6 max-w-sm mx-auto text-sm">{message}</p>}
      {onRetry && (
        <button
          onClick={onRetry}
          className="px-6 py-3 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition-colors"
        >
          Try Again
        </button>
      )}
    </div>
  );
}

// ==================== EMPTY STATE COMPONENT ====================
export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon: ReactNode;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="text-center py-16 px-6">
      <div className="p-6 bg-gray-100 rounded-full inline-block mb-6">
        <div className="text-gray-400">{icon}</div>
      </div>
      <h3 className="text-2xl font-bold text-gray-900 mb-3">{title}</h3>
      {description && (
        <p className="text-gray-600 mb-8 max-w-md mx-auto leading-relaxed">{description}</p>
      )}
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="inline-flex items-center gap-2 px-8 py-4 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-colors shadow-lg"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
