export type Review = {
  id: string;
  technicianId: string;
  author: string;
  rating: number;
  comment: string;
  reply?: string;
};
