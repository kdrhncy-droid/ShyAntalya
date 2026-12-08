/** Compact, freely accessible representations connected to the existing Antalya highways.
 * Coordinates describe the road junction, not a geographically accurate scale. */
export interface OuterDistrict {
  id: string;
  name: string;
  corridor: 'west' | 'east' | 'north';
  x: number;
  z: number;
  landmark: string;
  color: string;
}

export const OUTER_DISTRICTS: OuterDistrict[] = [
  { id: 'kemer', name: 'Kemer', corridor: 'west', x: -1300, z: 220, landmark: 'Sahil ve marina', color: '#38bdf8' },
  { id: 'kumluca', name: 'Kumluca', corridor: 'west', x: -1500, z: 220, landmark: 'Sera ve sebze hali', color: '#4ade80' },
  { id: 'finike', name: 'Finike', corridor: 'west', x: -1700, z: 220, landmark: 'Narenciye çarşısı', color: '#fb923c' },
  { id: 'demre', name: 'Demre', corridor: 'west', x: -1900, z: 220, landmark: 'Tarihi çarşı', color: '#fbbf24' },
  { id: 'kas', name: 'Kaş', corridor: 'west', x: -2100, z: 220, landmark: 'Liman meydanı', color: '#38bdf8' },
  { id: 'aksu', name: 'Aksu', corridor: 'east', x: 1300, z: -110, landmark: 'Havalimanı yolu', color: '#60a5fa' },
  { id: 'serik', name: 'Serik', corridor: 'east', x: 1500, z: -110, landmark: 'Belek turizm yolu', color: '#34d399' },
  { id: 'manavgat', name: 'Manavgat', corridor: 'east', x: 1700, z: -110, landmark: 'Nehir çarşısı', color: '#22d3ee' },
  { id: 'alanya', name: 'Alanya', corridor: 'east', x: 1900, z: -110, landmark: 'Sahil ve kale yolu', color: '#f97316' },
  { id: 'gazipasa', name: 'Gazipaşa', corridor: 'east', x: 2100, z: -110, landmark: 'Tropikal meyve hali', color: '#facc15' },
  { id: 'gundogmus', name: 'Gündoğmuş', corridor: 'east', x: 2300, z: -110, landmark: 'Toros yayla yolu', color: '#a3e635' },
  { id: 'dosemealti', name: 'Döşemealtı', corridor: 'north', x: 0, z: -1300, landmark: 'Yayla meydanı', color: '#a3e635' },
  { id: 'korkuteli', name: 'Korkuteli', corridor: 'north', x: 0, z: -1500, landmark: 'Yayla pazarı', color: '#fbbf24' },
  { id: 'elmali', name: 'Elmalı', corridor: 'north', x: 0, z: -1700, landmark: 'Elma çarşısı', color: '#f87171' },
  { id: 'akseki', name: 'Akseki', corridor: 'north', x: 0, z: -1900, landmark: 'Toros taş evleri', color: '#c4b5fd' },
  { id: 'ibradi', name: 'İbradı', corridor: 'north', x: 0, z: -2100, landmark: 'Düğmeli evler', color: '#fb923c' },
];

export function getOuterDistrictAt(x: number, z: number): OuterDistrict | undefined {
  return OUTER_DISTRICTS.find((d) => Math.hypot(x - d.x, z - d.z) < 70);
}
