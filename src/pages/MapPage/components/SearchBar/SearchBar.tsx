import { useEffect, useRef, useState, useMemo } from "react";
import { useMoment } from "../../lib/moment-context";
import { Course } from "../../lib/section-types";
import { Term } from "../../lib/TermCache";
import { ClearIcon } from "../shared/CloseIcon";
import { View } from "../../lib/View";
import { Link } from "../shared/Link";
import { buildings } from "../../lib/buildings";
import { termName } from "../../lib/terms";

/** The Material Design "search" icon. */
export function SearchIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 -960 960 960"
      className="icon"
    >
      <path d="M784-120 532-372q-30 24-69 38t-83 14q-109 0-184.5-75.5T120-580q0-109 75.5-184.5T380-840q109 0 184.5 75.5T640-580q0 44-14 83t-38 69l252 252-56 56ZM380-400q75 0 127.5-52.5T560-580q0-75-52.5-127.5T380-760q-75 0-127.5 52.5T200-580q0 75 52.5 127.5T380-400Z" />
    </svg>
  );
}

export type SearchResultProps = {
  name?: string;
  code?: string;
  primary: "name" | "code";
  match?: {
    start: number;
    end: number;
  };
  selected: boolean;
  view: View;
};
export function SearchResult({
  name,
  code,
  primary: primaryField,
  match,
  selected,
  view,
}: SearchResultProps) {
  const ref = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    if (selected) {
      ref.current?.scrollIntoView({ block: "nearest" });
    }
  }, [selected]);

  const nameFirst = primaryField === "name";
  const primary = nameFirst ? name : code;
  const secondary = nameFirst ? code : name;

  return (
    <Link
      view={view}
      className={`result ${selected ? "result-selected" : ""}`}
      elemRef={ref}
    >
      {primary !== undefined && (
        <p
          className={`result-primary ${
            nameFirst ? "result-name" : "result-code"
          }`}
        >
          {match ? (
            <>
              {primary.slice(0, match.start)}
              <span className="result-match">
                {primary.slice(match.start, match.end)}
              </span>
              {primary.slice(match.end)}
            </>
          ) : (
            primary
          )}
        </p>
      )}
      {secondary !== undefined && (
        <p
          className={`result-secondary ${
            nameFirst ? "result-code" : "result-name"
          }`}
        >
          {secondary}
        </p>
      )}
    </Link>
  );
}

export type SearchData = {
  courses: Course[];
  professors: { first: string; last: string }[];
  buildings: string[];
};

type ResultScore = {
  score: number;
  match?: {
    start: number;
    end: number;
  };
};
type CourseResult = {
  code: string;
  title: string;
  in: "code" | "title";
} & ResultScore;
type ProfessorResult = {
  first: string;
  last: string;
  order: "forward" | "reverse";
  /** The name displayed as `Last, First`. */
  id: string;
} & ResultScore;
type BuildingResult = { code: string; in: "code" | "name" } & ResultScore;
type SearchResults = {
  courses: CourseResult[];
  professors: ProfessorResult[];
  buildings: BuildingResult[];
};

function score(string: string, query: string): ResultScore {
  if (string === "") {
    return { score: 0 };
  }
  string = string.toLocaleLowerCase();
  if (string === query) {
    return { score: 3, match: { start: 0, end: string.length } };
  }
  if (string.startsWith(query)) {
    return {
      score: 2 + (/\W/.test(string[query.length]) ? 0.5 : 0),
      match: { start: 0, end: query.length },
    };
  }
  const index = string.indexOf(query);
  if (index !== -1) {
    return {
      score:
        1 +
        (/\W/.test(string[index - 1]) &&
        (index + query.length === string.length ||
          /\W/.test(string[index + query.length]))
          ? 0.5
          : 0),
      match: { start: index, end: index + query.length },
    };
  }
  return { score: 0 };
}

/** The first parameter wins ties. */
function maxResult<T extends ResultScore>(a: T, b: T): T {
  return a.score >= b.score ? a : b;
}

function sortResults<T extends ResultScore>(results: T[]): T[] {
  return results
    .filter((result) => result.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 15);
}

function search(data: SearchData, query: string): SearchResults {
  if (query === "") {
    return { courses: [], buildings: [], professors: [] };
  }
  const results: SearchResults = {
    courses: sortResults(
      data.courses.map((course) =>
        maxResult(
          { ...course, in: "title", ...score(course.title, query) },
          { ...course, in: "code", ...score(course.code, query) }
        )
      )
    ),
    professors: sortResults(
      data.professors.map(({ first, last }) => {
        const id = `${last}, ${first}`;
        return maxResult(
          {
            first,
            last,
            id,
            order: "forward",
            ...score(`${first} ${last}`, query),
          },
          { first, last, id, order: "reverse", ...score(id, query) }
        );
      })
    ),
    buildings: sortResults(
      data.buildings.map((code) =>
        maxResult(
          { code, in: "name", ...score(buildings[code]?.name ?? "", query) },
          { code, in: "code", ...score(code, query) }
        )
      )
    ),
  };

  const sections =
    (results.courses.length > 0 ? 1 : 0) +
    (results.professors.length > 0 ? 1 : 0) +
    (results.buildings.length > 0 ? 1 : 0);
  const maxSectionLength = sections === 3 ? 5 : sections === 2 ? 7 : 12;
  return {
    courses: results.courses.slice(0, maxSectionLength),
    professors: results.professors.slice(0, maxSectionLength),
    buildings: results.buildings.slice(0, maxSectionLength),
  };
}

export type SearchResultsProps = {
  query: string;
  data: SearchData;
  index: number | null;
  /** Shown when nothing matches the query. */
  emptyMessage: string;
};
export function SearchResults({
  query,
  data,
  index,
  emptyMessage,
}: SearchResultsProps) {
  const results = useMemo(
    () => search(data, query.toLowerCase()),
    [query, data]
  );
  const length =
    results.courses.length +
    results.professors.length +
    results.buildings.length;
  index = index === null ? -1 : ((index % length) + length) % length;
  if (length === 0) {
    if (query === "") {
      return null;
    } else {
      return <p className="no-results">{emptyMessage}</p>;
    }
  }
  return (
    <div className="results">
      {results.courses.length > 0 && (
        <h2 className="result-heading">Courses</h2>
      )}
      {results.courses.map((course, i) => (
        <SearchResult
          name={course.title}
          code={course.code}
          primary={course.in === "code" ? "code" : "name"}
          match={course.match}
          selected={i === index}
          view={{ type: "course", course: course.code }}
          key={`course\t${course.code}\t${course.in}`}
        />
      ))}
      {results.professors.length > 0 && (
        <h2 className="result-heading">Professors</h2>
      )}
      {results.professors.map((professor, i) => (
        <SearchResult
          name={
            professor.order === "forward"
              ? `${professor.first} ${professor.last}`
              : professor.id
          }
          primary="name"
          match={professor.match}
          selected={i + results.courses.length === index}
          view={{ type: "professor", name: professor.id }}
          key={`course\t${professor.id}\t${professor.order}`}
        />
      ))}
      {results.buildings.length > 0 && (
        <h2 className="result-heading">Buildings</h2>
      )}
      {results.buildings.map((building, i) => (
        <SearchResult
          name={buildings[building.code]?.name ?? building.code}
          code={building.code}
          primary={building.in === "code" ? "code" : "name"}
          match={building.match}
          selected={
            i + results.courses.length + results.professors.length === index
          }
          view={{ type: "building", building: building.code }}
          key={`course\t${building.code}\t${building.in}`}
        />
      ))}
    </div>
  );
}

export type State =
  | { type: "unloaded" }
  | { type: "loading" }
  | {
      type: "loaded";
      termId: string;
      data: Omit<SearchData, "buildings">;
      offline: Term[];
    };

export type SearchBarProps = {
  state: State;
  terms: Term[];
  termId: string;
  buildings: string[];
  showResults: boolean;
  onSearch: (showResults: boolean) => void;
};
export function SearchBar({
  state,
  terms,
  termId,
  buildings,
  showResults,
  onSearch,
}: SearchBarProps) {
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const ref = useRef<HTMLInputElement>(null);

  const moment = useMoment();
  const loaded = state.type === "loaded" && state.termId === termId;

  const names = terms.map(({ year, quarter }) => termName(year, quarter));

  // Days with nothing to search: a holiday, a break between quarters, or a
  // quarter we have no data for. Typing shows this instead of results.
  const pickAnotherDate = "Use the time picker to choose another date.";
  const holiday = moment.isHoliday ? moment.holidays[moment.date.id] : null;
  const season = moment.currentTerm.season;
  const breakName =
    season === "WI" ? "winter break" : season === "SP" ? "spring break" : "summer break";
  const noDataMessage = holiday
    ? `${holiday} is a campus holiday, so there's no schedule for this day. ${pickAnotherDate}`
    : terms.length === 0
    ? `It's ${breakName}, so there's no schedule for this day. ${pickAnotherDate}`
    : loaded &&
      state.type === "loaded" &&
      state.data.courses.length === 0 &&
      state.offline.length === 0
    ? `We don't have schedule data for ${names.join(" and ")}. ${pickAnotherDate}`
    : null;

  // What to say when there is data but the search finds nothing
  const emptyMessage =
    loaded && state.type === "loaded" && state.offline.length > 0
      ? `Couldn't load schedules for ${names.join(" and ")}.`
      : `No results from ${names.join(" nor ")}.`;
  const showingResults = showResults && query !== "" && (loaded || !!noDataMessage);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.shiftKey || e.ctrlKey || e.altKey || e.metaKey) {
        return;
      }
      if ((e.key === "/" || e.key === "s") && e.target === document.body) {
        ref.current?.focus();
        e.preventDefault();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  // TODO: show loading, offline errors with retry button
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        // This sucks but I'm too lazy to think of a good React way to do
        // this
        const selected = e.currentTarget
          .closest(".search-wrapper")
          ?.querySelector(".result-selected");
        if (selected instanceof HTMLElement) {
          selected.click();
        }
      }}
      className={`search-wrapper ${
        showingResults ? "showing-results" : ""
      }`}
    >
      <label className="search-bar">
        <SearchIcon />
        <input
          type="text"
          id="search"
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          aria-label="Search courses, people, and buildings."
          title="Press '/' to jump to the search box."
          placeholder="Search courses, people, buildings..."
          className="search-input"
          value={query}
          onChange={(e) => {
            setQuery(e.currentTarget.value);
            setIndex(0);
            onSearch(e.currentTarget.value.length > 0);
          }}
          onKeyDown={(e) => {
            if (e.shiftKey || e.ctrlKey || e.altKey || e.metaKey) {
              return;
            }
            if (e.key === "ArrowUp" || e.key === "ArrowDown") {
              setIndex((index) =>
                index === null
                  ? e.key === "ArrowUp"
                    ? -1
                    : 0
                  : index + (e.key === "ArrowUp" ? -1 : 1)
              );
              e.preventDefault();
            }
          }}
          onFocus={(e) => {
            onSearch(e.currentTarget.value.length > 0);
          }}
          ref={ref}
        />
        {query.length > 0 && (
          <button
            className="icon-btn clear-btn"
            type="reset"
            onClick={() => {
              setQuery("");
              onSearch(false);
            }}
          >
            <ClearIcon />
          </button>
        )}
      </label>
      {showingResults && noDataMessage ? (
        <p className="no-results">{noDataMessage}</p>
      ) : (
        loaded &&
        showResults && (
          <SearchResults
            query={query}
            data={{ ...state.data, buildings }}
            index={index}
            emptyMessage={emptyMessage}
          />
        )
      )}
    </form>
  );
}
