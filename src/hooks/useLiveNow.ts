import { useEffect, useState } from "react";
import { formatDateKey } from "../data/checkskinData";

export interface LiveNowState {
  now: Date;
  todayKey: string;
  timeLabel: string;
  timeZone: string;
  timeZoneLabel: string;
}

function getTimeZoneInfo(): { timeZone: string; timeZoneLabel: string } {
  let timeZone = "Asia/Jakarta";
  try {
    const resolved = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (resolved) timeZone = resolved;
  } catch {
    // Keep Asia/Jakarta default
  }

  let timeZoneLabel = timeZone;
  if (timeZone === "Asia/Jakarta" || timeZone === "Asia/Pontianak") {
    timeZoneLabel = "WIB";
  } else if (timeZone === "Asia/Makassar" || timeZone === "Asia/Ujung_Pandang") {
    timeZoneLabel = "WITA";
  } else if (timeZone === "Asia/Jayapura") {
    timeZoneLabel = "WIT";
  } else {
    try {
      const part = new Intl.DateTimeFormat("id-ID", {
        timeZone,
        timeZoneName: "short",
      })
        .formatToParts(new Date())
        .find((p) => p.type === "timeZoneName");
      if (part?.value) timeZoneLabel = part.value;
    } catch {
      timeZoneLabel = "";
    }
  }

  return { timeZone, timeZoneLabel };
}

function snapshotNow(): LiveNowState {
  const now = new Date();
  const { timeZone, timeZoneLabel } = getTimeZoneInfo();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  return {
    now,
    todayKey: formatDateKey(now),
    timeLabel: `${hh}:${mm}`,
    timeZone,
    timeZoneLabel,
  };
}

/**
 * Live clock hook that refreshes every 15 seconds and immediately when the
 * user returns to the tab/window so dates, greetings, and routine checklists
 * roll over cleanly at midnight without reloading the page.
 */
export function useLiveNow(): LiveNowState {
  const [state, setState] = useState<LiveNowState>(() => snapshotNow());

  useEffect(() => {
    const tick = () => {
      const next = snapshotNow();
      setState((prev) =>
        prev.todayKey === next.todayKey &&
        prev.timeLabel === next.timeLabel &&
        prev.timeZoneLabel === next.timeZoneLabel
          ? prev
          : next
      );
    };

    const intervalId = window.setInterval(tick, 15_000);
    const onVisibility = () => {
      if (document.visibilityState === "visible") tick();
    };
    window.addEventListener("focus", tick);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("focus", tick);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return state;
}
