import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { ToastContext } from "@/hooks/useToast";
import Profile from "./Profile";

jest.mock("@/services/supabase", () => ({
  supabase: { from: jest.fn(), auth: { updateUser: jest.fn() } },
}));

jest.mock("@/stores/useAuthStore", () => {
  const state = {
    user: { id: "test-user" },
    profile: { id: "test-user", nome: "Nome de teste" },
    isLoading: false,
    setProfile: jest.fn(),
  };
  return {
    useAuthStore: Object.assign(
      (selector: (value: typeof state) => unknown) => selector(state),
      { getState: () => state }
    ),
  };
});

const { supabase } = jest.requireMock<{
  supabase: { from: jest.Mock; auth: { updateUser: jest.Mock } };
}>("@/services/supabase");

describe("Profile save buttons", () => {
  let container: HTMLDivElement;
  let root: Root;
  const notify = jest.fn();

  beforeAll(() => {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  });

  beforeEach(() => {
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    act(() =>
      root.render(
        <ToastContext.Provider value={{ notify, isActive: () => true }}>
          <Profile />
        </ToastContext.Provider>
      )
    );
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    jest.clearAllMocks();
  });

  it("keeps the save label when password validation blocks the request", async () => {
    const button = container
      .querySelector<HTMLInputElement>("#password")
      ?.form?.querySelector<HTMLButtonElement>('button[type="submit"]');

    expect(button).toBeDefined();
    await act(async () => button?.click());

    expect(container.textContent).toContain(
      "A senha deve ter pelo menos 8 caracteres"
    );
    expect(button?.textContent).toBe("Salvar");
    expect(button?.disabled).toBe(false);
    expect(supabase.auth.updateUser).not.toHaveBeenCalled();
  });

  it.each(["name", "password"])(
    "shows the pending label only for the %s form",
    async (form) => {
      let finishSave = () => {};
      const pendingSave = new Promise((resolve) => {
        finishSave = () =>
          resolve(
            form === "name"
              ? {
                  data: { id: "test-user", nome: "Nome de teste" },
                  error: null,
                }
              : { error: new Error("Falha de teste") }
          );
      });
      const query = {
        update: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        single: jest.fn().mockReturnValue(pendingSave),
      };
      supabase.from.mockReturnValue(query);
      supabase.auth.updateUser.mockReturnValue(pendingSave);

      if (form === "password") {
        const setValue = Object.getOwnPropertyDescriptor(
          HTMLInputElement.prototype,
          "value"
        )?.set;
        act(() => {
          for (const input of container.querySelectorAll<HTMLInputElement>(
            'input[type="password"]'
          )) {
            setValue?.call(input, "Senha1!Teste");
            input.dispatchEvent(new Event("input", { bubbles: true }));
          }
        });
      }

      const [nameButton, passwordButton] =
        container.querySelectorAll<HTMLButtonElement>('button[type="submit"]');
      const [activeButton, otherButton] =
        form === "name"
          ? [nameButton, passwordButton]
          : [passwordButton, nameButton];

      await act(async () => activeButton.click());

      expect(activeButton.textContent).toBe("Salvando...");
      expect(otherButton.textContent).toBe("Salvar");
      expect(activeButton.disabled).toBe(true);
      expect(otherButton.disabled).toBe(true);

      await act(async () => finishSave());

      expect(activeButton.textContent).toBe("Salvar");
      expect(activeButton.disabled).toBe(false);
      expect(otherButton.disabled).toBe(false);
      expect(notify).toHaveBeenCalledWith(
        form === "name" ? "success" : "error",
        expect.any(String)
      );
    }
  );
});
