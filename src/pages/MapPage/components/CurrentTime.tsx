import { useEffect, useState } from "react";
import { useMoment } from "../lib/moment-context";
import { TimeRange } from "../lib/timeRange";

/** Formats minutes since midnight as e.g. "2:30 PM". */
function formatRangeTime(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  const hour12 = hours % 12 || 12;
  return `${hour12}:${String(mins).padStart(2, "0")} ${hours < 12 ? "AM" : "PM"}`;
}

const clockFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Los_Angeles",
  dateStyle: "short",
  timeStyle: "short",
});

type CurrentTimeProps = {
  /** The range picked in the time picker, if any. */
  selectedRange: TimeRange | null;
};

/**
 * Shows the moment the map is showing: the current San Diego time, or the
 * date and time picked in the time picker. The clock ticks here so that only
 * this component re-renders every second.
 */
export function CurrentTime({ selectedRange }: CurrentTimeProps) {
  const moment = useMoment();
  const [clock, setClock] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setClock(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // A dragged range only describes the map while it's on the shown day; after
  // switching days the map shows the picked date at the picked time instead.
  const range =
    moment.type !== "now" &&
    selectedRange &&
    selectedRange.dayId === moment.date.id
      ? selectedRange
      : null;
  const label =
    moment.type === "now"
      ? "Current Time · San Diego"
      : range
      ? "Selected Time Range"
      : "Selected Time";
  const date = moment.date.toString("en-US", { dateStyle: "short" });
  const text =
    moment.type === "now"
      ? clockFormat.format(clock)
      : range
      ? `${date}, ${formatRangeTime(range.startMin)} – ${formatRangeTime(range.endMin)}`
      : `${date}, ${formatRangeTime(+moment.time)}`;

  return (
    <div className="current-time-display">
      <span className="current-time-label">{label}</span>
      <strong>{text}</strong>
    </div>
  );
}
