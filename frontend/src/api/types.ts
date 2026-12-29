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

export type EquipmentCategory =
  | "laptop"
  | "projector"
  | "camera"
  | "audio"
  | "vr"
  | "3d_printer"
  | "electronics"
  | "measurement"
  | "other";

export type Equipment = {
  id: number;
  name: string;
  category: EquipmentCategory;
  inventory_number: string;
  location: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
};

/** A booking is for a room or for an item, the other id is null. */
export type Booking = {
  id: number;
  room_id: number | null;
  equipment_id: number | null;
  user_id: number;
  title: string;
  starts_at: string;
  ends_at: string;
  status: "active" | "cancelled";
  created_at: string;
};
