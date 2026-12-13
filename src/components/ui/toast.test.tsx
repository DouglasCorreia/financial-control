import { act } from "react";
import { createRoot, type Root } from "react-dom/client";

import { useToast, type ToastSession } from "@/hooks/useToast";
import { ToastProvider } from "./toast";

describe("authenticated toasts", () => {
  let container: HTMLDivElement;
  let root: Root;
  let session: ToastSession;

  function Trigger() {
    session = useToast();
    return (
      <button type="button" onClick={() => session.notify("success", "Salvo.")}>
        Salvar
      </button>
    );
  }

  beforeAll(() =>
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  );

  beforeEach(() => {
    jest.useFakeTimers();
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    jest.useRealTimers();
  });

  const render = (account: string) =>
    act(() =>
      root.render(
        <ToastProvider key={account}>
          <Trigger />
        </ToastProvider>
      )
    );

  const viewport = () => document.querySelector('[aria-label="Notificações"]');

  const visibleToasts = () =>
    viewport()?.querySelectorAll(
      '[data-type][role="dialog"]:not([data-ending-style])'
    );

  it("announces a result without moving focus and supports manual dismissal", () => {
    render("a");
    const trigger = container.querySelector("button");
    trigger?.focus();
    act(() => trigger?.click());
    expect(document.activeElement).toBe(trigger);
    expect(viewport()?.getAttribute("aria-live")).toBe("polite");
    expect(visibleToasts()?.[0].textContent).toBe("Salvo.");

    act(() =>
      viewport()
        ?.querySelector<HTMLButtonElement>('[aria-label="Fechar notificação"]')
        ?.click()
    );
    expect(visibleToasts()).toHaveLength(0);
  });

  it("pauses on hover and expires success before error and warning", () => {
    render("a");
    act(() => {
      session.notify("success", "Salvo.");
      session.notify("error", "Falhou.");
      session.notify("warning", "Concluído em parte.");
    });
    act(() =>
      viewport()?.dispatchEvent(new MouseEvent("mousemove", { bubbles: true }))
    );
    act(() => jest.advanceTimersByTime(8500));
    expect(visibleToasts()).toHaveLength(3);

    act(() =>
      viewport()?.dispatchEvent(new MouseEvent("mouseout", { bubbles: true }))
    );
    act(() => jest.advanceTimersByTime(5000));
    expect(visibleToasts()).toHaveLength(2);
    expect(
      viewport()?.querySelector(
        '[data-type="success"][role="dialog"]:not([data-ending-style])'
      )
    ).toBeNull();

    act(() => jest.advanceTimersByTime(3000));
    expect(visibleToasts()).toHaveLength(0);
  });

  it("clears shown toasts and ignores late notifications on account change", () => {
    render("a");
    const firstSession = session;
    act(() => firstSession.notify("error", "Primeira conta"));
    expect(viewport()?.textContent).toBe("Primeira conta");

    render("b");
    act(() => {
      firstSession.notify("error", "Resposta antiga");
      session.notify("success", "Conta atual");
    });
    expect(viewport()?.textContent).toBe("Conta atual");
  });
});
