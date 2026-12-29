import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { mockApi } from "../test/mockApi.ts";
import { renderApp, room, user } from "../test/renderApp.tsx";

describe("RoomsPage", () => {
  it("lists rooms", async () => {
    mockApi({ "GET /auth/me": { body: user }, "GET /rooms": { body: [room] } });
    renderApp("/");

    expect(
      await screen.findByRole("heading", { name: "A-101" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Building A · 20 seats")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Book" })).toHaveAttribute(
      "href",
      "/rooms/1",
    );
  });

  it("filters by capacity", async () => {
    mockApi({
      "GET /auth/me": { body: user },
      "GET /rooms": { body: [room] },
      "GET /rooms?min_capacity=50": { body: [] },
    });
    renderApp("/");

    await screen.findByRole("heading", { name: "A-101" });
    await userEvent.type(screen.getByLabelText("Min. capacity"), "50");

    expect(await screen.findByText("No rooms match.")).toBeInTheDocument();
  });
});
