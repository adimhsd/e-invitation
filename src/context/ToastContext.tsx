import React, { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

type ToastType = 'success' | 'error' | 'info';

interface ToastItem {
  id: number;
  message: string;
  type: ToastType;
}

interface ToastContextValue {
  showToast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextValue>({
  showToast: () => {},
});

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const showToast = useCallback((message: string, type: ToastType = 'info') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismiss = (id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        aria-live="polite"
        style={{
          position: 'fixed',
          bottom: '1.25rem',
          right: '1.25rem',
          zIndex: 90,
          display: 'flex',
          flexDirection: 'column',
          gap: '0.5rem',
          maxWidth: 'calc(100vw - 2rem)',
          width: '340px',
          pointerEvents: 'none',
        }}
      >
        {toasts.map((t) => {
          const borderColor =
            t.type === 'success'
              ? 'var(--accent-emerald)'
              : t.type === 'error'
                ? 'var(--accent-danger)'
                : 'var(--color-primary)';
          return (
            <div
              key={t.id}
              className="yaru-card"
              style={{
                pointerEvents: 'auto',
                padding: '0.75rem 0.9rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.6rem',
                borderLeft: `4px solid ${borderColor}`,
                fontSize: '0.86rem',
              }}
            >
              {t.type === 'success' && <CheckCircle2 size={18} style={{ color: 'var(--accent-emerald)', flexShrink: 0 }} />}
              {t.type === 'error' && <AlertCircle size={18} style={{ color: 'var(--accent-danger)', flexShrink: 0 }} />}
              {t.type === 'info' && <Info size={18} style={{ color: 'var(--color-primary)', flexShrink: 0 }} />}
              <span style={{ flex: 1, color: 'var(--text-primary)' }}>{t.message}</span>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                aria-label="Tutup notifikasi"
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  padding: '2px',
                  display: 'flex',
                }}
              >
                <X size={15} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
