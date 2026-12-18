import { useCallback } from "react";
import { BuildingDatum } from "../../lib/buildings";
import { RoomMeeting } from "../../lib/coursesToClassrooms";
import { PADDING, latLongToPixel, northeast, southwest } from "../../lib/locations";
import { useMoment, doesMeetingHappen, isMeetingOngoing, TermMoment } from "../../lib/moment-context";
import { useTimeRange, TimeRange } from "../../lib/timeRange";
import { Link } from "../shared/Link";
import { Day } from "../../lib/Day";

export function findBlockingMeeting(
  meetings: RoomMeeting[],
  moment: TermMoment,
  range: TimeRange | null
): RoomMeeting | undefined {
  if (!range) {
    return meetings.find((meeting) =>
      isMeetingOngoing(meeting, moment, 10)
    );
  }

  const day = Day.fromId(range.dayId);

  return meetings.find(
    (meeting) =>
      doesMeetingHappen(meeting, moment, day, meeting.special) &&
      +meeting.time.start < range.endMin &&
      +meeting.time.end > range.startMin
  );
}

type BuildingButtonProps = {
  building: BuildingDatum;
  rooms: RoomMeeting[][];
  selected: boolean;
  scrollTarget: { init: boolean } | null;
  visible: boolean;
};

export function BuildingButton({
  building,
  rooms,
  selected,
  scrollTarget,
  visible,
}: BuildingButtonProps) {
  const moment = useMoment();
  const selectedRange = useTimeRange();

  // Count rooms available for the entire selected time range.
  const availableCount = rooms.filter(
    (meetings) =>
      !findBlockingMeeting(meetings, moment, selectedRange)
  ).length;

  const college = building.college;

  const ref = useCallback(
    (button: HTMLAnchorElement | null) => {
      if (scrollTarget && button) {
        window.requestAnimationFrame(() => {
          const windowWidth = window.innerWidth;
          const windowHeight = window.innerHeight;

          const panelHeight = scrollTarget.init
            ? 0
            : windowHeight * (windowWidth <= 690 ? 0.7 : 0.6);

          const { left, top, width, height } =
            button.getBoundingClientRect();

          button.closest(".buildings")?.scrollBy({
            left: left + (-windowWidth + width) / 2,
            top:
              top +
              (-(windowHeight - panelHeight) + height) / 2,
            behavior: scrollTarget.init ? "auto" : "smooth",
          });
        });
      }
    },
    [scrollTarget]
  );

  const { x, y } = latLongToPixel(building.location);

  return (
    <Link
      view={{
        type: "building",
        building: building.code,
      }}
      className={`building-btn college-${college} ${
        selected ? "selected" : ""
      } ${visible ? "" : "building-btn-hidden"}`}
      style={{
        left: `calc(${
          x - southwest.x + PADDING.horizontal
        }px * var(--map-zoom))`,
        top: `calc(${
          y - northeast.y + PADDING.top
        }px * var(--map-zoom))`,
      }}
      elemRef={ref}
    >
      {building.code}

      <span className="room-count">
        {moment.type !== "term" ? (
          <>
            <span className="in-use">
              {availableCount}
            </span>
            /{rooms.length}
          </>
        ) : (
          <span className="in-use">
            {rooms.length}
          </span>
        )}
      </span>
    </Link>
  );
}
