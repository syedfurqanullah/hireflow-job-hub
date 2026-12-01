
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { X } from "lucide-react";
import ToastContext from "./ToastContext";
import {
  TOAST_DURATIONS,
  TOAST_ICONS,
  TOAST_ICON_STYLES,
  TOAST_STYLES,
} from "./toastConstants";

const MAX_TOASTS = 4;

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  // Keep the current toast list and active timers accessible.
  const toastsRef = useRef([]);
  const timers = useRef(new Map());

  // Clear the timer associated with a notification.
  const clearToastTimer = (id) => {
    const timer = timers.current.get(id);

    if (timer !== undefined) {
      window.clearTimeout(timer);
      timers.current.delete(id);
    }
  };

  // Remove a notification manually or automatically.
  const dismissToast = useCallback((id) => {
    clearToastTimer(id);

    const updatedToasts = toastsRef.current.filter(
      (toast) => toast.id !== id
    );

    toastsRef.current = updatedToasts;
    setToasts(updatedToasts);
  }, []);

  // Add a notification and schedule its automatic dismissal.
  const showToast = useCallback(
    ({ message, type = "info", duration } = {}) => {
      const text = String(message || "").trim();
      const variant = TOAST_DURATIONS[type] ? type : "info";

      if (!text) return null;

      // Prevent duplicate notifications of the same type.
      const isDuplicate = toastsRef.current.some(
        (toast) => toast.message === text && toast.type === variant
      );

      if (isDuplicate) return null;

      const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;

      const newToast = {
        id,
        message: text,
        type: variant,
      };

      // Keep only the latest four notifications.
      const updatedToasts = [...toastsRef.current, newToast];
      const removedToasts = updatedToasts.slice(0, -MAX_TOASTS);
      const visibleToasts = updatedToasts.slice(-MAX_TOASTS);

      // Clear timers belonging to notifications that are removed.
      removedToasts.forEach((toast) => clearToastTimer(toast.id));

      toastsRef.current = visibleToasts;
      setToasts(visibleToasts);

      // Automatically dismiss the notification after its duration.
      const timeout = window.setTimeout(
        () => dismissToast(id),
        duration ?? TOAST_DURATIONS[variant]
      );

      timers.current.set(id, timeout);

      return id;
    },
    [dismissToast]
  );

  // Clear all active timers when the provider unmounts.
  useEffect(() => {
    return () => {
      timers.current.forEach((timer) => window.clearTimeout(timer));
      timers.current.clear();
      toastsRef.current = [];
    };
  }, []);

  // Share notification methods through context.
  const value = useMemo(
    () => ({
      showToast,
      dismissToast,
    }),
    [showToast, dismissToast]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}

      {/* Render active notifications */}
      <div
        className="pointer-events-none fixed inset-x-4 bottom-20 z-[100] flex flex-col items-stretch gap-3 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-full sm:max-w-sm"
        aria-live="polite"
        aria-atomic="false"
      >
        {toasts.map((toast) => {
          const Icon = TOAST_ICONS[toast.type];

          return (
            <div
              key={toast.id}
              role={toast.type === "error" ? "alert" : "status"}
              className={`pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 shadow-lg ${TOAST_STYLES[toast.type]}`}
            >
              <Icon
                size={18}
                className={`mt-0.5 shrink-0 ${TOAST_ICON_STYLES[toast.type]}`}
                aria-hidden="true"
              />

              <p className="min-w-0 flex-1 text-sm font-medium leading-5">
                {toast.message}
              </p>

              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss notification"
                className="rounded-md p-1 opacity-70 transition hover:bg-black/5 hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-current dark:hover:bg-white/10"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};
