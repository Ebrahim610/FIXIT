import { Technician } from '@/models/entities/Technician';
import { distanceKm, withDistances } from '@/models/rules/distance';

const NASR_CITY = { latitude: 30.0566, longitude: 31.3301 };
const HELIOPOLIS = { latitude: 30.0911, longitude: 31.3226 };

describe('distance', () => {
  it('is zero for the same place', () => {
    expect(distanceKm(NASR_CITY, NASR_CITY)).toBe(0);
  });

  it('measures Nasr City to Heliopolis as about 3.9 km, the same both ways', () => {
    expect(distanceKm(NASR_CITY, HELIOPOLIS)).toBeCloseTo(3.9, 0);
    expect(distanceKm(HELIOPOLIS, NASR_CITY)).toBe(distanceKm(NASR_CITY, HELIOPOLIS));
  });

  it('leaves the distance empty when the customer or technician place is unknown', () => {
    const tech = { id: 'a', latitude: 30.0911, longitude: 31.3226 } as Technician;
    const noPlace = { id: 'b', latitude: null, longitude: null } as Technician;
    expect(withDistances([tech], null)[0].distanceKm).toBeNull();
    expect(withDistances([noPlace], NASR_CITY)[0].distanceKm).toBeNull();
    expect(withDistances([tech], NASR_CITY)[0].distanceKm).toBeCloseTo(3.9, 0);
  });
});
