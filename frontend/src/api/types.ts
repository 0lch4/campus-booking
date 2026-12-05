export type User = {
  id: number;
  email: string;
  full_name: string;
  role: "user" | "admin";
  created_at: string;
};
