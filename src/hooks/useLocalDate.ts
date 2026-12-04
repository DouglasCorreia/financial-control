import { useSyncExternalStore } from "react";
import { toLocalDateKey } from "@/lib/spending-period";

const readToday = () => toLocalDateKey(new Date());

function subscribeToLocalDay(onChange: () => void) {
  let timeoutId: number;

  const scheduleMidnight = () => {
    const now = new Date();
    const midnight = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + 1
    );
    timeoutId = window.setTimeout(refresh, midnight.getTime() - now.getTime());
  };

  function refresh() {
    window.clearTimeout(timeoutId);
    scheduleMidnight();
    onChange();
  }

  scheduleMidnight();
  document.addEventListener("visibilitychange", refresh);
  window.addEventListener("focus", refresh);

  return () => {
    window.clearTimeout(timeoutId);
    document.removeEventListener("visibilitychange", refresh);
    window.removeEventListener("focus", refresh);
  };
}

export function useLocalDate(): Date {
  const today = useSyncExternalStore(subscribeToLocalDay, readToday);
  return new Date(`${today}T00:00:00`);
}
