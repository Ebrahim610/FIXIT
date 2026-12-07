import { CAIRO, regionFor } from '@/models/rules/mapRegion';

describe('regionFor', () => {
  it('shows Cairo when there is nothing to show', () => {
    expect(regionFor([])).toMatchObject(CAIRO);
  });

  it('centres on a single point with the closest zoom', () => {
    expect(regionFor([{ latitude: 30, longitude: 31 }])).toEqual({
      latitude: 30, longitude: 31, latitudeDelta: 0.02, longitudeDelta: 0.02,
    });
  });

  it('fits every point, with space around them', () => {
    const r = regionFor([{ latitude: 30.0, longitude: 31.2 }, { latitude: 30.2, longitude: 31.4 }]);
    expect(r.latitude).toBeCloseTo(30.1);
    expect(r.longitude).toBeCloseTo(31.3);
    expect(r.latitudeDelta).toBeGreaterThan(0.2);
    expect(r.longitudeDelta).toBeGreaterThan(0.2);
  });
});
