import { useEffect, useState } from "react";
import { Day } from "../lib/Day";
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
 * Shows the selected time range, or else the current San Diego time. The
 * clock ticks here so that only this component re-renders every second.
 */
export function CurrentTime({ selectedRange }: CurrentTimeProps) {
  const [clock, setClock] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setClock(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="current-time-display">
      <span className="current-time-label">
        {selectedRange ? "Selected Time Range" : "Current Time · San Diego"}
      </span>
      {selectedRange ? (
        <>
          <strong>{Day.fromId(selectedRange.dayId).toString()}</strong>
          <strong>
            {formatRangeTime(selectedRange.startMin)} –{" "}
            {formatRangeTime(selectedRange.endMin)}
          </strong>
        </>
      ) : (
        <strong>{clockFormat.format(clock)}</strong>
      )}
    </div>
  );
}
