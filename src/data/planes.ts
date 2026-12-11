export interface PlaneModel {
  id: string;
  name: string;
  maker: string;
  emoji: string;
  blurb: string;
  capacity: number;
  /** cruise speed, km/h */
  speed: number;
  /** max range, km */
  range: number;
  price: number;
  /** litres per km */
  fuelBurn: number;
  /** multiplier on base failure chance (lower is safer) */
  risk: number;
  /** multiplier on wear per flight */
  wear: number;
  /** research id needed to buy, if any */
  requires?: string;
  /** passenger happiness bonus (or penalty) from the airframe itself */
  comfort?: number;
  /** extra fare passengers will pay for the experience, as a fraction (0.2 = +20%) */
  fareBonus?: number;
  /** a short line describing the plane's special quirk */
  perk?: string;
  /** freight capacity in tonnes; freighters have 0 seats */
  cargo?: number;
  color: string;
}

export const PLANE_MODELS: PlaneModel[] = [
  {
    id: 'dowager', name: 'Dowager DC-28', maker: 'Heritage Airframes', emoji: '🛩️',
    blurb: 'A lovingly restored 1950s piston liner. Slow, thirsty and creaky, but passengers adore it.',
    capacity: 28, speed: 340, range: 2400, price: 110_000, fuelBurn: 1.7, risk: 1.4, wear: 1.45, color: '#c9a227',
    comfort: 8, fareBonus: 0.1, perk: 'Vintage charm: +8 satisfaction, +10% fares',
  },
  {
    id: 'gull', name: 'Gull G-12 Floatplane', maker: 'Coastline Aero', emoji: '🌊',
    blurb: 'Tiny scenic floatplane. Holds a handful of people who pay a lot for the view.',
    capacity: 12, speed: 290, range: 1300, price: 150_000, fuelBurn: 0.7, risk: 1.1, wear: 1.1, requires: 'float-ops', color: '#00a6a6',
    comfort: 12, fareBonus: 0.45, perk: 'Scenic flights: +12 satisfaction, +45% fares',
  },  {
    id: 'sparrow', name: 'Sparrow S-19', maker: 'Pipwing Aero', emoji: '🐦',
    blurb: 'Rugged 19-seat turboprop. Inexpensive to buy, less reliable with age.',
    capacity: 19, speed: 450, range: 1800, price: 180_000, fuelBurn: 1.1, risk: 1.25, wear: 1.2, color: '#ffb703',
  },
  {
    id: 'hummingbird', name: 'Hummingbird eJ-30', maker: 'Voltaire Air', emoji: '⚡',
    blurb: 'Quiet battery-electric commuter. Short range, near-zero fuel cost.',
    capacity: 30, speed: 420, range: 1000, price: 420_000, fuelBurn: 0.15, risk: 0.8, wear: 0.7, requires: 'electric', color: '#8ac926',
  },
  {
    id: 'kestrel', name: 'Kestrel K-70', maker: 'Pipwing Aero', emoji: '🦅',
    blurb: 'Dependable 70-seat regional aircraft with low maintenance needs.',
    capacity: 70, speed: 540, range: 2600, price: 650_000, fuelBurn: 2.3, risk: 1.0, wear: 1.0, color: '#fb8500',
  },
  {
    id: 'osprey', name: 'Osprey Q-48', maker: 'Pipwing Aero', emoji: '🪶',
    blurb: 'Quiet, rugged turboprop built for short runways and thin air. Shrugs off hard landings.',
    capacity: 48, speed: 510, range: 2000, price: 420_000, fuelBurn: 1.6, risk: 0.85, wear: 0.75, color: '#6a994e',
    perk: 'Tough gear: wears 25% slower than other props',
  },
  {
    id: 'swift', name: 'Swift RJ-90', maker: 'Brightjet', emoji: '💨',
    blurb: 'Nimble regional jet that bridges the gap between turboprops and narrow-bodies.',
    capacity: 90, speed: 790, range: 3400, price: 1_350_000, fuelBurn: 3.1, risk: 0.95, wear: 1.0, requires: 'jet-age', color: '#4361ee',
  },
  {
    id: 'albatross', name: 'Albatross A-160', maker: 'Brightjet', emoji: '✈️',
    blurb: 'Efficient narrow-body jet for busy short- and medium-haul routes.',
    capacity: 160, speed: 830, range: 5600, price: 2_400_000, fuelBurn: 4.4, risk: 0.9, wear: 1.0, requires: 'jet-age', color: '#219ebc',
  },
  {
    id: 'heron', name: 'Heron H-200', maker: 'Brightjet', emoji: '🛩️',
    blurb: 'Stretched narrow-body with the range for transatlantic service.',
    capacity: 200, speed: 850, range: 7200, price: 3_400_000, fuelBurn: 5.2, risk: 0.85, wear: 0.95, requires: 'jet-age', color: '#023e8a',
  },
  {
    id: 'zephyr', name: 'Zephyr H2-120', maker: 'Voltaire Air', emoji: '💧',
    blurb: 'Liquid-hydrogen narrow-body. Fuel bills almost vanish and passengers love the quiet ride.',
    capacity: 120, speed: 760, range: 3800, price: 4_600_000, fuelBurn: 0.9, risk: 0.9, wear: 0.9, requires: 'hydrogen', color: '#48cae4',
    comfort: 3, perk: 'Near-silent: +3 satisfaction, tiny fuel bills',
  },
  {
    id: 'pelican', name: 'Pelican W-300', maker: 'Oceanic Works', emoji: '🦢',
    blurb: 'Twin-aisle wide-body built for long ocean crossings.',
    capacity: 300, speed: 880, range: 12_000, price: 7_800_000, fuelBurn: 7.8, risk: 0.75, wear: 0.9, requires: 'long-haul', color: '#7b2cbf',
  },
  {
    id: 'falcon', name: 'Falcon SST', maker: 'Mach Dynamics', emoji: '🚀',
    blurb: 'Supersonic airliner. Cruises above Mach 2 at a steep fuel cost.',
    capacity: 100, speed: 2150, range: 7000, price: 11_500_000, fuelBurn: 16, risk: 1.1, wear: 1.5, requires: 'supersonic', color: '#e63946',
  },
  {
    id: 'condor', name: 'Condor ULR-240', maker: 'Oceanic Works', emoji: '🧭',
    blurb: 'Ultra-long-range twin with roomy cabins, built for 18-hour nonstops between any two cities.',
    capacity: 240, speed: 910, range: 17_800, price: 10_800_000, fuelBurn: 7.0, risk: 0.7, wear: 0.85, requires: 'ultra-long', color: '#2a9d8f',
    comfort: 4, fareBonus: 0.08, perk: 'Spacious cabin: +4 satisfaction, +8% fares',
  },
  {
    id: 'mammoth', name: 'Mammoth M-520', maker: 'Oceanic Works', emoji: '🐘',
    blurb: 'Double-deck flagship with the highest capacity in the sky.',
    capacity: 520, speed: 900, range: 14_800, price: 15_500_000, fuelBurn: 12.5, risk: 0.7, wear: 0.9, requires: 'jumbo', color: '#c1121f',
  },
  {
    id: 'manta', name: 'Manta BW-400', maker: 'Mach Dynamics', emoji: '🛸',
    blurb: 'Blended-wing flying wing. Enormous and remarkably efficient, but the inner seats have no windows.',
    capacity: 400, speed: 870, range: 12_500, price: 13_200_000, fuelBurn: 7.2, risk: 0.8, wear: 0.85, requires: 'blended-wing', color: '#3d405b',
    comfort: -4, perk: 'Windowless middle: -4 satisfaction',
  },
  {
    id: 'meteor', name: 'Meteor HX-60', maker: 'Mach Dynamics', emoji: '☄️',
    blurb: 'Hypersonic scramjet liner. Crosses the Pacific in 2 hours for a very exclusive (and rich) clientele.',
    capacity: 60, speed: 4200, range: 11_000, price: 24_000_000, fuelBurn: 24, risk: 1.2, wear: 1.8, requires: 'mach-3', color: '#ff006e',
    fareBonus: 0.6, perk: 'Ultra-premium: +60% fares',
  },
];

export const FREIGHTERS: PlaneModel[] = [
  {
    id: 'packhorse', name: 'Packhorse F-8', maker: 'Pipwing Aero', emoji: '📦',
    blurb: 'Boxy turboprop freighter. Hauls parcels and supplies to places big jets can\'t reach.',
    capacity: 0, cargo: 8, speed: 470, range: 2200, price: 320_000, fuelBurn: 1.4, risk: 1.0, wear: 0.95, color: '#8d6e63',
    perk: 'Freighter: 8 t of cargo, no cabin crew needed',
  },
  {
    id: 'ox', name: 'Ox F-45', maker: 'Brightjet', emoji: '🐂',
    blurb: 'Converted narrow-body freighter. The workhorse of overnight parcel networks.',
    capacity: 0, cargo: 45, speed: 820, range: 5000, price: 2_900_000, fuelBurn: 4.8, risk: 0.85, wear: 1.0, requires: 'freight-ops', color: '#6d4c41',
    perk: 'Freighter: 45 t of cargo, no cabin crew needed',
  },
  {
    id: 'leviathan', name: 'Leviathan F-130', maker: 'Oceanic Works', emoji: '🐋',
    blurb: 'Wide-body heavy lifter with a nose door. Swallows anything from cars to racehorses.',
    capacity: 0, cargo: 130, speed: 870, range: 9500, price: 9_400_000, fuelBurn: 10, risk: 0.75, wear: 0.9, requires: 'heavy-lift', color: '#4e342e',
    perk: 'Freighter: 130 t of cargo, no cabin crew needed',
  },
];
PLANE_MODELS.push(...FREIGHTERS);

export const MODEL_BY_ID: Record<string, PlaneModel> = Object.fromEntries(
  PLANE_MODELS.map((m) => [m.id, m]),
);

export const PILOTS_PER_PLANE = 2;
export function isFreighter(model: PlaneModel): boolean {
  return !!model.cargo && model.capacity === 0;
}
export function attendantsNeeded(model: PlaneModel): number {
  if (isFreighter(model)) return 0;
  return Math.max(1, Math.ceil(model.capacity / 50));
}
/** a size measure for fees and turnaround that works for freighters too */
export function payloadSize(model: PlaneModel): number {
  return model.capacity + (model.cargo ?? 0) * 3;
}
