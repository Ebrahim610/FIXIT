import { Technician } from '@/models/entities/Technician';
import { searchTechnicians } from '@/models/rules/technicianSearch';

const tech = (over: Partial<Technician>): Technician => ({
  id: 'x', name: 'Name', services: [], rating: 4, reviews: 0, priceFrom: 100, distanceKm: null,
  latitude: null, longitude: null, available: true, verified: true, experienceYears: 1,
  jobsDone: 1, area: '', about: '', ...over,
});

const list = [
  tech({ id: 'a', name: 'Mahmoud Hassan', services: ['Plumbing'], rating: 4.8, distanceKm: 3 }),
  tech({ id: 'b', name: 'Karim Adel', services: ['Electrical'], rating: 4.2, distanceKm: 1, available: false }),
  tech({ id: 'c', name: 'Salma Reda', services: ['Cleaning'], rating: 4.7, distanceKm: null }),
];
const none = { search: '', category: '', onlyAvailable: false, topRated: false };

describe('searchTechnicians', () => {
  it('finds by name or service, ignoring capitals', () => {
    expect(searchTechnicians(list, { ...none, search: 'salma' }).map((t) => t.id)).toEqual(['c']);
    expect(searchTechnicians(list, { ...none, search: 'PLUMB' }).map((t) => t.id)).toEqual(['a']);
  });

  it('filters by category, availability and rating', () => {
    expect(searchTechnicians(list, { ...none, category: 'Electrical' }).map((t) => t.id)).toEqual(['b']);
    expect(searchTechnicians(list, { ...none, onlyAvailable: true }).map((t) => t.id)).not.toContain('b');
    expect(searchTechnicians(list, { ...none, topRated: true }).map((t) => t.id)).toEqual(['a', 'c']);
  });

  it('puts the nearest first, and technicians with no distance last by rating', () => {
    expect(searchTechnicians(list, none).map((t) => t.id)).toEqual(['b', 'a', 'c']);
  });

  it('returns an empty list when nothing matches', () => {
    expect(searchTechnicians(list, { ...none, search: 'carpenter' })).toEqual([]);
  });
});
