import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Barber = {
  id: string;
  name: string;
  phone: string | null;
  active: boolean;
  created_at: string;
};

export type Plan = {
  id: string;
  name: string;
  price: number;
  description: string | null;
  created_at: string;
};

export type Client = {
  id: string;
  name: string;
  whatsapp: string;
  plan_id: string | null;
  barber_id: string | null;
  active: boolean;
  created_at: string;
  plan?: Plan;
  barber?: Barber;
};

export type Appointment = {
  id: string;
  client_id: string;
  barber_id: string;
  appointment_date: string;
  service_type: string;
  notes: string | null;
  status: 'scheduled' | 'completed' | 'cancelled';
  created_at: string;
  client?: Client;
  barber?: Barber;
};
