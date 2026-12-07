// MODEL entity: a customer's review of a finished job, and the technician's reply.
export type Review = {
  id: string;
  requestId: string;
  technicianId: string;
  customerName: string;
  rating: number; // 1 to 5
  tags: string[];
  comment: string | null;
  reply: string | null;
  createdAt: string; // ISO date
};

// What the customer sends. The database fills in the id, the customer and the date.
export type NewReview = {
  requestId: string;
  technicianId: string;
  rating: number;
  tags: string[];
  comment: string | null;
};

// The "What went well?" choices on the Review screen.
export const REVIEW_TAGS = ['On time', 'Friendly', 'Clean work', 'Fair price', 'Good communication'];
