import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { buildings } from "./lib/buildings";
import { coursesToClassrooms, TermBuildings } from "./lib/coursesToClassrooms";
import { Day } from "./lib/Day";
import { getHolidays } from "./lib/holidays";
import { mapPosition, northeast, PADDING, southwest } from "./lib/locations";
import { fromViewTerm, MomentContext } from "./lib/moment-context";
import { Course } from "./lib/section-types";
import { Term, TermCache, TermError } from "./lib/TermCache";
import { ExplorerIntro } from "./components/BuildingPanel/BuildingExplorer/BuildingExplorer";
import { hasIndoorLayout } from "./components/BuildingPanel/BuildingExplorer/manifest";
import { ScheduleAvailability } from "./components/BuildingPanel/BuildingExplorer/roomStatus";
import { CurrentTerm, getTerm, getTermId, Season, termCode } from "./lib/terms";
import { useLast } from "./lib/useLast";
import { viewTermsEqual, OnView, viewFromUrl, viewToUrl, ViewWithTerm } from "./lib/View";
import { Time } from "./lib/Time";
import { useTimeRange, type TimeRange } from "./lib/timeRange";
import { useStableCallback } from "./lib/useStable";
import { BuildingPanel } from "./components/BuildingPanel/BuildingPanel";
import { BuildingButton } from "./components/Map/BuildingButton";
import { CurrentTime } from "./components/CurrentTime";
import { Map } from "./components/Map/Map";
import { TimePicker, TimePickerButton } from "./components/TimePicker";
import { HolidayModal } from "./components/HolidayModal";
import { navigate } from "./components/shared/Link";
import { Notice } from "./components/Notice";
import { QuarterSwitcher } from "./components/QuarterSwitcher";
import { ModalView, ResultModal } from "./components/SearchBar/ResultModal";
import { SearchBar, State } from "./components/SearchBar/SearchBar";
import { TermStatus } from "./components/TermStatus";
import "./MapPage.css";
import { Help } from "./components/Help";

const EXPLORER_PREFERENCE_KEY = "ucsd-classrooms:indoor-3d";

/** Phones start with the room list, which is quicker to scan on a small screen. */
function defaultEnabled(): boolean {
  return true;
}

function readExplorerPreference(): boolean {
  try {
    const stored = window.localStorage.getItem(EXPLORER_PREFERENCE_KEY);
    return stored === null ? defaultEnabled() : stored === "on";
  } catch {
    return defaultEnabled();
  }
}

/**
 * Whether to show the 3D indoor explorer. Stored per browser (not in the URL)
 * so links stay the same for everyone; the room list is always available.
 */
export function useExplorerPreference(): [boolean, (enabled: boolean) => void] {
  const [enabled, setEnabled] = useState(readExplorerPreference);
  const set_s = useCallback((value: boolean) => {
    setEnabled(value);
    try {
      window.localStorage.setItem(EXPLORER_PREFERENCE_KEY, value ? "on" : "off");
    } catch {
      // Storage may be unavailable (private mode); the choice lasts this session
    }
  }, []);
  return [enabled, set_s];
}

/**
 * Represents the state of the app:
 * - If the object is `null`, then the app is fetching classroom data.
 * - If `buildings` is defined, the object should not be empty. Show the
 *   classrooms, and display the errors in a corner if any.
 * - If there are no classes, show the errors in an overlay message.
 * - If there are no classes and no errors, then show that school is on break.
 */
type MapPageState = {
  /** If undefined, then that means there are no classes for this time. */
  buildings?: TermBuildings;
  status: TermStatus[];
  errors: TermError[];
  season: Season;
  holiday?: string;
};

function getTerms({ year, season, current }: CurrentTerm): Term[] {
  const terms: Term[][] = [
    current ? [{ year, quarter: season }] : [],
    season === "S1" || season === "S2" || (season === "FA" && !current)
      ? [{ year, quarter: "S3" }]
      : [],
  ];
  return terms.flat();
}

export type MapPageProps = {
  title: string;
};
export function MapPage({ title }: MapPageProps) {
  const [realTime, setRealTime] = useState(true);
  const [moment, setMoment] = useState(() => fromViewTerm(null));
  useEffect(() => {
    if (realTime) {
      const intervalId = setInterval(() => {
        setMoment((moment) => {
          // Avoid unnecessary rerenders by returning original object if they have
          // the same values
          const newMoment = fromViewTerm(null);
          return newMoment.type !== "now" ||
            +moment.date !== +newMoment.date ||
            +moment.time !== +newMoment.time
            ? newMoment
            : moment;
        });
      }, 1000);
      return () => {
        clearInterval(intervalId);
      };
    }
  }, [realTime]);

  // Welcome popup on the first visit, then the tutorial video on request
  const [showWelcome, setShowWelcome] = useState(
    () => localStorage.getItem("welcomeSeen") !== "true"
  );
  const [showTutorial, setShowTutorial] = useState(false);
  const handleStartTutorial = () => {
    localStorage.setItem("welcomeSeen", "true");
    setShowWelcome(false);
    setShowTutorial(true);
  };
  const handleSkipWelcome = () => {
    setShowWelcome(false);
    localStorage.setItem("welcomeSeen", "true");
  };
  const handleCloseTutorial = () => {
    setShowTutorial(false);
    localStorage.setItem("welcomeSeen", "true");
  };

  const termCache = useRef(new TermCache());
  const [state, setState] = useState<MapPageState | null>(null);

  // TODO: Show errors, if any, in a corner
  const noticeVisible = !state?.buildings;

  const [showDatePanel, setShowDatePanel] = useState(false);
  const selectedRange = useTimeRange();

  const [buildingCode, setBuildingCode] = useState<string | null>(null);
  const lastBuilding = useLast("CENTR", buildingCode);
  const [scrollTo, setScrollTo] = useState({ building: "CENTR", init: true });
  const [room, setRoom] = useState<string | null>(null);
  const [explorerEnabled, setExplorerEnabled_s] = useExplorerPreference();

  const explorerIntro: ExplorerIntro = "fade";

  const [showResults, setShowResults] = useState(false);
  const [searchState, setSearchState] = useState<State>({ type: "unloaded" });
  const [modal, setModal] = useState<ModalView | null>(null);
  const modalView = useLast<ModalView>(
    { type: "course", course: { code: "", title: "", groups: [] } },
    modal
  );

  const momentDateId = moment.date.id;

  const terms = useMemo(
    () => getTerms(getTerm(Day.fromId(momentDateId))),
    [momentDateId]
  );
  const termId = terms
    .map((term) => termCode(term.year, term.quarter))
    .join(" ");

  const datePanelVisible = showDatePanel;
  const buildingPanelVisible = buildingCode !== null && !noticeVisible;
  const availability: ScheduleAvailability = !state?.buildings
    ? "unavailable"
    : state.errors.length > 0
    ? "partial"
    : "complete";

  /** Only called by the `useEffect` below, whenever `moment.date` changes */
  async function handleDate(date: Day, skipHolidayCheck: boolean) {
    const currentTerm = getTerm(date);
    const { season, finals } = currentTerm;
    const terms = getTerms(currentTerm);
    const holiday = getHolidays(date.year)[date.id];
    if (!skipHolidayCheck && (holiday || terms.length === 0)) {
      // Have the date selector open for the user to select another day
      setState({ errors: [], status: [], season, holiday });
      return;
    }
    const maybePromise = termCache.current.requestTerms(terms);
    if (maybePromise instanceof Promise) {
      // Show "Loading..."
      setState(null);
    }
    const { successes, errors } =
      maybePromise instanceof Promise ? await maybePromise : maybePromise;
    const courses = successes.flatMap((result) => result.result.courses);
    // Summer sessions' finals week overlaps with classes, it seems like?
    const finalsWeek = finals && season !== "S1" && season !== "S2";
    const classrooms = coursesToClassrooms(courses);
    for (const building of Object.keys(classrooms)) {
      if (!buildings[building]) {
        console.warn(`${building} does not exist.`);
      }
    }
    // For future quarters, all finals are TBA, but that doesn't mean the week
    // is on break.
    const empty =
      Object.keys(classrooms).length === 0 &&
      !(finalsWeek && courses.length > 0);
    setState({
      buildings: empty ? undefined : classrooms,
      status: [
        ...successes.map(
          (result): TermStatus => [result.request, result.result.scraped]
        ),
        ...errors.map((error): TermStatus => [error.request, error.type]),
      ],
      errors,
      season,
    });
  }

  const viewingGenericDay = moment.currentTerm.week === -1;
  useEffect(() => {
    handleDate(Day.fromId(momentDateId), viewingGenericDay);
  }, [momentDateId, viewingGenericDay]);

  /**
   * Called whenever extra schedule data (e.g. remote classes) are needed, e.g.
   * the search bar.
   */
  async function loadTerms(terms: Term[], termId: string): Promise<Course[]> {
    const maybePromise = termCache.current.requestTerms(terms, true);
    if (maybePromise instanceof Promise) {
      // Show "Loading..."
      setSearchState({ type: "loading" });
    }
    const { successes, errors } =
      maybePromise instanceof Promise ? await maybePromise : maybePromise;
    const courses = successes.flatMap((result) => result.result.courses);
    setSearchState({
      type: "loaded",
      termId,
      data: {
        courses,
        professors: Array.from(
          new Set(
            courses.flatMap((course) =>
              course.groups.flatMap((group) =>
                group.instructors.map(({ first, last }) => `${last}, ${first}`)
              )
            )
          ),
          (name) => {
            const [last, first] = name.split(", ");
            return { first, last };
          }
        ),
      },
      // Don't show `unavailable` errors since it's already shown by the term
      // status
      offline: errors
        .filter((error) => error.type === "offline")
        .map((error) => error.request),
    });
    return courses;
  }

  const handleView_s = useStableCallback(async (view: ViewWithTerm) => {
    setRealTime(view.term === null);
    setMoment(fromViewTerm(view.term));
    setShowResults(!!view.searching);
    if (view.type === "default") {
      setModal(null);
      setBuildingCode(null);
      document.title = title;
      return;
    }
    if (view.type === "building") {
      setScrollTo({ building: view.building, init: false });
      setBuildingCode(view.building);
      setModal(null);
      setRoom(view.room ?? null);
      document.title = `${
        view.room
          ? `${view.building} ${view.room}`
          : buildings[view.building]?.name ?? view.building
      } · ${title}`;
      return;
    }
    setBuildingCode(null);
    const courses =
      searchState.type === "loaded" && searchState.termId === termId
        ? searchState.data.courses
        : await loadTerms(terms, termId);
    if (view.type === "course") {
      const course = courses.find((course) => course.code === view.course);
      if (course) {
        setModal({ type: "course", course });
        document.title = `${view.course} · ${title}`;
      } else {
        setModal({
          type: "course",
          course: { code: view.course, title: view.course, groups: [] },
        });
        document.title = `Course not found · ${title}`;
      }
    } else {
      const [last, first] = view.name.split(", ");
      setModal({
        type: "professor",
        professor: {
          first,
          last,
          courses: courses.flatMap((course) => {
            const groups = course.groups.filter((group) =>
              group.instructors.some(
                (prof) => prof.first === first && prof.last === last
              )
            );
            return groups.length > 0 ? [{ ...course, groups }] : [];
          }),
        },
      });
      document.title = `${first} ${last} · ${title}`;
    }
  });

  useEffect(() => {
    const initView = viewFromUrl(window.location.href);
    if (initView.searching) {
      // On page load, if #search is in the URL, remove it
      window.history.replaceState(
        window.history.state,
        "",
        viewToUrl({ ...initView, searching: false })
      );
    }
  }, []);

  useEffect(() => {
    handleView_s(viewFromUrl(window.location.href));
    const handlePopstate = () => {
      handleView_s(viewFromUrl(window.location.href));
    };
    window.addEventListener("popstate", handlePopstate);
    return () => {
      window.removeEventListener("popstate", handlePopstate);
    };
    // Unintuitively, searchState is a dependency in handleView. Otherwise,
    // going back/forth will use courses from the wrong term
  }, [handleView_s, searchState]);

  const currentTermId = getTermId(
    moment.currentTerm.year,
    moment.currentTerm.season
  );

  return (
    <OnView.Provider value={handleView_s}>
      <MomentContext.Provider value={moment}>
        <div className="left-controls">
        <SearchBar
          state={searchState}
          terms={terms}
          termId={termId}
          buildings={state?.buildings ? Object.keys(state?.buildings) : []}
          showResults={showResults}
          onSearch={(showResults) => {
            setShowResults(showResults);
            const currentView = viewFromUrl(window.location.href);
            navigate(handleView_s, {
              view: { ...currentView, searching: showResults },
              back: ([previous]) => {
                if (
                  showResults ||
                  !previous ||
                  previous.type !== currentView.type ||
                  !viewTermsEqual(previous.term, currentView.term)
                ) {
                  return null;
                }
                if (!previous.searching) {
                  return 0;
                } else {
                  return null;
                }
              },
            });
            if (
              searchState.type === "unloaded" ||
              (searchState.type === "loaded" && searchState.termId !== termId)
            ) {
              loadTerms(terms, termId);
            }
          }}
          visible={!noticeVisible}
        />

        <TimePickerButton
          open={showDatePanel}
          onToggle={() => setShowDatePanel(!showDatePanel)}
        />
        </div>

        <ResultModal view={modalView} open={modal !== null} />
        <HolidayModal holiday={state?.holiday} />
        <div
          className={`corner ${
            buildingPanelVisible ? "bottom-panel-open" : ""
          } ${datePanelVisible ? "date-panel-open" : ""}`}
        >
         
          <QuarterSwitcher
            currentTermId={currentTermId}
            inQuarter={moment.currentTerm.current}
            buildingCode={buildingCode}
            room={room}
          />
          <CurrentTime selectedRange={selectedRange} />
          <TermStatus statuses={state?.status} />
        </div>
        <TimePicker
          date={moment.date}
          onSelection={(range: TimeRange) => {
            navigate(handleView_s, {
              view: {
                ...viewFromUrl(window.location.href),
                term: {
                  ...moment,
                  date: Day.fromId(range.dayId),
                  time: new Time(
                    Math.floor(range.startMin / 60),
                    range.startMin % 60
                  ),
                },
              },
            });
          }}
          onDate={(date: Day) => {
            navigate(handleView_s, {
              view: {
                ...viewFromUrl(window.location.href),
                term: { ...moment, date },
              },
            });
          }}
          time={moment.time}
          onTime={(time) => {
            navigate(handleView_s, {
              view: {
                ...viewFromUrl(window.location.href),
                term: { ...moment, time },
              },
            });
          }}
          useNow={realTime}
          onUseNow={(useNow) => {
            if (useNow === realTime) {
              return;
            }
            navigate(handleView_s, {
              view: {
                ...viewFromUrl(window.location.href),
                term: useNow ? null : moment,
              },
            });
          }}
          visible={showDatePanel}
          closeable={true}
          className={`${
            buildingPanelVisible ? "date-time-panel-bottom-panel" : ""
          } ${noticeVisible ? "date-time-panel-notice-visible" : ""}`}
          onClose={() => setShowDatePanel(false)}
        />
        <div className="buildings-wrapper">
          <Notice
            visible={noticeVisible}
            datePanelOpen={datePanelVisible}
            loading={state === null}
            errors={state?.errors ?? []}
            holiday={state?.holiday}
            season={state?.season}
          />
          <Map>
            <div
              className="scroll-area"
              style={{
                width: `calc(${northeast.x - southwest.x + PADDING.horizontal * 2}px * var(--map-zoom))`,
                height: `calc(${southwest.y - northeast.y + PADDING.top + PADDING.bottom}px * var(--map-zoom))`,
                backgroundSize: `calc(${mapPosition.width}px * var(--map-zoom))`,
                backgroundPosition: `calc(${mapPosition.x}px * var(--map-zoom)) calc(${mapPosition.y}px * var(--map-zoom))`,
              }}
            />
            {Object.values(buildings).map((building) => (
              <BuildingButton
                key={building.code}
                building={building}
                rooms={Object.values(state?.buildings?.[building.code] ?? {})}
                selected={building.code === buildingCode}
                scrollTarget={
                  building.code === scrollTo.building ? scrollTo : null
                }
                visible={!!state?.buildings && building.code in state.buildings}
              />
            ))}
          </Map>
        </div>
        <BuildingPanel
          building={
            buildings[lastBuilding] ?? {
              code: lastBuilding,
              college: "",
              images: "",
              location: [0, 0],
              name: lastBuilding,
            }
          }
          room={room}
          rooms={state?.buildings?.[lastBuilding] ?? {}}
          visible={buildingPanelVisible}
          rightPanelOpen={datePanelVisible}
          availability={availability}
          explorerIntro={explorerIntro}
          explorerEnabled={explorerEnabled}
          onExplorerEnabled_s={setExplorerEnabled_s}
        />
        <Help
          showWelcome={showWelcome}
          showTutorial={showTutorial}
          onOpenTutorial={() => setShowTutorial(true)}
          onStartTutorial={handleStartTutorial}
          onSkipWelcome={handleSkipWelcome}
          onCloseTutorial={handleCloseTutorial}
        />
      </MomentContext.Provider>
    </OnView.Provider>
  );
}
