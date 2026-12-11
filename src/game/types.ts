export type PlaneStatus = 'idle' | 'boarding' | 'flying' | 'repair';
export type Incident = 'minor' | 'emergency' | 'crash';
export type Role = 'pilot' | 'attendant';
export type StaffStatus = 'ready' | 'injured' | 'training';

export interface Leg {
  from: string;
  to: string;
  depart: number;
  arrive: number;
  distance: number;
  pax: number;
  revenue: number;
  cost: number;
  joy: number;
  incident: Incident | null;
  /** 0..1 progress at which the incident strikes */
  incidentAt: number;
  incidentDone: boolean;
  /** tonnes of freight aboard (freighters only) */
  cargo?: number;
}

export interface Plane {
  id: string;
  modelId: string;
  tail: string;
  nickname: string;
  condition: number;
  age: number;
  flights: number;
  wifi: string;
  seats: string;
  routeId: string | null;
  location: string;
  status: PlaneStatus;
  statusUntil: number;
  leg: Leg | null;
  profit: number;
  used: boolean;
  hold: string;
}

export interface Staff {
  id: string;
  name: string;
  role: Role;
  level: number;
  xp: number;
  planeId: string | null;
  status: StaffStatus;
  until: number;
  trait: string;
  color: string;
  flights: number;
}

export interface Route {
  id: string;
  from: string;
  to: string;
  priceMult: number;
  flights: number;
  profit: number;
}

export interface Listing {
  id: string;
  modelId: string;
  condition: number;
  age: number;
  price: number;
  /** set for fire-sale planes from a bankrupt rival */
  seller?: string;
}

export interface DayLedger {
  day: number;
  revenue: number;
  expenses: number;
  pax: number;
}

export type LogKind = 'info' | 'good' | 'bad' | 'money' | 'research';
export interface LogEntry {
  t: number;
  msg: string;
  kind: LogKind;
}

export type LiveryPattern = 'classic' | 'cheatline' | 'bellyband' | 'full' | 'split';
export type TailArt = 'none' | 'code' | 'star' | 'bird' | 'sun' | 'wave' | 'bolt' | 'leaf' | 'crown';

export interface Livery {
  pattern: LiveryPattern;
  /** stripes, tail and engine colour */
  secondary: string;
  tailArt: TailArt;
}

export interface Airline {
  name: string;
  code: string;
  color: string;
  hub: string;
  slogan: string;
  livery?: Livery;
}

// ── Rival airlines ───────────────────────────────────────────────────────
export interface RivalRoute {
  from: string;
  to: string;
  /** ticket price multiplier, like the player's route priceMult */
  fare: number;
  planes: number;
  /** day the route opened */
  since: number;
}

export interface Rival {
  id: string;
  name: string;
  code: string;
  color: string;
  hub: string;
  /** personality: how keen they are to fight the player on price and routes */
  style: 'budget' | 'premium' | 'aggressive' | 'steady';
  cash: number;
  reputation: number;
  routes: RivalRoute[];
  bankrupt: boolean;
  /** daily company value history, for the ranking */
  value: number;
  lastProfit: number;
}

// ── World events ─────────────────────────────────────────────────────────
export type EventKind =
  | 'oil-shock' | 'oil-glut' | 'ash-cloud' | 'storm' | 'festival' | 'strike'
  | 'recession' | 'boom' | 'tourism' | 'trade-fair';

export interface WorldEvent {
  id: string;
  kind: EventKind;
  title: string;
  desc: string;
  start: number;
  end: number;
  /** affected airports (closed for ash/storm/strike, boosted for festivals) */
  airports: string[];
  /** global or local demand multiplier */
  demand: number;
  /** fuel price multiplier while active */
  fuel: number;
  closed: boolean;
}

// ── Contracts ────────────────────────────────────────────────────────────
export type ContractKind = 'charter' | 'cargo' | 'service';

export interface Contract {
  id: string;
  kind: ContractKind;
  client: string;
  from: string;
  to: string;
  /** passengers, tonnes or flights depending on kind */
  target: number;
  progress: number;
  reward: number;
  /** reputation gained on success (lost on failure) */
  rep: number;
  /** days allowed once accepted */
  days: number;
  /** offers vanish from the board at this time */
  offerUntil: number;
  /** set once accepted */
  deadline?: number;
  status: 'offer' | 'active' | 'done' | 'failed';
}

// ── Stock market ─────────────────────────────────────────────────────────
export interface Shares {
  public: boolean;
  /** day of the IPO */
  ipoDay: number;
  /** share price history, one entry per day */
  history: number[];
  /** shareholder confidence 0..100 (only after IPO) */
  confidence: number;
  /** quarterly target: share price to beat by targetDay */
  target: number;
  targetDay: number;
  beaten: number;
  missed: number;
}

export interface GameState {
  version: number;
  airline: Airline;
  money: number;
  /** in game minutes since day 0 00:00 */
  time: number;
  reputation: number;
  satisfaction: number;
  owned: string[];
  planes: Plane[];
  staff: Staff[];
  routes: Route[];
  candidates: Staff[];
  market: Listing[];
  lastMarketDay: number;
  lastCandidatesDay: number;
  research: string[];
  rp: number;
  service: { food: string; drinks: string };
  fuelPrice: number;
  autoRepairAt: number;
  ledger: DayLedger[];
  today: DayLedger;
  log: LogEntry[];
  stats: { pax: number; flights: number; crashes: number; revenue: number; incidents: number; cargo?: number; contracts?: number };
  nextId: number;
  // added in the "living world" update; filled in by ensureWorld() for old saves
  rivals: Rival[];
  events: WorldEvent[];
  contracts: Contract[];
  lastContractsDay: number;
  /** facilities built at owned airports, by airport code */
  facilities: Record<string, string[]>;
  shares: Shares;
  milestones: string[];
}

export type Theme = 'light' | 'dark' | 'system';
export type Accent = 'blue' | 'teal' | 'green' | 'yellow' | 'orange' | 'red' | 'pink' | 'purple';

export interface Settings {
  theme: Theme;
  accent: Accent;
  autoRotate: boolean;
  showLabels: boolean;
  showAllAirports: boolean;
  showArcs: boolean;
  sound: boolean;
  volume: number;
  units: 'km' | 'mi';
  quality: 'low' | 'high';
  confirmBig: boolean;
  ticker: boolean;
  pauseOnCrash: boolean;
}
