// MODEL (entity): the signed-in user, read from the Supabase "profiles" table.
export type Role = 'customer' | 'technician' | 'admin';

export type Profile = {
  id: string;
  fullName: string;
  phone: string | null;
  role: Role;
};

// What the Sign up form sends to Supabase.
export type SignUpInput = {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  role: 'customer' | 'technician';
};
