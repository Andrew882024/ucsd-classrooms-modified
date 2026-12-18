import { BuildingDatum } from "../../lib/buildings";
import { RoomMeeting } from "../../lib/coursesToClassrooms";
import { useLast } from "../../lib/useLast";
import { AbbrevHeading } from "../shared/AbbrevHeading";
import { CloseIcon } from "../shared/CloseIcon";
import { Link } from "../shared/Link";
import { useMemo, useState, ImgHTMLAttributes } from "react";
import { BuildingExplorer, ExplorerIntro } from "./BuildingExplorer/BuildingExplorer";
import { hasIndoorLayout } from "./BuildingExplorer/manifest";
import { ScheduleAvailability } from "./BuildingExplorer/roomStatus";
import { useIndoorLayout } from "./BuildingExplorer/useIndoorLayout";
import { compareRoomNums } from "../../lib/compareRoomNums";
import { meetingTypes } from "../../lib/meeting-types";
import { isMeetingOngoing, doesMeetingHappen, useMoment } from "../../lib/moment-context";
import { useTimeRange } from "../../lib/timeRange";
import { Day } from "../../lib/Day";

/** The Material Design "arrow back" icon. */
export function BackIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      className="icon"
    >
      <path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" />
    </svg>
  );
}

/**
 * Fades in when the image loads.
 *
 * TIP: Set `key` to the same value as `src` so the image re-fades in when `src`
 * changes.
 */
export function Image({
  className = "",
  ...props
}: ImgHTMLAttributes<HTMLImageElement>) {
  const [imageLoaded, setImageLoaded] = useState(false);

  return (
    <img
      {...props}
      className={`${className} image ${imageLoaded ? "" : "image-loading"}`}
      onLoad={() => setImageLoaded(true)}
    />
  );
}

export type RoomListProps = {
  building: string;
  rooms: Record<string, RoomMeeting[]>;
};

export function RoomList({ building, rooms }: RoomListProps) {
  const moment = useMoment();
  const selectedRange = useTimeRange();

  if (Object.keys(rooms).length === 0) {
    return (
      <div className="empty">
        <p>
          This building isn't used for any classes this week, as far as WebReg
          is concerned.
        </p>
      </div>
    );
  }

  return (
    <div className="room-list">
      <div className="rooms">
        {Object.entries(rooms)
          .sort(([a], [b]) => compareRoomNums(a, b))
          .map(([room, meetings]) => {
            // Use the same time standard as BuildingButton.
            const activeMeeting = meetings.find((meeting) => {
              if (!selectedRange) {
                return isMeetingOngoing(meeting, moment);
              }

              const selectedDay = Day.fromId(selectedRange.dayId);

              return (
                doesMeetingHappen(
                  meeting,
                  moment,
                  selectedDay,
                  meeting.special
                ) &&
                +meeting.time.start < selectedRange.endMin &&
                +meeting.time.end > selectedRange.startMin
              );
            });

            const soon =
              !selectedRange &&
              !!activeMeeting &&
              moment.time < activeMeeting.time.start;

            return (
              <Link
                key={room}
                view={{ type: "building", building, room }}
                className={`room ${
                  activeMeeting
                    ? soon
                      ? "soon"
                      : "active"
                    : "inactive"
                }`}
              >
                <div className="room-name">
                  {building} {room}
                </div>

                {moment.type !== "term" ? (
                  <div className="current-meeting">
                    {activeMeeting ? (
                      <>
                        {activeMeeting.course}{" "}
                        {soon ? (
                          "soon"
                        ) : (
                          <>
                            (
                            <abbr
                              title={`${
                                meetingTypes[activeMeeting.type]
                              } with up to ${
                                activeMeeting.capacity
                              } student${
                                activeMeeting.capacity === 1 ? "" : "s"
                              }`}
                            >
                              {activeMeeting.type}
                            </abbr>
                            )
                          </>
                        )}
                      </>
                    ) : (
                      "Available"
                    )}
                  </div>
                ) : null}
              </Link>
            );
          })}
      </div>
    </div>
  );
}

const DAYS = [1, 2, 3, 4, 5, 6, 7];
const WEEKDAYS = [1, 2, 3, 4, 5];
const SCALE = 1; // px per min

export type RoomScheduleProps = {
  meetings: RoomMeeting[];
};
export function RoomSchedule({ meetings }: RoomScheduleProps) {
  const moment = useMoment();
  const [day, setDay] = useState<number | null>(null);

  if (meetings.length === 0) {
    return (
      <div className="empty">
        <p>
          This room isn't used for any classes this week, as far as WebReg is
          concerned.
        </p>
      </div>
    );
  }

  const actualMeetings = Object.fromEntries(
    DAYS.map((day) => [
      day,
      meetings.filter((meeting) =>
        doesMeetingHappen(
          meeting,
          moment, // WebReg weeks start on Monday
          moment.date.monday.add(day - 1),
          meeting.special
        )
      ),
    ])
  );
  const hasWeekend =
    actualMeetings[6].length > 0 || actualMeetings[7].length > 0;
  const filteredMeetings =
    day !== null ? actualMeetings[day] : Object.values(actualMeetings).flat();
  const earliest = filteredMeetings.reduce(
    (acc, curr) => Math.min(acc, +curr.time.start),
    Infinity
  );
  const latest = filteredMeetings.reduce(
    (acc, curr) => Math.max(acc, +curr.time.end),
    -Infinity
  );

  return (
    <div className="schedule">
      <div className="day-names-wrapper">
        <div className="gradient gradient-bg gradient-top" />
        <div className="day-names">
          {(hasWeekend ? DAYS : WEEKDAYS).map((weekDay) => (
            <button
              className={`day day-name ${
                weekDay === day ? "selected-day" : ""
              }`}
              key={weekDay}
              onClick={() =>
                setDay((day) => (weekDay === day ? null : weekDay))
              }
            >
              {Day.dayName(weekDay, "short")}
            </button>
          ))}
        </div>
      </div>
      <div className={`meetings-wrapper ${day === null ? "full-week" : ""}`}>
        {(day !== null ? [day] : hasWeekend ? DAYS : WEEKDAYS).map((day) => {
          const date = moment.date.monday.add(day - 1);
          const holiday = moment.holidays[date.id];
          const dayBeforeQuarter =
            date.id === moment.currentTerm.termDays.start.id - 1;
          return (
            <div
              className={`day meetings ${
                holiday || dayBeforeQuarter ? "has-holiday" : ""
              }`}
              key={day}
              style={{ height: `${(latest - earliest) / SCALE}px` }}
            >
              {holiday ? (
                <p className="schedule-holiday-notice">{holiday}</p>
              ) : dayBeforeQuarter ? (
                // For week 0
                <p className="schedule-holiday-notice">
                  Quarter begins tomorrow
                </p>
              ) : null}
              {actualMeetings[day]
                .sort((a, b) => +a.time.start - +b.time.start)
                .map((meeting) => (
                  <Link
                    key={`${meeting.course} ${meeting.time.start}`}
                    view={{ type: "course", course: meeting.course }}
                    className={`meeting ${
                      isMeetingOngoing(meeting, moment) ? "current" : ""
                    } ${meeting.kind === "exam" ? "exam" : ""}`}
                    style={{
                      top: `${(+meeting.time.start - earliest) / SCALE}px`,
                      height: `${
                        (+meeting.time.end - +meeting.time.start) / SCALE
                      }px`,
                    }}
                  >
                    <div className="meeting-name">
                      {meeting.course} (
                      <abbr
                        title={`${meetingTypes[meeting.type]} with up to ${
                          meeting.capacity
                        } student${meeting.capacity === 1 ? "" : "s"}`}
                      >
                        {meeting.type}
                      </abbr>
                      )
                    </div>
                    <div className="meeting-time">
                      {meeting.time.start.formatRange(meeting.time.end)}
                    </div>
                    {meeting.special && (
                      <abbr
                        className="special-summer"
                        title="This meeting is from a Special Summer Session course."
                      >
                        S3
                      </abbr>
                    )}
                  </Link>
                ))}
              {moment.date.day === day &&
                earliest <= +moment.time &&
                +moment.time < latest && (
                  <div
                    className="now"
                    style={{
                      top: `${(+moment.time - earliest) / SCALE}px`,
                    }}
                  />
                )}
            </div>
          );
        })}
      </div>
      <footer className="disclaimer-wrapper">
        <div className="gradient gradient-bg gradient-bottom" />
        <p className="disclaimer">
          Note: some classes book rooms but don't meet.
        </p>
      </footer>
    </div>
  );
}

type BuildingPanelContentProps = {
  building: BuildingDatum;
  room: string | null;
  rooms: Record<string, RoomMeeting[]>;
};
function BuildingPanelContent({
  building: { code, images, college, name },
  room,
  rooms,
}: BuildingPanelContentProps) {
  const lastRoom = useLast("", room);

  const imageUrl = images[0]?.url; // TODO: Compress

  return (
    <>
      <header
        className={`building-name ${
          room ? "schedule-view" : "list-view"
        } college-${college}`}
      >
        {images.length > 0 && (
          <Image
            className="building-header-image"
            src={imageUrl}
            key={imageUrl}
          />
        )}
        <Link
          view={room ? { type: "building", building: code } : null}
          className="icon-btn back"
          back={([previous]) => {
            // If the user just came from a room list then go back to it
            if (previous && previous.type === "building" && !previous.room) {
              return 0;
            } else {
              return null;
            }
          }}
        >
          <BackIcon />
        </Link>
        <AbbrevHeading
          heading="h2"
          abbrev={
            <span>
              {code} <span className="room-number">{lastRoom}</span>
            </span>
          }
        >
          {name}
        </AbbrevHeading>
        <Link
          view={{ type: "default" }}
          className="icon-btn close"
          back={([previous, before]) => {
            if (!previous) {
              return null;
            }
            // If the building panel was directly opened, go back
            if (previous.type === "default") {
              return 0;
            }
            // If the building panel was opened two pages ago, and this is a
            // room schedule,
            if (room && before && before.type === "default") {
              // Ensure that the direct previous entry was a room list
              if (previous.type === "building" && !previous.room) {
                return 1;
              }
            }
            return null;
          }}
        >
          <CloseIcon />
        </Link>
      </header>
      {room ? (
        <RoomSchedule meetings={rooms[room] ?? []} />
      ) : (
        <>
          <div className="gradient gradient-sticky gradient-top" />
          <RoomList building={code} rooms={rooms} />
          {images.length > 0 ? (
            <div className="building-images">
              {images.map((image) => {
                const imageUrl = image.url; // TODO: Compress
                return (
                  <a
                    href={image.url}
                    className="building-image-link"
                    key={imageUrl}
                    target="_blank"
                  >
                    <Image
                      className="building-image"
                      src={imageUrl}
                      loading="lazy"
                      width={image.size[0]}
                      height={image.size[1]}
                    />
                  </a>
                );
              })}
            </div>
          ) : null}
          <div className="gradient gradient-sticky gradient-bottom" />
        </>
      )}
    </>
  );
}

export type BuildingPanelProps = BuildingPanelContentProps & {
  visible: boolean;
  rightPanelOpen: boolean;
  availability: ScheduleAvailability;
  explorerIntro: ExplorerIntro;
  explorerEnabled: boolean;
  onExplorerEnabled_s: (enabled: boolean) => void;
};
export function BuildingPanel({ visible, rightPanelOpen, ...props }: BuildingPanelProps) {

  // Get the selected building code
  const code = props.building.code;

  // Get all room numbers in this building
  const roomKeys = useMemo(
    () => Object.keys(props.rooms),
    [props.rooms]
  );

  // Load the indoor layout for this building
  const layout = useIndoorLayout(
    code,
    props.building.name,
    true,
    roomKeys
  );

  // Determine whether the 3D viewer should be displayed
  const explorerOpen =
    props.explorerEnabled && hasIndoorLayout(code);

  // Track which room the user is hovering over
  const [hoveredRoom, setHoveredRoom] = useState<string | null>(null);

  return (
    <div
      className={`building-panel ${
        visible ? "" : "building-panel-invisible"
      } ${rightPanelOpen ? "right-panel-open" : ""} ${
        explorerOpen ? "explorer-mode" : ""
      }`}
    >
      {explorerOpen && (
        <BuildingExplorer
          key={code}
          building={props.building}
          room={props.room}
          rooms={props.rooms}
          availability={props.availability}
          layout={layout}
          active={visible}
          intro={props.explorerIntro}
          hoveredRoom={hoveredRoom}
          onHoverRoom_s={setHoveredRoom}
          layoutKey={`${rightPanelOpen}`}
        />
      )}

      <div className="building-panel-content">
        <BuildingPanelContent
          key={code}
          {...props}
        />
      </div>
    </div>
  );
}
