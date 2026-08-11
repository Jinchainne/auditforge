import React, { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle, XCircle, Info, X } from 'lucide-react';

interface Toast {
  id: number;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface ToastContextType {
  toast: (type: Toast['type'], message: string) => void;
}

const ToastContext = createContext<ToastContextType>({ toast: () => {} });

export function useToast() {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  let nextId = 0;

  const addToast = useCallback((type: Toast['type'], message: string) => {
    const id = ++nextId;
    setToasts(prev => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  }, []);

  const removeToast = useCallback((id: number) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const iconMap = {
    success: React.createElement(CheckCircle, { size: 16 }),
    error: React.createElement(XCircle, { size: 16 }),
    info: React.createElement(Info, { size: 16 }),
  };

  return React.createElement(ToastContext.Provider, { value: { toast: addToast } },
    children,
    React.createElement('div', { className: 'toast-container' },
      ...toasts.map(t =>
        React.createElement('div', { key: t.id, className: `toast ${t.type}` },
          iconMap[t.type],
          React.createElement('span', null, t.message),
          React.createElement('button', {
            onClick: () => removeToast(t.id),
            style: { background: 'transparent', border: 'none', color: 'inherit', cursor: 'pointer', marginLeft: 'auto', padding: 2 }
          }, React.createElement(X, { size: 14 }))
        )
      )
    )
  );
}
