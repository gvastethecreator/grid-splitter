import { useCallback, useMemo, useState } from "react";

import type { ToastMessage } from "@/types";

const TOAST_DURATION = 4000;
let nextToastId = 1;

export const useToasts = () => {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const removeToast = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const addToast = useCallback(
    (type: ToastMessage["type"], message: string) => {
      const id = nextToastId++;
      setToasts((current) => [...current, { id, type, message }]);
      window.setTimeout(() => removeToast(id), TOAST_DURATION);
    },
    [removeToast],
  );

  return useMemo(
    () => ({
      addToast,
      removeToast,
      toasts,
    }),
    [addToast, removeToast, toasts],
  );
};
