import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Toast } from "@base-ui/react/toast";
import { CircleAlert, CircleCheck, TriangleAlert, X } from "lucide-react";

import { ToastContext, type ToastSession } from "@/hooks/useToast";
import { cn } from "@/lib/utils";

const variants = {
  success: {
    Icon: CircleCheck,
    background: "bg-green-400 dark:bg-green-700",
  },
  error: {
    Icon: CircleAlert,
    background: "bg-mojo-400 dark:bg-mojo-700",
  },
  warning: {
    Icon: TriangleAlert,
    background: "bg-corn-400 dark:bg-corn-700",
  },
};

function ToastViewport() {
  const { toasts } = Toast.useToastManager();

  return (
    <Toast.Portal>
      <Toast.Viewport
        aria-label="Notificações"
        className="pointer-events-none fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-[60] flex flex-col-reverse gap-2 sm:left-auto sm:w-96"
      >
        {toasts.map((toast) => {
          const { Icon, background } =
            toast.type === "error" || toast.type === "warning"
              ? variants[toast.type]
              : variants.success;

          return (
            <Toast.Root
              key={toast.id}
              toast={toast}
              className={cn(
                "pointer-events-auto flex min-w-0 items-center gap-3 rounded-xl py-2 ps-3 pe-2 text-white shadow-md data-[ending-style]:hidden data-[limited]:hidden",
                background
              )}
            >
              <Icon aria-hidden="true" className="size-5 shrink-0" />
              <Toast.Title className="min-w-0 flex-1 wrap-break-word text-sm font-medium" />
              <Toast.Close
                aria-label="Fechar notificação"
                className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-md text-inherit hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white"
              >
                <X aria-hidden="true" className="size-4" />
              </Toast.Close>
            </Toast.Root>
          );
        })}
      </Toast.Viewport>
    </Toast.Portal>
  );
}

export function ToastProvider({
  children,
  isSessionCurrent,
}: {
  children: ReactNode;
  isSessionCurrent?: () => boolean;
}) {
  const mounted = useRef(false);
  const [manager] = useState(Toast.createToastManager);
  const [session] = useState<ToastSession>(() => {
    const isActive = () => mounted.current && (isSessionCurrent?.() ?? true);
    return {
      isActive,
      notify: (type, title) => {
        if (isActive()) {
          manager.add({
            type,
            title,
            timeout: type === "success" ? 5000 : 8000,
          });
        }
      },
    };
  });

  useLayoutEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  return (
    <ToastContext.Provider value={session}>
      <Toast.Provider toastManager={manager}>
        {children}
        <ToastViewport />
      </Toast.Provider>
    </ToastContext.Provider>
  );
}
