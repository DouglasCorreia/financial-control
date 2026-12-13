import { createContext, useContext } from "react";

type ToastType = "success" | "error" | "warning";

export type ToastSession = {
  notify: (type: ToastType, message: string) => void;
  isActive: () => boolean;
};

export const ToastContext = createContext<ToastSession | null>(null);

export function useToast() {
  const session = useContext(ToastContext);
  if (!session) throw new Error("ToastProvider ausente.");
  return session;
}
