import { TermError } from "../lib/TermCache";
import { Season, termName } from "../lib/terms";
import { useLast } from "../lib/useLast";

/**
 * Displays errors. This won't mention if a term is unavailable if the other
 * term failed to load.
 * @param errors - Guaranteed to be nonempty.
 */
function displayError(errors: TermError[]): string {
  const offlineErrors = errors
    .filter(({ type }) => type === "offline")
    .map(({ request: { year, quarter } }) => termName(year, quarter));
  if (offlineErrors.length > 0) {
    return `I couldn't load schedules for ${offlineErrors.join(
      " and "
    )}. Is ResNet failing you again?`;
  } else {
    return `Schedules aren't available for ${errors
      .map(({ request: { year, quarter } }) => termName(year, quarter))
      .join(" and ")}.`;
  }
}

type NoticeProps = {
  /** Shown when there are no classrooms to display for the selected time. */
  visible: boolean;
  datePanelOpen: boolean;
  /** Schedule data is still being fetched. */
  loading: boolean;
  errors: TermError[];
  holiday?: string;
  season?: Season;
};

/**
 * Message over the map when no classrooms are shown: loading, load errors,
 * holidays, and breaks between quarters.
 */
export function Notice({
  visible,
  datePanelOpen,
  loading,
  errors,
  holiday,
  season,
}: NoticeProps) {
  // Keep the last message while the notice fades out
  const message = useLast(
    "",
    loading
      ? "Loading..."
      : !visible
      ? null
      : errors.length > 0
      ? displayError(errors)
      : holiday
      ? `UCSD is closed today for ${holiday}. No classes are scheduled. Select another date to view classroom availability.`
      : season === "WI"
      ? "Winter break."
      : season === "SP"
      ? "Spring break."
      : "Summer break."
  );

  return (
    <p
      className={`notice ${visible ? "notice-visible" : ""} ${
        datePanelOpen ? "notice-date-open" : ""
      }`}
      role="status"
      aria-live="polite"
    >
      <span className="notice-text">{message}</span>
    </p>
  );
}
