/** Rough centre points for London areas. Listings are placed near these, never at the exact address. */
export const AREA_COORDS: Record<string, [lat: number, lng: number]> = {
  Angel: [51.5322, -0.1058],
  Balham: [51.4434, -0.1525],
  Battersea: [51.4700, -0.1550],
  "Bethnal Green": [51.5270, -0.0550],
  Brixton: [51.4613, -0.1156],
  Camden: [51.5390, -0.1426],
  Clapham: [51.4618, -0.1384],
  Dalston: [51.5463, -0.0750],
  Earlsfield: [51.4423, -0.1880],
  Fulham: [51.4735, -0.2010],
  Hackney: [51.5450, -0.0553],
  Highbury: [51.5520, -0.0970],
  Islington: [51.5380, -0.1030],
  "Kentish Town": [51.5500, -0.1400],
  "Notting Hill": [51.5090, -0.1960],
  Peckham: [51.4700, -0.0690],
  Shoreditch: [51.5260, -0.0780],
  "Stoke Newington": [51.5620, -0.0750],
  Tooting: [51.4275, -0.1680],
  Walthamstow: [51.5830, -0.0200],
  Wandsworth: [51.4570, -0.1930],
};

export const LONDON_CENTRE: [number, number] = [51.505, -0.11];

/** Where to drop a new listing: near its area's centre, nudged so pins don't stack. */
export function approxCoords(area: string): { lat: number; lng: number } {
  const [lat, lng] = AREA_COORDS[area] ?? LONDON_CENTRE;
  const nudge = () => (Math.random() - 0.5) * 0.008;
  return { lat: lat + nudge(), lng: lng + nudge() };
}
