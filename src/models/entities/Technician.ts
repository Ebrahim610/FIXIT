export type Technician = {
  id: string;
  name: string;
  services: string[];
  rating: number;
  reviews: number;
  priceFrom: number; // EGP
  distanceKm: number;
  available: boolean;
  verified: boolean; // approved by an admin (prototype only)
  experienceYears: number;
  jobsDone: number;
  area: string;
  about: string;
};
