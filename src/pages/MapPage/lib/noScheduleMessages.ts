import { Season } from "./terms";

/**
 * What the map notice and the search bar say when there is no schedule to
 * show for the selected day. Both use these so they always say the same thing.
 */

const PICK_ANOTHER_DATE = "Use the time picker to choose another date.";

/** A campus holiday, e.g. "Martin Luther King Jr. Day". */
export function holidayMessage(holiday: string): string {
  return `UCSD is closed for ${holiday}, so there's no schedule for this day. ${PICK_ANOTHER_DATE}`;
}

/** A break between quarters. `season` is the quarter that comes next. */
export function breakMessage(season?: Season): string {
  const name =
    season === "WI" ? "winter break" : season === "SP" ? "spring break" : "summer break";
  return `It's ${name}, so there's no schedule for this day. ${PICK_ANOTHER_DATE}`;
}

/** Quarters we have no schedule files for, e.g. ["Fall 2025"]. */
export function noDataMessage(quarters: string[]): string {
  return `We don't have schedule data for ${quarters.join(" and ")}. ${PICK_ANOTHER_DATE}`;
}

/** Quarters whose schedule files failed to download. */
export function offlineMessage(quarters: string[]): string {
  return `Couldn't load schedules for ${quarters.join(" and ")}. Check your connection and try again.`;
}
