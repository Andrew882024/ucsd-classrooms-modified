import {
  fromTermId,
  MAX_TERM_ID,
  MIN_TERM_ID,
  termCode,
} from "../lib/terms";
import { Link } from "./shared/Link";

type QuarterSwitcherProps = {
  /** Term ID (see `getTermId`) of the quarter being viewed. */
  currentTermId: number;
  /** Whether the viewed date is inside that quarter (not on break). */
  inQuarter: boolean;
  /** Open building and room, kept when switching quarters. */
  buildingCode: string | null;
  room: string | null;
};

/** Row of quarter buttons (e.g. FA26 WI27 SP27) for jumping between terms. */
export function QuarterSwitcher({
  currentTermId,
  inQuarter,
  buildingCode,
  room,
}: QuarterSwitcherProps) {
  return (
    <div className="term-buttons">
      {[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((offset) => {
        const id = currentTermId + offset;
        const { year, quarter } = fromTermId(id);
        // I don't remember how to get the View, but this should only be
        // clickable for the building and default views
        return (
          <Link
            className={`term-button ${
              id === currentTermId && inQuarter ? "term-button-selected" : ""
            } ${
              MIN_TERM_ID <= id && id <= MAX_TERM_ID ? "" : "term-button-hidden"
            }`}
            view={
              // The off-screen terms are just for the smooth animation,
              // so don't make them clickable
              Math.abs(offset) > 2
                ? null
                : buildingCode !== null
                ? { type: "building", building: buildingCode, room: room }
                : { type: "default" }
            }
            aria-hidden={Math.abs(offset) > 2 ? "true" : undefined}
            term={{ year, season: quarter }}
            key={id}
            style={{
              transform: `translateX(${
                -50 + (offset + (inQuarter ? 0 : 0.5)) * 110
              }%)`,
            }}
          >
            {termCode(year, quarter)}
          </Link>
        );
      })}
    </div>
  );
}
