import { createContext, useCallback, useContext, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Info, X, XCircle } from "lucide-react";

const ToastContext = createContext(() => {});

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const push = useCallback((message, type = "success") => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t, { id, message, type }]);
    setTimeout(() => setToasts((t) => t.filter((toast) => toast.id !== id)), 4200);
  }, []);

  const dismiss = (id) => setToasts((t) => t.filter((toast) => toast.id !== id));

  const styles = {
    success: { icon: CheckCircle2, ring: "ring-forest-200", bar: "bg-forest-500", iconColor: "text-forest-600" },
    error: { icon: XCircle, ring: "ring-red-200", bar: "bg-red-500", iconColor: "text-red-500" },
    info: { icon: Info, ring: "ring-sky-200", bar: "bg-sky-500", iconColor: "text-sky-500" },
  };

  return (
    <ToastContext.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed bottom-4 right-4 z-[100] flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2">
        <AnimatePresence>
          {toasts.map((toast) => {
            const s = styles[toast.type] || styles.info;
            const Icon = s.icon;
            return (
              <motion.div
                key={toast.id}
                initial={{ opacity: 0, y: 16, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, x: 32 }}
                className={`pointer-events-auto flex items-start gap-2.5 overflow-hidden rounded-xl bg-white p-3 pr-2 shadow-card-hover ring-1 ${s.ring}`}
              >
                <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${s.iconColor}`} />
                <p className="flex-1 text-sm leading-snug text-slate-700">{toast.message}</p>
                <button
                  onClick={() => dismiss(toast.id)}
                  className="rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                  aria-label="Dismiss"
                >
                  <X className="h-4 w-4" />
                </button>
                <span className={`absolute bottom-0 left-0 h-0.5 ${s.bar}`} style={{ width: "100%" }} />
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
