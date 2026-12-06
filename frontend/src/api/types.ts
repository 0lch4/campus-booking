export type User = {
  id: number;
  email: string;
  full_name: string;
  role: "user" | "admin";
  created_at: string;
};

export type Room = {
  id: number;
  name: string;
  building: string;
  capacity: number;
  description: string | null;
  is_active: boolean;
  created_at: string;
};

export type Booking = {
  id: number;
  room_id: number;
  user_id: number;
  title: string;
  starts_at: string;
  ends_at: string;
  status: "active" | "cancelled";
  created_at: string;
};
