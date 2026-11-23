import type { DiscoverFilter } from "./types";

/** A named release period; open-ended at either side */
export interface Period {
  name: string;
  from: number | null;
  to: number | null;
}

/** Film-history eras. Dates are the commonly cited ones; the edges are debatable and some eras overlap. */
export const ERAS: Period[] = [
  { name: "Silent era", from: null, to: 1929 },
  { name: "Golden Age", from: 1930, to: 1959 },
  { name: "New Hollywood", from: 1967, to: 1982 },
  { name: "Blockbuster era", from: 1975, to: 1989 },
  { name: "90s indie boom", from: 1989, to: 1999 },
  { name: "Streaming era", from: 2015, to: null },
];

/** Windows ending today, so they never go stale. Whole years, so a saved search still reads sensibly. */
export function recentPeriods(year = new Date().getFullYear()): Period[] {
  return [
    { name: "This year", from: year, to: null },
    { name: "Last 2 years", from: year - 1, to: null },
    { name: "Last 5 years", from: year - 4, to: null },
  ];
}

/** "1967–82", "2015–", "before 1930" */
export function yearsLabel({ from, to }: Pick<Period, "from" | "to">): string {
  if (from !== null && to !== null) {
    const sameCentury = Math.floor(from / 100) === Math.floor(to / 100);
    return `${from}–${sameCentury ? String(to).slice(2) : to}`;
  }
  if (from !== null) return `${from}–`;
  return `before ${(to as number) + 1}`;
}

/** The release-date filters for a period */
export function periodFilters({ from, to }: Pick<Period, "from" | "to">): DiscoverFilter[] {
  return [
    ...(from !== null ? [{ type: "releaseYear", key: "primary_release_date.gte", value: `${from}-01-01` }] : []),
    ...(to !== null ? [{ type: "releaseYear", key: "primary_release_date.lte", value: `${to}-12-31` }] : []),
  ];
}

/** The name for a range, if it's one of the recent windows or an era: "Last 5 years", "New Hollywood (1967–82)" */
export function namePeriod(from: number | null, to: number | null): string | null {
  const recent = recentPeriods().find((period) => period.from === from && period.to === to);
  if (recent) return recent.name;
  const era = ERAS.find((period) => period.from === from && period.to === to);
  return era ? `${era.name} (${yearsLabel(era)})` : null;
}
