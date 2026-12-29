import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { mockApi, requests } from "../test/mockApi.ts";
import { booking, item, renderApp, room, user } from "../test/renderApp.tsx";

describe("MyBookingsPage", () => {
  it("cancels a booking after confirm", async () => {
    let cancelled = false;
    const fetchMock = mockApi({
      "GET /auth/me": { body: user },
      "GET /rooms": { body: [room] },
      "GET /equipment": { body: [item] },
      "GET /bookings/me?upcoming=true": () => ({
        body: cancelled ? [] : [booking()],
      }),
      "POST /bookings/1/cancel": () => {
        cancelled = true;
        return { body: booking({ status: "cancelled" }) };
      },
    });
    vi.stubGlobal(
      "confirm",
      vi.fn(() => true),
    );
    renderApp("/my-bookings");

    expect(
      await screen.findByRole("link", { name: "A-101" }),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(await screen.findByRole("status")).toHaveTextContent(
      'Cancelled "Lab"',
    );
    expect(await screen.findByText(/No upcoming bookings/)).toBeInTheDocument();
    expect(requests(fetchMock)).toContain("POST /bookings/1/cancel");
  });

  it("keeps the booking when confirm is dismissed", async () => {
    const fetchMock = mockApi({
      "GET /auth/me": { body: user },
      "GET /rooms": { body: [room] },
      "GET /equipment": { body: [item] },
      "GET /bookings/me?upcoming=true": { body: [booking()] },
    });
    vi.stubGlobal(
      "confirm",
      vi.fn(() => false),
    );
    renderApp("/my-bookings");

    await userEvent.click(
      await screen.findByRole("button", { name: "Cancel" }),
    );

    expect(requests(fetchMock)).not.toContain("POST /bookings/1/cancel");
  });

  it("shows past and cancelled under All", async () => {
    mockApi({
      "GET /auth/me": { body: user },
      "GET /rooms": { body: [room] },
      "GET /equipment": { body: [item] },
      "GET /bookings/me?upcoming=true": { body: [] },
      "GET /bookings/me": {
        body: [
          booking({
            id: 1,
            title: "Old",
            ends_at: "2020-01-01T10:00:00Z",
            starts_at: "2020-01-01T09:00:00Z",
          }),
          booking({ id: 2, title: "Dropped", status: "cancelled" }),
        ],
      },
    });
    renderApp("/my-bookings");

    await userEvent.click(await screen.findByRole("button", { name: "All" }));

    expect(await screen.findByText("Past")).toBeInTheDocument();
    expect(screen.getByText("Cancelled")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Cancel" })).toBeNull();
  });

  it("shows equipment bookings with the item name", async () => {
    mockApi({
      "GET /auth/me": { body: user },
      "GET /rooms": { body: [room] },
      "GET /equipment": { body: [item] },
      "GET /bookings/me?upcoming=true": {
        body: [booking({ room_id: null, equipment_id: 7 })],
      },
    });
    renderApp("/my-bookings");

    expect(
      await screen.findByRole("link", { name: item.name }),
    ).toHaveAttribute("href", "/equipment/7");
  });
});
