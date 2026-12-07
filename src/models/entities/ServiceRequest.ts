// MODEL entity: the shape of a service request.

export type RequestStatus = 'pending' | 'accepted' | 'on_the_way' | 'in_progress' | 'completed' | 'cancelled';

export type Estimate = {
  price: number;
  hours: number;
  decision: 'waiting' | 'approved' | 'declined';
};

export type GeoPoint = {
  latitude: number;
  longitude: number;
};

export type ServiceRequest = {
  id: string;
  mine: boolean; // true = created by the logged in customer
  service: string;
  description: string;
  photos: number; // how many photos (kept for the screens that only show a count)
  photoUrls: string[]; // the photos in Supabase Storage
  address: string;
  location: GeoPoint | null; 
  date: string;
  time: string;
  status: RequestStatus;
  technicianId: string | null;
  technicianName: string | null;
  customerName: string;
  estimate?: Estimate;
  disputed: boolean;
  disputeReason?: string;
  disputeDetails?: string;
  disputeOutcome?: string; // written by the admin when the report is closed (E12)
  reviewed: boolean;
  rejectedReason?: string;
  updatedAt: string; // ISO date, the last change wins when two phones change the same request
};
