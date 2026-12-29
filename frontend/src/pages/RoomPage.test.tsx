import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { mockApi, requests } from "../test/mockApi.ts";
import { booking, renderApp, room, user } from "../test/renderApp.tsx";
import { dayRange, todayDate } from "../utils/time.ts";

function roomRoutes() {
  const query = new URLSearchParams(dayRange(todayDate()));
  return {
    "GET /auth/me": { body: user },
    "GET /rooms/1": { body: room },
    [`GET /rooms/1/bookings?${query}`]: { body: [] },
  };
}

describe("RoomPage", () => {
  it("doesn't send a booking that ends before it starts", async () => {
    const fetchMock = mockApi(roomRoutes());
    renderApp("/rooms/1");

    await userEvent.type(await screen.findByLabelText("Title"), "Lab");
    const end = screen.getByLabelText("End");
    await userEvent.clear(end);
    await userEvent.type(end, "08:00");
    await userEvent.click(screen.getByRole("button", { name: "Book" }));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "End time must be after start time",
    );
    expect(requests(fetchMock)).not.toContain("POST /bookings");
  });

  it("books the room", async () => {
    let sent: unknown;
    mockApi({
      ...roomRoutes(),
      "POST /bookings": (body) => {
        sent = body;
        return { status: 201, body: booking() };
      },
    });
    renderApp("/rooms/1");

    await userEvent.type(await screen.findByLabelText("Title"), "Lab");
    await userEvent.click(screen.getByRole("button", { name: "Book" }));

    expect(await screen.findByRole("status")).toHaveTextContent("Booked");
    expect(sent).toMatchObject({ room_id: 1, title: "Lab" });
  });

  it("shows the conflict from the API", async () => {
    mockApi({
      ...roomRoutes(),
      "POST /bookings": {
        status: 409,
        body: { detail: "Room already booked for this time" },
      },
    });
    renderApp("/rooms/1");

    await userEvent.type(await screen.findByLabelText("Title"), "Lab");
    await userEvent.click(screen.getByRole("button", { name: "Book" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Room already booked for this time",
    );
  });

  it("doesn't allow booking an inactive room", async () => {
    mockApi({
      "GET /auth/me": { body: user },
      "GET /rooms/1": { body: { ...room, is_active: false } },
    });
    renderApp("/rooms/1");

    expect(
      await screen.findByText("This room is not available for booking."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Book" })).toBeNull();
  });
});
