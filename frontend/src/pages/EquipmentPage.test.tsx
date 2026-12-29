import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { mockApi, requests } from "../test/mockApi.ts";
import { booking, item, renderApp, user } from "../test/renderApp.tsx";
import { dayRange, todayDate } from "../utils/time.ts";

const projector = {
  ...item,
  id: 8,
  name: "Projektor Epson EB-L210W #02",
  category: "projector" as const,
  inventory_number: "W4N/2023/0302",
  location: "A-1, room 204",
};

describe("EquipmentPage", () => {
  it("filters by category", async () => {
    mockApi({
      "GET /auth/me": { body: user },
      "GET /equipment": { body: [item, projector] },
    });
    renderApp("/equipment");

    expect(await screen.findByText(item.name)).toBeInTheDocument();
    expect(screen.getByText(projector.name)).toBeInTheDocument();

    const chips = screen.getByRole("group", { name: "Category" });
    await userEvent.click(
      within(chips).getByRole("button", { name: /Projectors/ }),
    );

    expect(screen.queryByText(item.name)).not.toBeInTheDocument();
    expect(screen.getByText(projector.name)).toBeInTheDocument();
  });

  it("searches by inventory number", async () => {
    mockApi({
      "GET /auth/me": { body: user },
      "GET /equipment": { body: [item, projector] },
    });
    renderApp("/equipment");

    await userEvent.type(await screen.findByLabelText("Search"), "0302");

    expect(screen.queryByText(item.name)).not.toBeInTheDocument();
    expect(screen.getByText(projector.name)).toBeInTheDocument();
  });
});

describe("EquipmentItemPage", () => {
  it("books the item", async () => {
    let sent: unknown;
    const query = new URLSearchParams(dayRange(todayDate()));
    const fetchMock = mockApi({
      "GET /auth/me": { body: user },
      "GET /equipment/7": { body: item },
      [`GET /equipment/7/bookings?${query}`]: { body: [] },
      "POST /bookings": (body) => {
        sent = body;
        return {
          status: 201,
          body: booking({ room_id: null, equipment_id: 7 }),
        };
      },
    });
    renderApp("/equipment/7");

    expect(
      await screen.findByRole("heading", { name: item.name }),
    ).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText("Title"), "Prezentacja");
    await userEvent.click(screen.getByRole("button", { name: "Book" }));

    expect(await screen.findByRole("status")).toHaveTextContent("Booked");
    expect(sent).toMatchObject({ equipment_id: 7, title: "Prezentacja" });
    expect(sent).not.toHaveProperty("room_id");
    expect(requests(fetchMock)).toContain("POST /bookings");
  });
});
