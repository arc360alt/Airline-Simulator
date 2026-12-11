/**
 * The living world around the player's airline: rival airlines, world events,
 * contracts, the stock market and milestones. Everything here runs once per game
 * day (worldDay) or when one of the player's planes lands (onLanding).
 */
import { AIRPORTS, AIRPORT_BY_CODE, SIZE_DEMAND, TRAITS, traitOf, type Airport } from '../data/airports';
import { MODEL_BY_ID, PLANE_MODELS, isFreighter } from '../data/planes';
import { FACILITY_BY_ID, facilityBaseCost } from '../data/facilities';
import { pick } from '../data/names';
import type { Contract, ContractKind, EventKind, Leg, Plane, Rival, RivalRoute, WorldEvent } from './types';
import { bus } from './bus';
import { S, day, log, uid, MIN_PER_DAY } from './state';
import { airportPrice, baseFare, cargoRate, distanceKm, resaleValue } from './economy';
import { money } from '../ui/format';

const rnd = Math.random;
const between = (a: number, b: number) => a + rnd() * (b - a);
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const samePair = (a: string, b: string, c: string, d: string) => (a === c && b === d) || (a === d && b === c);

// ─── Migration ──────────────────────────────────────────────────────────────

/** Fill in everything the "living world" update added, for new and old saves alike. */
export function ensureWorld(): void {
  const s = S();
  s.rivals ??= [];
  s.events ??= [];
  s.contracts ??= [];
  s.lastContractsDay ??= -1;
  s.facilities ??= {};
  s.shares ??= { public: false, ipoDay: -1, history: [], confidence: 60, target: 0, targetDay: 0, beaten: 0, missed: 0 };
  s.milestones ??= [];
  s.stats.cargo ??= 0;
  s.stats.contracts ??= 0;
  s.airline.livery ??= { pattern: 'classic', secondary: '#141517', tailArt: 'code' };
  if (!s.rivals.length) spawnRivals(3);
  if (day() - s.lastContractsDay >= 2 || !s.contracts.some((c) => c.status === 'offer')) refreshContracts();
  if (!s.shares.history.length) s.shares.history.push(sharePrice());
}

// ─── Rival airlines ─────────────────────────────────────────────────────────

const RIVAL_POOL: { name: string; code: string; color: string; style: Rival['style'] }[] = [
  { name: 'Skyward Express', code: 'SX', color: '#ff7b00', style: 'budget' },
  { name: 'Royal Meridian', code: 'RM', color: '#6a4c93', style: 'premium' },
  { name: 'Bolt Air', code: 'BT', color: '#e5383b', style: 'aggressive' },
  { name: 'Coastal Connect', code: 'CC', color: '#1982c4', style: 'steady' },
  { name: 'Atlas Global', code: 'AG', color: '#2b9348', style: 'premium' },
  { name: 'Zip Airways', code: 'ZP', color: '#ffca3a', style: 'budget' },
  { name: 'Northstar', code: 'NS', color: '#8ecae6', style: 'steady' },
  { name: 'Vortex Air', code: 'VX', color: '#f72585', style: 'aggressive' },
];

export const STYLE_INFO: Record<Rival['style'], { label: string; fare: number; desc: string }> = {
  budget: { label: 'Budget', fare: 0.78, desc: 'Cheap fares, thin margins, grows fast.' },
  premium: { label: 'Premium', fare: 1.3, desc: 'High fares, strong reputation, picky about routes.' },
  aggressive: { label: 'Aggressive', fare: 0.95, desc: 'Copies your best routes and starts price wars.' },
  steady: { label: 'Steady', fare: 1.05, desc: 'Sensible fares, slow and careful growth.' },
};

const PLANE_COST = 1_200_000;
const ROUTE_COST = 700_000;

function rivalHubCandidates(): Airport[] {
  const s = S();
  const taken = new Set([s.airline.hub, ...s.rivals.map((r) => r.hub)]);
  return AIRPORTS.filter((a) => a.size >= 3 && !taken.has(a.code));
}

function spawnRival(near: boolean): Rival | null {
  const s = S();
  const used = new Set([s.airline.code, ...s.rivals.map((r) => r.code)]);
  const pool = RIVAL_POOL.filter((r) => !used.has(r.code));
  if (!pool.length) return null;
  const tpl = pick(pool);
  const hubs = rivalHubCandidates().filter((a) => {
    const d = distanceKm(s.airline.hub, a.code);
    return near ? d < 2500 : d > 800 && d < 7000;
  });
  const hub = hubs.length ? pick(hubs) : pick(rivalHubCandidates());
  const rival: Rival = {
    id: uid('V'),
    name: tpl.name,
    code: tpl.code,
    color: tpl.color,
    hub: hub.code,
    style: tpl.style,
    cash: between(2_000_000, 4_000_000),
    reputation: tpl.style === 'premium' ? between(58, 70) : between(40, 58),
    routes: [],
    bankrupt: false,
    value: 0,
    lastProfit: 0,
  };
  for (let i = 0; i < 2; i++) openRivalRoute(rival, false);
  rival.value = rivalValue(rival);
  return rival;
}

function spawnRivals(n: number): void {
  const s = S();
  for (let i = 0; i < n; i++) {
    const r = spawnRival(i === 0);
    if (r) s.rivals.push(r);
  }
}

export function activeRivals(): Rival[] {
  return S().rivals.filter((r) => !r.bankrupt);
}

function rivalPlanes(r: Rival): number {
  return r.routes.reduce((a, x) => a + x.planes, 0);
}

export function rivalValue(r: Rival): number {
  return Math.round(r.cash + rivalPlanes(r) * PLANE_COST * 0.8 + r.routes.length * ROUTE_COST * 0.5);
}

/** Pick a new destination for a rival; aggressive rivals love to copy the player's best route. */
function openRivalRoute(r: Rival, announce = true): boolean {
  const s = S();
  let from = r.hub;
  let to: string | null = null;
  const playerBest = [...s.routes].sort((a, b) => b.profit / Math.max(1, b.flights) - a.profit / Math.max(1, a.flights))[0];
  const copyChance = r.style === 'aggressive' ? 0.6 : r.style === 'budget' ? 0.3 : 0.12;
  if (playerBest && rnd() < copyChance && !r.routes.some((x) => samePair(x.from, x.to, playerBest.from, playerBest.to))) {
    from = playerBest.from;
    to = playerBest.to;
  } else {
    const options = AIRPORTS.filter((a) => {
      if (a.code === r.hub || a.size < (r.style === 'premium' ? 3 : 2)) return false;
      if (r.routes.some((x) => samePair(x.from, x.to, r.hub, a.code))) return false;
      const d = distanceKm(r.hub, a.code);
      return d > 300 && d < (r.style === 'premium' ? 11000 : 5000);
    });
    if (!options.length) return false;
    to = pick(options).code;
  }
  r.routes.push({ from, to, fare: STYLE_INFO[r.style].fare, planes: 1, since: day() });
  if (announce) {
    const contested = s.routes.some((x) => samePair(x.from, x.to, from, to!));
    log(
      `${r.name} launched ${from} ⇄ ${to}${contested ? ', going head to head with your route!' : '.'}`,
      contested ? 'bad' : 'info',
      contested,
    );
  }
  return true;
}

/** Player planes and fare on a city pair, if the player flies it. */
function playerOnPair(from: string, to: string): { planes: number; fare: number } | null {
  const s = S();
  const route = s.routes.find((x) => samePair(x.from, x.to, from, to));
  if (!route) return null;
  return { planes: s.planes.filter((p) => p.routeId === route.id).length, fare: route.priceMult };
}

function rivalRouteProfit(r: Rival, rr: RivalRoute): number {
  const a = AIRPORT_BY_CODE[rr.from];
  const b = AIRPORT_BY_CODE[rr.to];
  const demand = ((SIZE_DEMAND[a.size] * traitOf(a.code).demand + SIZE_DEMAND[b.size] * traitOf(b.code).demand) / 2) *
    ((eventDemand(a.code) + eventDemand(b.code)) / 2);
  let load = clamp((0.55 + r.reputation / 160) * demand * (1.35 - rr.fare * 0.45), 0.1, 1);
  const you = playerOnPair(rr.from, rr.to);
  if (you && you.planes) {
    const yourPull = you.planes * (S().reputation / 50) / you.fare;
    const theirPull = rr.planes * (r.reputation / 50) / rr.fare;
    load *= 0.45 + 0.55 * (theirPull / (yourPull + theirPull));
  }
  const closed = airportClosed(rr.from) || airportClosed(rr.to);
  const revenue = closed ? 0 : rr.planes * 19_000 * load * rr.fare;
  const cost = rr.planes * 8_200 * (fuelPriceNow() / 0.85) * (closed ? 0.4 : 1);
  return revenue - cost;
}

function rivalDay(r: Rival): void {
  const s = S();
  let profit = -2_500; // head office
  for (const rr of r.routes) {
    // fares drift toward the rival's style, and fight back on contested routes
    let target = STYLE_INFO[r.style].fare;
    const you = playerOnPair(rr.from, rr.to);
    if (you && (r.style === 'aggressive' || r.style === 'budget')) {
      target = Math.min(target, you.fare - 0.1);
      if (rr.fare - target > 0.15 && rnd() < 0.5) {
        log(`Price war! ${r.name} slashed fares on ${rr.from} ⇄ ${rr.to} to ${Math.max(0.55, target).toFixed(2)}×.`, 'bad', true);
      }
    }
    rr.fare += (clamp(target, 0.55, 1.8) - rr.fare) * 0.35;
    profit += rivalRouteProfit(r, rr);
  }
  r.cash += profit;
  r.lastProfit = profit;
  r.reputation = clamp(r.reputation + (STYLE_INFO[r.style].fare - 1) * 0.6 + (rnd() - 0.5) * 1.2, 15, 95);
  if (rnd() < 0.015) {
    r.reputation = clamp(r.reputation - 10, 15, 95);
    log(`${r.name} suffered a serious incident. Their reputation took a hit.`, 'info');
  }

  // grow when rich, shrink when poor
  const planes = rivalPlanes(r);
  if (r.cash > 2_200_000 && rnd() < 0.35) {
    const best = [...r.routes].sort((a, b) => rivalRouteProfit(r, b) / b.planes - rivalRouteProfit(r, a) / a.planes)[0];
    if (best && rnd() < 0.5 && best.planes < 4 && rivalRouteProfit(r, best) > 0) {
      best.planes++;
      r.cash -= PLANE_COST;
    } else if (r.routes.length < 14 && openRivalRoute(r)) {
      r.cash -= ROUTE_COST + PLANE_COST;
    }
  } else if (r.cash < 0 && planes > 1 && rnd() < 0.5) {
    const worst = [...r.routes].sort((a, b) => rivalRouteProfit(r, a) - rivalRouteProfit(r, b))[0];
    worst.planes--;
    r.cash += PLANE_COST * 0.5;
    if (worst.planes <= 0) {
      r.routes = r.routes.filter((x) => x !== worst);
      log(`${r.name} pulled out of ${worst.from} ⇄ ${worst.to}.`, playerOnPair(worst.from, worst.to) ? 'good' : 'info');
    }
  }
  if (r.cash < -1_500_000 || !r.routes.length) bankrupt(r);
  r.value = rivalValue(r);
  void s;
}

function bankrupt(r: Rival): void {
  const s = S();
  r.bankrupt = true;
  r.routes = [];
  r.value = 0;
  // their aircraft go up for sale cheap
  const pool = PLANE_MODELS.filter((m) => !m.requires && !isFreighter(m) && m.capacity >= 19);
  for (let i = 0; i < 3; i++) {
    const m = pick(pool);
    const condition = Math.round(between(55, 85));
    s.market.push({
      id: uid('L'), modelId: m.id, condition, age: Math.round(between(4, 14)),
      price: Math.round((m.price * 0.35) / 1000) * 1000, seller: r.name,
    });
  }
  log(`${r.name} has gone bankrupt! Their planes are on sale at the Used Lot for a fraction of the price.`, 'good', true);
}

// ─── World events ───────────────────────────────────────────────────────────

const VOLCANOES = ['KEF', 'UIO', 'CTS', 'ANC', 'CGK', 'DPS', 'AKL', 'FCO'];
const STORM_CENTRES: { code: string; name: string }[] = [
  { code: 'MIA', name: 'Hurricane' }, { code: 'SJU', name: 'Hurricane' }, { code: 'HKG', name: 'Typhoon' },
  { code: 'MNL', name: 'Typhoon' }, { code: 'TPE', name: 'Typhoon' }, { code: 'DRW', name: 'Cyclone' },
  { code: 'BOM', name: 'Monsoon storms' }, { code: 'HND', name: 'Typhoon' },
];
const FESTIVALS = ['World Expo', 'Grand Prix', 'Music Festival', 'Global Summit', 'Film Festival', 'Football Final', 'Carnival', 'Tech Week'];
const STORM_NAMES = ['Alba', 'Bruno', 'Cora', 'Dmitri', 'Esme', 'Felix', 'Gaia', 'Hiro', 'Ines', 'Jules'];

function airportsNear(code: string, km: number): string[] {
  return AIRPORTS.filter((a) => distanceKm(code, a.code) <= km).map((a) => a.code);
}

function makeEvent(kind: EventKind): WorldEvent | null {
  const s = S();
  const base = { id: uid('E'), kind, start: s.time, airports: [] as string[], demand: 1, fuel: 1, closed: false };
  const days = (a: number, b: number) => s.time + Math.round(between(a, b)) * MIN_PER_DAY;
  const city = (c: string) => AIRPORT_BY_CODE[c].city;
  switch (kind) {
    case 'oil-shock':
      return { ...base, end: days(4, 7), fuel: 1.35, title: 'Oil supply shock', desc: 'Fuel costs 35% more until supply recovers.' };
    case 'oil-glut':
      return { ...base, end: days(4, 7), fuel: 0.75, title: 'Oil glut', desc: 'Oversupply: fuel is 25% cheaper. Good time to fly long-haul.' };
    case 'recession':
      return { ...base, end: days(6, 10), demand: 0.85, title: 'Global recession', desc: 'Travellers tighten their belts: 15% fewer passengers everywhere.' };
    case 'boom':
      return { ...base, end: days(6, 10), demand: 1.12, title: 'Economic boom', desc: 'Everyone is travelling: +12% passengers everywhere.' };
    case 'ash-cloud': {
      const v = pick(VOLCANOES);
      return {
        ...base, end: days(2, 3), closed: true, airports: airportsNear(v, 1300),
        title: `Volcanic ash near ${city(v)}`, desc: `An eruption has closed airspace within 1,300 km of ${city(v)}. Flights there are grounded.`,
      };
    }
    case 'storm': {
      const c = pick(STORM_CENTRES);
      return {
        ...base, end: days(1, 2), closed: true, airports: airportsNear(c.code, 900),
        title: `${c.name} ${pick(STORM_NAMES)}`, desc: `A major storm has shut airports around ${city(c.code)}.`,
      };
    }
    case 'strike': {
      const owned = s.owned.filter((c) => c !== s.airline.hub);
      const c = owned.length && rnd() < 0.7 ? pick(owned) : pick(AIRPORTS.filter((a) => a.size >= 3)).code;
      return { ...base, end: days(1, 2), closed: true, airports: [c], title: `Ground staff strike in ${city(c)}`, desc: `${c} is closed while unions and management negotiate.` };
    }
    case 'festival': {
      const choices = s.owned.length > 1 && rnd() < 0.6 ? s.owned : AIRPORTS.filter((a) => a.size >= 2).map((a) => a.code);
      const c = pick(choices);
      return { ...base, end: days(4, 6), demand: 1.5, airports: [c], title: `${city(c)} hosts the ${pick(FESTIVALS)}`, desc: `+50% passengers flying to and from ${c}.` };
    }
    case 'tourism':
      return {
        ...base, end: days(5, 7), demand: 1.3,
        airports: AIRPORTS.filter((a) => a.trait === 'resort' || a.trait === 'island').map((a) => a.code),
        title: 'Holiday season', desc: `+30% passengers at every ${TRAITS.resort.name.toLowerCase()} and ${TRAITS.island.name.toLowerCase()} airport.`,
      };
    case 'trade-fair':
      return {
        ...base, end: days(4, 6), demand: 1.25,
        airports: AIRPORTS.filter((a) => a.trait === 'business').map((a) => a.code),
        title: 'Trade fair season', desc: '+25% passengers at every business airport.',
      };
  }
}

const EVENT_WEIGHTS: [EventKind, number][] = [
  ['oil-shock', 1], ['oil-glut', 1], ['recession', 0.7], ['boom', 0.8], ['ash-cloud', 0.6],
  ['storm', 1], ['strike', 1], ['festival', 1.6], ['tourism', 0.8], ['trade-fair', 0.8],
];

function eventsDay(): void {
  const s = S();
  for (const e of s.events.filter((x) => x.end <= s.time)) log(`Over: ${e.title}.`, 'info');
  s.events = s.events.filter((x) => x.end > s.time);
  if (s.events.length >= 3 || rnd() > 0.32) return;
  const options = EVENT_WEIGHTS.filter(([k]) => !s.events.some((e) => e.kind === k));
  // never stack opposite events
  const blocked = new Set<EventKind>();
  if (s.events.some((e) => e.kind === 'oil-shock')) blocked.add('oil-glut');
  if (s.events.some((e) => e.kind === 'oil-glut')) blocked.add('oil-shock');
  if (s.events.some((e) => e.kind === 'boom')) blocked.add('recession');
  if (s.events.some((e) => e.kind === 'recession')) blocked.add('boom');
  const pool = options.filter(([k]) => !blocked.has(k));
  let roll = rnd() * pool.reduce((a, [, w]) => a + w, 0);
  for (const [kind, w] of pool) {
    roll -= w;
    if (roll > 0) continue;
    const e = makeEvent(kind);
    if (!e) return;
    s.events.push(e);
    const hitsYou = e.airports.length === 0 || e.airports.some((c) => s.owned.includes(c));
    const good = e.demand > 1 || e.fuel < 1;
    log(`${e.title}: ${e.desc}`, good ? 'good' : 'bad', hitsYou);
    return;
  }
}

export function eventDemand(code: string): number {
  let m = 1;
  for (const e of S().events) {
    if (e.demand === 1) continue;
    if (!e.airports.length || e.airports.includes(code)) m *= e.demand;
  }
  return m;
}

export function closureAt(code: string): WorldEvent | null {
  return S().events.find((e) => e.closed && e.airports.includes(code)) ?? null;
}

export function airportClosed(code: string): boolean {
  return !!closureAt(code);
}

/** Fuel price after any active events. */
export function fuelPriceNow(): number {
  return S().fuelPrice * S().events.reduce((m, e) => m * e.fuel, 1);
}

// ─── Contracts ──────────────────────────────────────────────────────────────

const CLIENTS: Record<ContractKind, string[]> = {
  charter: ['Globetrek Tours', 'Summit Sports League', 'Orchid Weddings', 'Unity University', 'Pilgrim Travel', 'Nova Tech Conference', 'Silver Years Cruises', 'Big Band Tour Co.'],
  cargo: ['Parcelwing Logistics', 'FreshFarm Produce', 'Medi-Supply Intl', 'Electra Components', 'Bloom Flower Exports', 'Velocity Motors'],
  service: ['Ministry of Transport', 'Island Council', 'Regional Development Fund', 'Arctic Outreach Trust'],
};
export const CONTRACT_KIND: Record<ContractKind, { label: string; unit: string }> = {
  charter: { label: 'Passenger charter', unit: 'passengers' },
  cargo: { label: 'Freight contract', unit: 'tonnes' },
  service: { label: 'Essential air service', unit: 'flights' },
};

function makeContract(kind: ContractKind): Contract | null {
  const s = S();
  const offerUntil = s.time + 3 * MIN_PER_DAY;
  const owned = s.owned;
  const origin = rnd() < 0.5 ? s.airline.hub : pick(owned);
  if (kind === 'service') {
    const remote = AIRPORTS.filter((a) => (a.size === 1 || a.trait === 'frontier' || a.trait === 'island') && a.code !== origin);
    const near = remote
      .map((a) => ({ a, from: [...owned].sort((x, y) => distanceKm(x, a.code) - distanceKm(y, a.code))[0] }))
      .filter(({ a, from }) => distanceKm(from, a.code) < 3000);
    if (!near.length) return null;
    const { a, from } = pick(near);
    const flights = Math.round(between(4, 10));
    const d = distanceKm(from, a.code);
    return {
      id: uid('K'), kind, client: pick(CLIENTS.service), from, to: a.code, target: flights, progress: 0,
      reward: Math.round((60_000 + flights * 12_000 * (0.5 + d / 1500)) / 1000) * 1000,
      rep: 4, days: Math.round(between(6, 10)), offerUntil, status: 'offer',
    };
  }
  const dests = AIRPORTS.filter((a) => a.code !== origin && a.size >= 2 && distanceKm(origin, a.code) > 250 && distanceKm(origin, a.code) < 6000);
  const ownedDests = dests.filter((a) => owned.includes(a.code));
  const to = (ownedDests.length && rnd() < 0.5 ? pick(ownedDests) : pick(dests)).code;
  const d = distanceKm(origin, to);
  if (kind === 'charter') {
    const seats = s.planes.reduce((a, p) => a + MODEL_BY_ID[p.modelId].capacity, 0);
    const pax = Math.round(clamp(between(5, 10) * Math.max(60, seats), 300, 6000) / 10) * 10;
    return {
      id: uid('K'), kind, client: pick(CLIENTS.charter), from: origin, to, target: pax, progress: 0,
      reward: Math.round((pax * baseFare(d) * 0.22 + 15_000) / 1000) * 1000,
      rep: 3, days: Math.round(between(4, 8)), offerUntil, status: 'offer',
    };
  }
  const freight = s.planes.reduce((a, p) => a + (MODEL_BY_ID[p.modelId].cargo ?? 0), 0);
  const tonnes = Math.round(clamp(between(5, 10) * Math.max(16, freight), 60, 2500));
  return {
    id: uid('K'), kind, client: pick(CLIENTS.cargo), from: origin, to, target: tonnes, progress: 0,
    reward: Math.round((tonnes * cargoRate(d) * 0.3 + 25_000) / 1000) * 1000,
    rep: 2, days: Math.round(between(5, 9)), offerUntil, status: 'offer',
  };
}

export function refreshContracts(): void {
  const s = S();
  s.lastContractsDay = day();
  s.contracts = s.contracts.filter((c) => c.status !== 'offer');
  const kinds: ContractKind[] = ['charter', 'charter', 'cargo', 'service'];
  if (rnd() < 0.5) kinds.push(pick(['charter', 'cargo'] as ContractKind[]));
  for (const k of kinds) {
    const c = makeContract(k);
    if (c) s.contracts.push(c);
  }
}

export const MAX_ACTIVE_CONTRACTS = 3;

function contractsDay(): void {
  const s = S();
  for (const c of s.contracts) {
    if (c.status === 'active' && c.deadline! <= s.time) {
      c.status = 'failed';
      const fine = Math.round(c.reward * 0.1);
      s.money -= fine;
      s.today.expenses += fine;
      s.reputation = clamp(s.reputation - c.rep, 0, 100);
      log(`Contract failed: ${c.client} (${c.from} ⇄ ${c.to}). Penalty ${money(fine)} and -${c.rep} reputation.`, 'bad', true);
    }
  }
  s.contracts = s.contracts.filter((c) => !(c.status === 'offer' && c.offerUntil <= s.time));
  // keep a short history
  const past = s.contracts.filter((c) => c.status === 'done' || c.status === 'failed');
  if (past.length > 10) s.contracts = s.contracts.filter((c) => !past.slice(0, past.length - 10).includes(c));
  if (day() - s.lastContractsDay >= 2) refreshContracts();
}

function contractProgress(leg: Leg, freighter: boolean): void {
  const s = S();
  for (const c of s.contracts) {
    if (c.status !== 'active' || !samePair(c.from, c.to, leg.from, leg.to)) continue;
    if (c.kind === 'charter' && !freighter) c.progress += leg.pax;
    else if (c.kind === 'cargo' && freighter) c.progress += leg.cargo ?? 0;
    else if (c.kind === 'service') c.progress += 1;
    else continue;
    if (c.progress >= c.target) {
      c.status = 'done';
      c.progress = c.target;
      s.money += c.reward;
      s.today.revenue += c.reward;
      s.stats.revenue += c.reward;
      s.reputation = clamp(s.reputation + c.rep, 0, 100);
      s.stats.contracts = (s.stats.contracts ?? 0) + 1;
      log(`Contract complete for ${c.client}! Paid ${money(c.reward)}, +${c.rep} reputation.`, 'money', true);
    }
  }
}

// ─── Facilities ─────────────────────────────────────────────────────────────

export function facilityCost(id: string, code: string): number {
  const f = FACILITY_BY_ID[id];
  const discount = code === S().airline.hub ? 0.8 : 1;
  return Math.round(facilityBaseCost(f, code) * discount);
}

export function facilityUpkeepTotal(): number {
  const s = S();
  let sum = 0;
  for (const [code, list] of Object.entries(s.facilities)) {
    for (const id of list) sum += facilityCost(id, code) * 0.004;
  }
  return Math.round(sum);
}

// ─── Stock market ───────────────────────────────────────────────────────────

export const SHARES = 1_000_000;
export const IPO_VALUE = 8_000_000;
export const IPO_REP = 45;
export const IPO_FLOAT = 0.25;
const QUARTER = 30;

export function companyValue(): number {
  const s = S();
  const fleet = s.planes.reduce((a, p) => a + resaleValue(p), 0);
  const rights = s.owned.reduce((a, c) => a + airportPrice(c) * 0.5, 0);
  let built = 0;
  for (const [code, list] of Object.entries(s.facilities)) for (const id of list) built += facilityCost(id, code) * 0.4;
  // goodwill: about three weeks of typical operating profit. The median day is used
  // so a single big contract payout doesn't spike the share price.
  const days = s.ledger.slice(-14).map((d) => d.revenue - d.expenses).sort((a, b) => a - b);
  const median = days.length ? days[Math.floor(days.length / 2)] : 0;
  const goodwill = clamp(median, 0, 2_000_000) * 20 + s.reputation * 15_000;
  return Math.round(s.money + fleet + rights + built + goodwill);
}

export function sharePrice(): number {
  return Math.max(0.01, companyValue() / SHARES);
}

export function canIpo(): { ok: boolean; why: string } {
  const s = S();
  if (s.shares.public) return { ok: false, why: 'Already listed' };
  if (companyValue() < IPO_VALUE) return { ok: false, why: `Company value must reach ${money(IPO_VALUE)}` };
  if (s.reputation < IPO_REP) return { ok: false, why: `Reputation must be at least ${IPO_REP}` };
  return { ok: true, why: '' };
}

export function goPublic(): { ok: true } | { ok: false; why: string } {
  const s = S();
  const check = canIpo();
  if (!check.ok) return { ok: false, why: check.why };
  const raised = Math.round(companyValue() * IPO_FLOAT);
  s.money += raised;
  s.shares.public = true;
  s.shares.ipoDay = day();
  s.shares.confidence = 65;
  s.shares.target = Math.round(sharePrice() * 1.08 * 100) / 100;
  s.shares.targetDay = day() + QUARTER;
  log(`${s.airline.name} is now listed on the stock exchange! The IPO raised ${money(raised)}. Shareholders expect the share price to grow every quarter.`, 'money', true);
  checkMilestones();
  bus.emit('change');
  return { ok: true };
}

function sharesDay(): void {
  const s = S();
  const sh = s.shares;
  sh.history.push(Math.round(sharePrice() * 100) / 100);
  if (sh.history.length > 120) sh.history.shift();
  if (!sh.public || day() < sh.targetDay) return;
  const price = sharePrice();
  if (price >= sh.target) {
    sh.beaten++;
    sh.confidence = clamp(sh.confidence + 15, 0, 100);
    const bonus = Math.round(companyValue() * 0.01);
    s.money += bonus;
    s.rp += 15;
    log(`Quarterly results beat expectations (share price $${price.toFixed(2)} vs target $${sh.target.toFixed(2)})! The board awards ${money(bonus)} and +15 RP.`, 'good', true);
  } else {
    sh.missed++;
    sh.confidence = clamp(sh.confidence - 25, 0, 100);
    const dividend = Math.round(companyValue() * 0.02);
    s.money -= dividend;
    s.today.expenses += dividend;
    log(`Quarterly results missed the target ($${price.toFixed(2)} vs $${sh.target.toFixed(2)}). Shareholders demand a ${money(dividend)} dividend.`, 'bad', true);
    if (sh.confidence <= 0) {
      const special = Math.round(companyValue() * 0.05);
      s.money -= special;
      s.today.expenses += special;
      s.reputation = clamp(s.reputation - 5, 0, 100);
      sh.confidence = 30;
      log(`Activist investors seized a board seat and forced a ${money(special)} special dividend. Win back their trust!`, 'bad', true);
    }
  }
  sh.target = Math.round(Math.max(price, sh.target) * 1.08 * 100) / 100;
  sh.targetDay = day() + QUARTER;
}

/** Player plus active rivals, best first. */
export function ranking(): { name: string; code: string; color: string; value: number; you: boolean; rival?: Rival }[] {
  const s = S();
  return [
    { name: s.airline.name, code: s.airline.code, color: s.airline.color, value: companyValue(), you: true },
    ...activeRivals().map((r) => ({ name: r.name, code: r.code, color: r.color, value: r.value, you: false, rival: r })),
  ].sort((a, b) => b.value - a.value);
}

// ─── Milestones ─────────────────────────────────────────────────────────────

export interface Milestone {
  id: string;
  name: string;
  desc: string;
  reward: number;
  rp: number;
  done: () => boolean;
}

export const MILESTONES: Milestone[] = [
  { id: 'first-flight', name: 'Wheels Up', desc: 'Complete your first flight.', reward: 25_000, rp: 5, done: () => S().stats.flights >= 1 },
  { id: 'pax-1k', name: 'Frequent Flyers', desc: 'Carry 1,000 passengers.', reward: 50_000, rp: 10, done: () => S().stats.pax >= 1_000 },
  { id: 'pax-10k', name: 'Ten Thousand Smiles', desc: 'Carry 10,000 passengers.', reward: 200_000, rp: 20, done: () => S().stats.pax >= 10_000 },
  { id: 'pax-100k', name: 'Major Carrier', desc: 'Carry 100,000 passengers.', reward: 800_000, rp: 40, done: () => S().stats.pax >= 100_000 },
  { id: 'pax-1m', name: 'Household Name', desc: 'Carry 1,000,000 passengers.', reward: 4_000_000, rp: 80, done: () => S().stats.pax >= 1_000_000 },
  { id: 'fleet-5', name: 'Small Fleet', desc: 'Own 5 aircraft.', reward: 60_000, rp: 8, done: () => S().planes.length >= 5 },
  { id: 'fleet-15', name: 'Squadron', desc: 'Own 15 aircraft.', reward: 300_000, rp: 20, done: () => S().planes.length >= 15 },
  { id: 'fleet-40', name: 'Armada', desc: 'Own 40 aircraft.', reward: 1_500_000, rp: 50, done: () => S().planes.length >= 40 },
  { id: 'routes-5', name: 'Network Builder', desc: 'Run 5 routes.', reward: 80_000, rp: 10, done: () => S().routes.length >= 5 },
  { id: 'routes-15', name: 'Web of Wings', desc: 'Run 15 routes.', reward: 400_000, rp: 25, done: () => S().routes.length >= 15 },
  { id: 'airports-10', name: 'Globetrotter', desc: 'Own landing rights at 10 airports.', reward: 150_000, rp: 15, done: () => S().owned.length >= 10 },
  { id: 'airports-25', name: 'Everywhere at Once', desc: 'Own landing rights at 25 airports.', reward: 600_000, rp: 30, done: () => S().owned.length >= 25 },
  { id: 'ultra-route', name: 'Halfway Round the World', desc: 'Open a route longer than 9,000 km.', reward: 250_000, rp: 20, done: () => S().routes.some((r) => distanceKm(r.from, r.to) >= 9000) },
  { id: 'cargo-1k', name: 'Heavy Hauler', desc: 'Move 1,000 tonnes of freight.', reward: 300_000, rp: 20, done: () => (S().stats.cargo ?? 0) >= 1000 },
  { id: 'contracts-5', name: 'Reliable Partner', desc: 'Complete 5 contracts.', reward: 200_000, rp: 15, done: () => (S().stats.contracts ?? 0) >= 5 },
  { id: 'contracts-20', name: 'Preferred Supplier', desc: 'Complete 20 contracts.', reward: 900_000, rp: 40, done: () => (S().stats.contracts ?? 0) >= 20 },
  { id: 'facility', name: 'Builder', desc: 'Build your first airport facility.', reward: 50_000, rp: 5, done: () => Object.values(S().facilities).some((l) => l.length > 0) },
  { id: 'rep-80', name: 'Beloved Brand', desc: 'Reach 80 reputation.', reward: 400_000, rp: 30, done: () => S().reputation >= 80 },
  { id: 'value-10m', name: 'Eight Figures', desc: 'Reach a company value of $10M.', reward: 250_000, rp: 20, done: () => companyValue() >= 10_000_000 },
  { id: 'value-100m', name: 'Nine Figures', desc: 'Reach a company value of $100M.', reward: 2_000_000, rp: 60, done: () => companyValue() >= 100_000_000 },
  { id: 'ipo', name: 'Opening Bell', desc: 'List your airline on the stock exchange.', reward: 0, rp: 25, done: () => S().shares.public },
  { id: 'number-one', name: 'Top of the Board', desc: 'Become the most valuable airline in the world.', reward: 1_000_000, rp: 50, done: () => ranking()[0]?.you === true && S().rivals.length > 0 },
  { id: 'rival-bust', name: 'Last One Standing', desc: 'Watch a rival airline go bankrupt.', reward: 150_000, rp: 15, done: () => S().rivals.some((r) => r.bankrupt) },
  { id: 'research-20', name: 'Innovation Leader', desc: 'Complete 20 research projects.', reward: 500_000, rp: 0, done: () => S().research.length >= 20 },
];

export function checkMilestones(): void {
  const s = S();
  for (const m of MILESTONES) {
    if (s.milestones.includes(m.id) || !m.done()) continue;
    s.milestones.push(m.id);
    s.money += m.reward;
    s.today.revenue += m.reward;
    s.rp += m.rp;
    const parts = [m.reward ? money(m.reward) : '', m.rp ? `+${m.rp} RP` : ''].filter(Boolean).join(' and ');
    log(`Milestone unlocked: ${m.name}! ${m.desc}${parts ? ` Reward: ${parts}.` : ''}`, 'research', true);
  }
}

// ─── Hooks ──────────────────────────────────────────────────────────────────

export function worldDay(): void {
  const s = S();
  eventsDay();
  for (const r of activeRivals()) rivalDay(r);
  if (activeRivals().length < 2 && rnd() < 0.08) {
    const r = spawnRival(false);
    if (r) {
      s.rivals.push(r);
      log(`A new airline, ${r.name}, has launched from ${AIRPORT_BY_CODE[r.hub].city}.`, 'info', true);
    }
  }
  contractsDay();
  sharesDay();
  checkMilestones();
}

export function onLanding(p: Plane, leg: Leg): void {
  const freighter = isFreighter(MODEL_BY_ID[p.modelId]);
  if (freighter) S().stats.cargo = (S().stats.cargo ?? 0) + (leg.cargo ?? 0);
  contractProgress(leg, freighter);
  const s = S();
  if (s.stats.flights <= 1 || s.stats.flights % 5 === 0) checkMilestones();
}

export function onCrash(): void {
  const sh = S().shares;
  if (sh.public) sh.confidence = clamp(sh.confidence - 12, 0, 100);
}
