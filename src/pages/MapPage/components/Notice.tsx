import {
  breakMessage,
  holidayMessage,
  noDataMessage,
  offlineMessage,
} from "../lib/noScheduleMessages";
import { TermError } from "../lib/TermCache";
import { Season, termName } from "../lib/terms";
import { useLast } from "../lib/useLast";

/**
 * Explains load errors. A failed download is mentioned before a quarter that
 * has no data.
 * @param errors - Guaranteed to be nonempty.
 */
function displayError(errors: TermError[]): string {
  const names = (type: TermError["type"]) =>
    errors
      .filter((error) => error.type === type)
      .map(({ request: { year, quarter } }) => termName(year, quarter));
  const offline = names("offline");
  return offline.length > 0 ? offlineMessage(offline) : noDataMessage(names("unavailable"));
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
      ? holidayMessage(holiday)
      : breakMessage(season)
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
