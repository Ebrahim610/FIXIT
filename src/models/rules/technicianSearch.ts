// MODEL (rule): search, filter and sort technicians. Pure function, so it can be unit tested.
import { Technician } from '@/models/entities/Technician';

export type TechnicianFilters = {
  search: string;
  category: string; // '' = all services
  onlyAvailable: boolean;
  topRated: boolean; // rating 4.5 or more
};

export const TOP_RATING = 4.5;

export function searchTechnicians(list: Technician[], filters: TechnicianFilters): Technician[] {
  const text = filters.search.trim().toLowerCase();

  return list
    .filter((t) => {
      const matchesText =
        text === '' ||
        t.name.toLowerCase().includes(text) ||
        t.services.some((s) => s.toLowerCase().includes(text));
      const matchesCategory = filters.category === '' || t.services.includes(filters.category);
      const matchesAvailable = !filters.onlyAvailable || t.available;
      const matchesRating = !filters.topRated || t.rating >= TOP_RATING;
      return matchesText && matchesCategory && matchesAvailable && matchesRating;
    })
    .sort(byNearestThenRating);
}

// Nearest first when the distance is known; otherwise (or on a tie) the best rated first.
function byNearestThenRating(a: Technician, b: Technician) {
  if (a.distanceKm !== null && b.distanceKm !== null && a.distanceKm !== b.distanceKm) {
    return a.distanceKm - b.distanceKm;
  }
  if (a.distanceKm !== null && b.distanceKm === null) return -1;
  if (a.distanceKm === null && b.distanceKm !== null) return 1;
  return b.rating - a.rating;
}
