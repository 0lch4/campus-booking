import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import type { Booking, Equipment, Room, User } from "../api/types.ts";
import App from "../App.tsx";
import AuthProvider from "../auth/AuthProvider.tsx";

export const user: User = {
  id: 1,
  email: "user@test.com",
  full_name: "Test User",
  role: "user",
  created_at: "2026-01-01T00:00:00Z",
};

export const room: Room = {
  id: 1,
  name: "A-101",
  building: "A",
  capacity: 20,
  description: "Projector",
  is_active: true,
  created_at: "2026-01-01T00:00:00Z",
};

export const item: Equipment = {
  id: 7,
  name: "Laptop Dell Latitude 5440 #01",
  category: "laptop",
  inventory_number: "W4N/2024/0101",
  location: "C-16, room 101",
  description: "i5, 16 GB RAM",
  is_active: true,
  created_at: "2026-01-01T00:00:00Z",
};

export function booking(overrides: Partial<Booking> = {}): Booking {
  return {
    id: 1,
    room_id: 1,
    equipment_id: null,
    user_id: 1,
    title: "Lab",
    starts_at: "2099-01-01T09:00:00Z",
    ends_at: "2099-01-01T10:00:00Z",
    status: "active",
    created_at: "2026-01-01T00:00:00Z",
    ...overrides,
  };
}

/** Renders the whole app at `path`, logged in when `loggedIn` is true. */
export function renderApp(path: string, { loggedIn = true } = {}) {
  if (loggedIn) localStorage.setItem("token", "test-token");
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  );
}
