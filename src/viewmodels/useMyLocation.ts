// VIEWMODEL helper: where the technician is now, for "3.2 km away" on their jobs.
// null while it is being read, or when location is refused (then no distance is shown).
import { useEffect, useState } from 'react';
import { GeoPoint } from '@/models/entities/ServiceRequest';
import { getCurrentLocation } from '@/models/services/location';

export function useMyLocation() {
  const [here, setHere] = useState<GeoPoint | null>(null);

  useEffect(() => {
    let active = true; // the screen may close before the GPS answers
    getCurrentLocation()
      .then((point) => {
        if (active) setHere(point);
      })
      .catch(() => {}); // refused or no GPS: the jobs show no distance
    return () => {
      active = false;
    };
  }, []);

  return here;
}
