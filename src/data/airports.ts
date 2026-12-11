export interface Airport {
  code: string;
  city: string;
  country: string;
  lat: number;
  lon: number;
  /** 1 = regional strip, 4 = mega hub */
  size: 1 | 2 | 3 | 4;
  /** a special character that bends the usual rules at this airport */
  trait?: AirportTrait;
}

export type AirportTrait = 'resort' | 'business' | 'island' | 'altitude' | 'congested' | 'frontier';

export interface TraitInfo {
  name: string;
  color: string;
  desc: string;
  /** multiplier on passenger demand */
  demand: number;
  /** multiplier on how much passengers mind high fares */
  priceSens: number;
  /** multiplier on landing-rights price */
  price: number;
  /** multiplier on daily upkeep */
  upkeep: number;
  /** multiplier on landing fees */
  fees: number;
  /** multiplier on wear for flights arriving here */
  wear: number;
  /** multiplier on freight demand */
  cargo: number;
}

export const TRAITS: Record<AirportTrait, TraitInfo> = {
  resort: {
    name: 'Resort', color: '#d9480f',
    desc: 'Holiday hotspot: +15% demand, but tourists shop around on price.',
    demand: 1.15, priceSens: 1.2, price: 1, upkeep: 1, fees: 1, wear: 1, cargo: 0.7,
  },
  business: {
    name: 'Business', color: '#1d5fbf',
    desc: 'Corporate travellers on expense accounts: fares matter 40% less.',
    demand: 1, priceSens: 0.6, price: 1.15, upkeep: 1, fees: 1, wear: 1, cargo: 1.25,
  },
  island: {
    name: 'Island', color: '#0d7c86',
    desc: 'Few other ways off the island: fares matter 50% less, but demand is 10% lower.',
    demand: 0.9, priceSens: 0.5, price: 1, upkeep: 1.2, fees: 1, wear: 1, cargo: 0.95,
  },
  altitude: {
    name: 'High altitude', color: '#7b3fb8',
    desc: 'Thin air and hot runways: arrivals wear planes 40% more. Rights 25% cheaper.',
    demand: 1, priceSens: 1, price: 0.75, upkeep: 1, fees: 1, wear: 1.4, cargo: 0.9,
  },
  congested: {
    name: 'Slot-limited', color: '#c8102e',
    desc: 'Crowded and prestigious: +8% demand, but landing fees are 60% higher.',
    demand: 1.08, priceSens: 1, price: 1.1, upkeep: 1.3, fees: 1.6, wear: 1, cargo: 1.05,
  },
  frontier: {
    name: 'Frontier', color: '#5c6068',
    desc: 'Remote outpost: rights and upkeep at half price, 15% less demand.',
    demand: 0.85, priceSens: 0.85, price: 0.5, upkeep: 0.5, fees: 0.8, wear: 1.1, cargo: 1.2,
  },
};

const NO_TRAIT: TraitInfo = { name: '', color: '', desc: '', demand: 1, priceSens: 1, price: 1, upkeep: 1, fees: 1, wear: 1, cargo: 1 };
export function traitOf(code: string): TraitInfo {
  const t = AIRPORT_BY_CODE[code]?.trait;
  return t ? TRAITS[t] : NO_TRAIT;
}

export const AIRPORTS: Airport[] = [
  // North America
  { code: 'JFK', city: 'New York', country: 'USA', lat: 40.64, lon: -73.78, size: 4, trait: 'congested' },
  { code: 'LAX', city: 'Los Angeles', country: 'USA', lat: 33.94, lon: -118.41, size: 4 },
  { code: 'ORD', city: 'Chicago', country: 'USA', lat: 41.98, lon: -87.9, size: 4 },
  { code: 'ATL', city: 'Atlanta', country: 'USA', lat: 33.64, lon: -84.43, size: 4 },
  { code: 'DFW', city: 'Dallas', country: 'USA', lat: 32.9, lon: -97.04, size: 3 },
  { code: 'DEN', city: 'Denver', country: 'USA', lat: 39.86, lon: -104.67, size: 3, trait: 'altitude' },
  { code: 'SFO', city: 'San Francisco', country: 'USA', lat: 37.62, lon: -122.38, size: 3, trait: 'business' },
  { code: 'SEA', city: 'Seattle', country: 'USA', lat: 47.45, lon: -122.31, size: 2 },
  { code: 'MIA', city: 'Miami', country: 'USA', lat: 25.79, lon: -80.29, size: 3 },
  { code: 'BOS', city: 'Boston', country: 'USA', lat: 42.36, lon: -71.01, size: 2 },
  { code: 'EWR', city: 'Newark (NYC)', country: 'USA', lat: 40.69, lon: -74.17, size: 3 },
  { code: 'LGA', city: 'New York LaGuardia', country: 'USA', lat: 40.78, lon: -73.87, size: 2, trait: 'congested' },
  { code: 'SAN', city: 'San Diego', country: 'USA', lat: 32.73, lon: -117.19, size: 2 },
  { code: 'LAS', city: 'Las Vegas', country: 'USA', lat: 36.08, lon: -115.15, size: 2, trait: 'resort' },
  { code: 'PHX', city: 'Phoenix', country: 'USA', lat: 33.43, lon: -112.01, size: 2 },
  { code: 'ANC', city: 'Anchorage', country: 'USA', lat: 61.17, lon: -149.99, size: 1, trait: 'frontier' },
  { code: 'HNL', city: 'Honolulu', country: 'USA', lat: 21.32, lon: -157.92, size: 2, trait: 'island' },
  { code: 'YYZ', city: 'Toronto', country: 'Canada', lat: 43.68, lon: -79.63, size: 3 },
  { code: 'YVR', city: 'Vancouver', country: 'Canada', lat: 49.19, lon: -123.18, size: 2 },
  { code: 'MEX', city: 'Mexico City', country: 'Mexico', lat: 19.44, lon: -99.07, size: 3, trait: 'altitude' },
  { code: 'CUN', city: 'Cancún', country: 'Mexico', lat: 21.04, lon: -86.87, size: 1, trait: 'resort' },
  { code: 'IAH', city: 'Houston', country: 'USA', lat: 29.98, lon: -95.34, size: 3, trait: 'business' },
  { code: 'MSP', city: 'Minneapolis', country: 'USA', lat: 44.88, lon: -93.22, size: 2 },
  { code: 'ASE', city: 'Aspen', country: 'USA', lat: 39.22, lon: -106.87, size: 1, trait: 'altitude' },
  { code: 'JAC', city: 'Jackson Hole', country: 'USA', lat: 43.61, lon: -110.74, size: 1, trait: 'resort' },
  { code: 'FAI', city: 'Fairbanks', country: 'USA', lat: 64.82, lon: -147.86, size: 1, trait: 'frontier' },
  { code: 'YUL', city: 'Montréal', country: 'Canada', lat: 45.47, lon: -73.74, size: 2 },
  { code: 'YYC', city: 'Calgary', country: 'Canada', lat: 51.13, lon: -114.01, size: 2 },
  { code: 'YFB', city: 'Iqaluit', country: 'Canada', lat: 63.76, lon: -68.56, size: 1, trait: 'frontier' },
  { code: 'PTY', city: 'Panama City', country: 'Panama', lat: 9.07, lon: -79.38, size: 2, trait: 'business' },
  { code: 'SJU', city: 'San Juan', country: 'Puerto Rico', lat: 18.44, lon: -66.0, size: 2, trait: 'resort' },
  { code: 'NAS', city: 'Nassau', country: 'Bahamas', lat: 25.04, lon: -77.47, size: 1, trait: 'resort' },
  { code: 'HAV', city: 'Havana', country: 'Cuba', lat: 22.99, lon: -82.41, size: 2 },
  { code: 'BDA', city: 'Bermuda', country: 'Bermuda', lat: 32.36, lon: -64.68, size: 1, trait: 'island' },
  // South America
  { code: 'GRU', city: 'São Paulo', country: 'Brazil', lat: -23.43, lon: -46.47, size: 3 },
  { code: 'GIG', city: 'Rio de Janeiro', country: 'Brazil', lat: -22.81, lon: -43.25, size: 2 },
  { code: 'EZE', city: 'Buenos Aires', country: 'Argentina', lat: -34.82, lon: -58.54, size: 2 },
  { code: 'BOG', city: 'Bogotá', country: 'Colombia', lat: 4.7, lon: -74.15, size: 2, trait: 'altitude' },
  { code: 'LIM', city: 'Lima', country: 'Peru', lat: -12.02, lon: -77.11, size: 2 },
  { code: 'SCL', city: 'Santiago', country: 'Chile', lat: -33.39, lon: -70.79, size: 2 },
  { code: 'LPB', city: 'La Paz', country: 'Bolivia', lat: -16.51, lon: -68.19, size: 1, trait: 'altitude' },
  { code: 'CUZ', city: 'Cusco', country: 'Peru', lat: -13.54, lon: -71.94, size: 1, trait: 'altitude' },
  { code: 'UIO', city: 'Quito', country: 'Ecuador', lat: -0.13, lon: -78.36, size: 2, trait: 'altitude' },
  { code: 'GPS', city: 'Galápagos', country: 'Ecuador', lat: -0.45, lon: -90.27, size: 1, trait: 'island' },
  { code: 'USH', city: 'Ushuaia', country: 'Argentina', lat: -54.84, lon: -68.3, size: 1, trait: 'frontier' },
  { code: 'MVD', city: 'Montevideo', country: 'Uruguay', lat: -34.84, lon: -56.03, size: 2 },
  // Europe
  { code: 'LHR', city: 'London', country: 'UK', lat: 51.47, lon: -0.45, size: 4, trait: 'congested' },
  { code: 'CDG', city: 'Paris', country: 'France', lat: 49.01, lon: 2.55, size: 4 },
  { code: 'FRA', city: 'Frankfurt', country: 'Germany', lat: 50.04, lon: 8.56, size: 3, trait: 'business' },
  { code: 'AMS', city: 'Amsterdam', country: 'Netherlands', lat: 52.31, lon: 4.76, size: 3, trait: 'congested' },
  { code: 'MAD', city: 'Madrid', country: 'Spain', lat: 40.47, lon: -3.56, size: 3 },
  { code: 'FCO', city: 'Rome', country: 'Italy', lat: 41.8, lon: 12.25, size: 3 },
  { code: 'DUB', city: 'Dublin', country: 'Ireland', lat: 53.42, lon: -6.27, size: 2 },
  { code: 'CPH', city: 'Copenhagen', country: 'Denmark', lat: 55.62, lon: 12.65, size: 2 },
  { code: 'ATH', city: 'Athens', country: 'Greece', lat: 37.94, lon: 23.94, size: 2 },
  { code: 'KEF', city: 'Reykjavík', country: 'Iceland', lat: 63.98, lon: -22.61, size: 1, trait: 'frontier' },
  { code: 'IST', city: 'Istanbul', country: 'Türkiye', lat: 41.26, lon: 28.74, size: 4 },
  { code: 'ZRH', city: 'Zurich', country: 'Switzerland', lat: 47.46, lon: 8.55, size: 3, trait: 'business' },
  { code: 'MUC', city: 'Munich', country: 'Germany', lat: 48.35, lon: 11.79, size: 3 },
  { code: 'LIS', city: 'Lisbon', country: 'Portugal', lat: 38.77, lon: -9.13, size: 2 },
  { code: 'VIE', city: 'Vienna', country: 'Austria', lat: 48.11, lon: 16.57, size: 2 },
  { code: 'WAW', city: 'Warsaw', country: 'Poland', lat: 52.17, lon: 20.97, size: 2 },
  { code: 'OSL', city: 'Oslo', country: 'Norway', lat: 60.19, lon: 11.1, size: 2 },
  { code: 'HEL', city: 'Helsinki', country: 'Finland', lat: 60.32, lon: 24.96, size: 2 },
  { code: 'LYR', city: 'Svalbard', country: 'Norway', lat: 78.25, lon: 15.47, size: 1, trait: 'frontier' },
  { code: 'PMI', city: 'Palma de Mallorca', country: 'Spain', lat: 39.55, lon: 2.74, size: 2, trait: 'resort' },
  { code: 'TFS', city: 'Tenerife', country: 'Spain', lat: 28.04, lon: -16.57, size: 1, trait: 'resort' },
  { code: 'JTR', city: 'Santorini', country: 'Greece', lat: 36.4, lon: 25.48, size: 1, trait: 'island' },
  // Africa & Middle East
  { code: 'DXB', city: 'Dubai', country: 'UAE', lat: 25.25, lon: 55.36, size: 4, trait: 'business' },
  { code: 'DOH', city: 'Doha', country: 'Qatar', lat: 25.27, lon: 51.61, size: 3 },
  { code: 'CAI', city: 'Cairo', country: 'Egypt', lat: 30.12, lon: 31.41, size: 2 },
  { code: 'RAK', city: 'Marrakesh', country: 'Morocco', lat: 31.61, lon: -8.04, size: 1, trait: 'resort' },
  { code: 'LOS', city: 'Lagos', country: 'Nigeria', lat: 6.58, lon: 3.32, size: 2 },
  { code: 'NBO', city: 'Nairobi', country: 'Kenya', lat: -1.32, lon: 36.93, size: 2, trait: 'altitude' },
  { code: 'JNB', city: 'Johannesburg', country: 'South Africa', lat: -26.14, lon: 28.25, size: 3, trait: 'altitude' },
  { code: 'CPT', city: 'Cape Town', country: 'South Africa', lat: -33.97, lon: 18.6, size: 2 },
  { code: 'ADD', city: 'Addis Ababa', country: 'Ethiopia', lat: 8.98, lon: 38.8, size: 3, trait: 'altitude' },
  { code: 'CMN', city: 'Casablanca', country: 'Morocco', lat: 33.37, lon: -7.59, size: 2 },
  { code: 'ACC', city: 'Accra', country: 'Ghana', lat: 5.61, lon: -0.17, size: 2 },
  { code: 'DAR', city: 'Dar es Salaam', country: 'Tanzania', lat: -6.88, lon: 39.2, size: 2 },
  { code: 'ZNZ', city: 'Zanzibar', country: 'Tanzania', lat: -6.22, lon: 39.22, size: 1, trait: 'resort' },
  { code: 'SEZ', city: 'Mahé', country: 'Seychelles', lat: -4.67, lon: 55.52, size: 1, trait: 'island' },
  { code: 'MRU', city: 'Mauritius', country: 'Mauritius', lat: -20.43, lon: 57.68, size: 1, trait: 'resort' },
  { code: 'TLV', city: 'Tel Aviv', country: 'Israel', lat: 32.01, lon: 34.89, size: 2 },
  { code: 'RUH', city: 'Riyadh', country: 'Saudi Arabia', lat: 24.96, lon: 46.7, size: 3, trait: 'business' },
  { code: 'AUH', city: 'Abu Dhabi', country: 'UAE', lat: 24.43, lon: 54.65, size: 3 },
  // Asia
  { code: 'DEL', city: 'Delhi', country: 'India', lat: 28.56, lon: 77.1, size: 3 },
  { code: 'BOM', city: 'Mumbai', country: 'India', lat: 19.09, lon: 72.87, size: 3 },
  { code: 'MLE', city: 'Malé', country: 'Maldives', lat: 4.19, lon: 73.53, size: 1, trait: 'island' },
  { code: 'SIN', city: 'Singapore', country: 'Singapore', lat: 1.36, lon: 103.99, size: 4, trait: 'business' },
  { code: 'BKK', city: 'Bangkok', country: 'Thailand', lat: 13.69, lon: 100.75, size: 3 },
  { code: 'HKG', city: 'Hong Kong', country: 'China', lat: 22.31, lon: 113.91, size: 4, trait: 'business' },
  { code: 'PEK', city: 'Beijing', country: 'China', lat: 40.08, lon: 116.58, size: 4 },
  { code: 'PVG', city: 'Shanghai', country: 'China', lat: 31.14, lon: 121.81, size: 3 },
  { code: 'ICN', city: 'Seoul', country: 'South Korea', lat: 37.46, lon: 126.44, size: 3 },
  { code: 'NRT', city: 'Tokyo', country: 'Japan', lat: 35.77, lon: 140.39, size: 4 },
  { code: 'MNL', city: 'Manila', country: 'Philippines', lat: 14.51, lon: 121.02, size: 2 },
  { code: 'TAS', city: 'Tashkent', country: 'Uzbekistan', lat: 41.26, lon: 69.28, size: 2 },
  { code: 'ALA', city: 'Almaty', country: 'Kazakhstan', lat: 43.35, lon: 77.04, size: 2 },
  { code: 'KTM', city: 'Kathmandu', country: 'Nepal', lat: 27.7, lon: 85.36, size: 1, trait: 'altitude' },
  { code: 'LXA', city: 'Lhasa', country: 'China', lat: 29.3, lon: 90.91, size: 1, trait: 'altitude' },
  { code: 'ULN', city: 'Ulaanbaatar', country: 'Mongolia', lat: 47.65, lon: 106.82, size: 1, trait: 'frontier' },
  { code: 'BLR', city: 'Bengaluru', country: 'India', lat: 13.2, lon: 77.71, size: 3, trait: 'business' },
  { code: 'CMB', city: 'Colombo', country: 'Sri Lanka', lat: 7.18, lon: 79.88, size: 2 },
  { code: 'KUL', city: 'Kuala Lumpur', country: 'Malaysia', lat: 2.75, lon: 101.71, size: 3 },
  { code: 'CGK', city: 'Jakarta', country: 'Indonesia', lat: -6.13, lon: 106.66, size: 3 },
  { code: 'DPS', city: 'Bali', country: 'Indonesia', lat: -8.75, lon: 115.17, size: 2, trait: 'resort' },
  { code: 'SGN', city: 'Ho Chi Minh City', country: 'Vietnam', lat: 10.82, lon: 106.65, size: 2 },
  { code: 'TPE', city: 'Taipei', country: 'Taiwan', lat: 25.08, lon: 121.23, size: 3 },
  { code: 'HND', city: 'Tokyo Haneda', country: 'Japan', lat: 35.55, lon: 139.78, size: 4, trait: 'congested' },
  { code: 'CTS', city: 'Sapporo', country: 'Japan', lat: 42.78, lon: 141.69, size: 2 },
  // Oceania
  { code: 'SYD', city: 'Sydney', country: 'Australia', lat: -33.95, lon: 151.18, size: 3 },
  { code: 'MEL', city: 'Melbourne', country: 'Australia', lat: -37.67, lon: 144.84, size: 2 },
  { code: 'PER', city: 'Perth', country: 'Australia', lat: -31.94, lon: 115.97, size: 1, trait: 'frontier' },
  { code: 'AKL', city: 'Auckland', country: 'New Zealand', lat: -37.01, lon: 174.79, size: 2 },
  { code: 'PPT', city: 'Papeete', country: 'French Polynesia', lat: -17.55, lon: -149.61, size: 1, trait: 'island' },
  { code: 'BNE', city: 'Brisbane', country: 'Australia', lat: -27.38, lon: 153.12, size: 2 },
  { code: 'DRW', city: 'Darwin', country: 'Australia', lat: -12.41, lon: 130.88, size: 1, trait: 'frontier' },
  { code: 'CHC', city: 'Christchurch', country: 'New Zealand', lat: -43.49, lon: 172.53, size: 2 },
  { code: 'ZQN', city: 'Queenstown', country: 'New Zealand', lat: -45.02, lon: 168.74, size: 1, trait: 'resort' },
  { code: 'NAN', city: 'Nadi', country: 'Fiji', lat: -17.76, lon: 177.44, size: 1, trait: 'island' },
  { code: 'GUM', city: 'Guam', country: 'USA', lat: 13.48, lon: 144.8, size: 1, trait: 'island' },
  { code: 'RAR', city: 'Rarotonga', country: 'Cook Islands', lat: -21.2, lon: -159.81, size: 1, trait: 'island' },
];

export const AIRPORT_BY_CODE: Record<string, Airport> = Object.fromEntries(
  AIRPORTS.map((a) => [a.code, a]),
);

export const SIZE_LABEL = ['', 'Regional', 'Domestic', 'International', 'Mega Hub'];
export const SIZE_PRICE = [0, 60_000, 150_000, 350_000, 600_000];
export const SIZE_DEMAND = [0, 0.78, 0.9, 1.0, 1.1];

/** Airports that make strong home bases, with the reason shown to the player. */
export const RECOMMENDED_HUBS: { code: string; why: string }[] = [
  { code: 'ORD', why: 'Middle of the US: short hops to both coasts' },
  { code: 'JFK', why: 'New York: the busiest transatlantic gateway' },
  { code: 'EWR', why: 'New York: cheaper than JFK, same market' },
  { code: 'LAX', why: 'California: gateway to Asia and the Pacific' },
  { code: 'SFO', why: 'California: rich business routes to Asia' },
  { code: 'ATL', why: 'Huge domestic network across the US South' },
  { code: 'DFW', why: 'Central US with easy reach of Mexico' },
  { code: 'LHR', why: 'London: links Europe and North America' },
  { code: 'FRA', why: 'Heart of Europe, dense short-haul network' },
  { code: 'DXB', why: 'Halfway between Europe, Africa and Asia' },
  { code: 'SIN', why: 'Southeast Asia and Australia within reach' },
  { code: 'NRT', why: 'Tokyo: big market, Pacific crossings' },
];
