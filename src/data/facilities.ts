import { AIRPORT_BY_CODE } from './airports';

export interface Facility {
  id: string;
  name: string;
  emoji: string;
  desc: string;
  /** base price, multiplied by airport size */
  perSize: number;
  /** only buildable at slot-limited airports */
  congestedOnly?: boolean;
}

export const FACILITIES: Facility[] = [
  { id: 'terminal', name: 'Terminal Expansion', emoji: '🏢', perSize: 120_000, desc: '+12% passenger demand on every route touching this airport.' },
  { id: 'lounge', name: 'Premium Lounge', emoji: '🥂', perSize: 90_000, desc: 'Flights departing here: +5 satisfaction and +4% fares.' },
  { id: 'hangar', name: 'Maintenance Base', emoji: '🔧', perSize: 140_000, desc: 'Planes landing here wear 20% less; repairs done here cost 25% less.' },
  { id: 'cargo-hub', name: 'Cargo Terminal', emoji: '📦', perSize: 100_000, desc: '+20% freight loads on routes touching this airport.' },
  { id: 'fuel-farm', name: 'Fuel Farm', emoji: '⛽', perSize: 125_000, desc: '-10% fuel cost on every departure from here.' },
  { id: 'slots', name: 'Extra Slots', emoji: '🎟️', perSize: 110_000, congestedOnly: true, desc: 'Buy 3 more route slots here and cancel the slot-limited landing-fee surcharge.' },
];

export const FACILITY_BY_ID: Record<string, Facility> = Object.fromEntries(FACILITIES.map((f) => [f.id, f]));

/** Daily running cost as a share of the build price. */
export const FACILITY_UPKEEP = 0.004;

/** Routes the player may run from a slot-limited airport before buying extra slots. */
export const BASE_SLOTS = 2;
export const EXTRA_SLOTS = 3;

export function facilityBaseCost(f: Facility, code: string): number {
  return f.perSize * AIRPORT_BY_CODE[code].size;
}
