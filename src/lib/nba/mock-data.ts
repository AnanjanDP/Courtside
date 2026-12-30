export type Team = {
  id: string;
  city: string;
  name: string;
  abbreviation: string;
  record: string;
};

export type GameStatus = "live" | "upcoming" | "final";

export type Game = {
  id: string;
  date: string;
  away: Team;
  home: Team;
  status: GameStatus;
  venue: string;
  time: string;
  period?: number;
  clock?: string;
  awayQuarters?: number[];
  homeQuarters?: number[];
};

const team = (id: string, city: string, name: string, abbreviation: string, record: string): Team =>
  ({ id, city, name, abbreviation, record });

const teams = {
  bos: team("bos", "Boston", "Celtics", "BOS", "23–8"),
  nyk: team("nyk", "New York", "Knicks", "NYK", "21–10"),
  gsw: team("gsw", "Golden State", "Warriors", "GSW", "19–13"),
  lal: team("lal", "Los Angeles", "Lakers", "LAL", "20–12"),
  den: team("den", "Denver", "Nuggets", "DEN", "22–10"),
  phx: team("phx", "Phoenix", "Suns", "PHX", "18–14"),
  dal: team("dal", "Dallas", "Mavericks", "DAL", "17–15"),
  hou: team("hou", "Houston", "Rockets", "HOU", "21–11"),
  mia: team("mia", "Miami", "Heat", "MIA", "18–13"),
  mil: team("mil", "Milwaukee", "Bucks", "MIL", "20–12"),
  okc: team("okc", "Oklahoma City", "Thunder", "OKC", "25–6"),
  phi: team("phi", "Philadelphia", "76ers", "PHI", "16–15"),
  det: team("det", "Detroit", "Pistons", "DET", "19–13"),
  orl: team("orl", "Orlando", "Magic", "ORL", "18–14"),
};

export const demoDates = ["2026-12-29", "2026-12-30", "2026-12-31"] as const;
export const defaultDate = demoDates[1];

export const games: Game[] = [
  { id: "nyk-bos-1230", date: defaultDate, away: teams.nyk, home: teams.bos, status: "live", venue: "TD Garden", time: "7:30 PM", period: 4, clock: "08:24", awayQuarters: [26, 25, 29, 22], homeQuarters: [29, 28, 27, 24] },
  { id: "gsw-lal-1230", date: defaultDate, away: teams.gsw, home: teams.lal, status: "live", venue: "Crypto.com Arena", time: "8:00 PM", period: 3, clock: "04:12", awayQuarters: [28, 26, 18], homeQuarters: [30, 24, 16] },
  { id: "den-phx-1230", date: defaultDate, away: teams.den, home: teams.phx, status: "upcoming", venue: "Footprint Center", time: "9:00 PM" },
  { id: "dal-hou-1230", date: defaultDate, away: teams.dal, home: teams.hou, status: "upcoming", venue: "Toyota Center", time: "9:30 PM" },
  { id: "mia-mil-1230", date: defaultDate, away: teams.mia, home: teams.mil, status: "upcoming", venue: "Fiserv Forum", time: "10:00 PM" },
  { id: "phi-okc-1230", date: defaultDate, away: teams.phi, home: teams.okc, status: "final", venue: "Paycom Center", time: "5:00 PM", period: 4, awayQuarters: [24, 28, 25, 23], homeQuarters: [30, 27, 28, 26] },
  { id: "orl-det-1230", date: defaultDate, away: teams.orl, home: teams.det, status: "final", venue: "Little Caesars Arena", time: "6:00 PM", period: 4, clock: "OT", awayQuarters: [25, 26, 23, 27, 9], homeQuarters: [24, 28, 25, 24, 12] },
  { id: "mil-bos-1229", date: demoDates[0], away: teams.mil, home: teams.bos, status: "final", venue: "TD Garden", time: "7:30 PM", period: 4, awayQuarters: [22, 27, 26, 28], homeQuarters: [28, 29, 25, 30] },
  { id: "phx-gsw-1229", date: demoDates[0], away: teams.phx, home: teams.gsw, status: "final", venue: "Chase Center", time: "10:00 PM", period: 4, awayQuarters: [28, 25, 29, 24], homeQuarters: [24, 30, 27, 31] },
  { id: "det-nyk-1231", date: demoDates[2], away: teams.det, home: teams.nyk, status: "upcoming", venue: "Madison Square Garden", time: "7:00 PM" },
  { id: "lal-den-1231", date: demoDates[2], away: teams.lal, home: teams.den, status: "upcoming", venue: "Ball Arena", time: "8:00 PM" },
  { id: "okc-dal-1231", date: demoDates[2], away: teams.okc, home: teams.dal, status: "upcoming", venue: "American Airlines Center", time: "8:30 PM" },
];

export function teamScore(quarters?: number[]) {
  return quarters?.reduce((total, points) => total + points, 0);
}

export function formatDate(date: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`));
}
