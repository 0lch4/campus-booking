import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { mockApi } from "../test/mockApi.ts";
import { renderApp, room, user } from "../test/renderApp.tsx";

describe("LoginPage", () => {
  it("sends guests to login", async () => {
    mockApi({});
    renderApp("/my-bookings", { loggedIn: false });

    expect(
      await screen.findByRole("heading", { name: "Log in" }),
    ).toBeInTheDocument();
  });

  it("logs in and goes back to the page from before", async () => {
    mockApi({
      "POST /auth/login": { body: { access_token: "new-token" } },
      "GET /auth/me": { body: user },
      "GET /bookings/me?upcoming=true": { body: [] },
      "GET /rooms": { body: [room] },
    });
    renderApp("/my-bookings", { loggedIn: false });

    await userEvent.type(await screen.findByLabelText("Email"), user.email);
    await userEvent.type(screen.getByLabelText("Password"), "password123");
    await userEvent.click(screen.getByRole("button", { name: "Log in" }));

    expect(
      await screen.findByRole("heading", { name: "My bookings" }),
    ).toBeInTheDocument();
    expect(screen.getByText(user.full_name)).toBeInTheDocument();
    expect(localStorage.getItem("token")).toBe("new-token");
  });

  it("shows the error for a wrong password", async () => {
    mockApi({
      "POST /auth/login": {
        status: 401,
        body: { detail: "Invalid email or password" },
      },
    });
    renderApp("/login", { loggedIn: false });

    await userEvent.type(await screen.findByLabelText("Email"), user.email);
    await userEvent.type(screen.getByLabelText("Password"), "wrong-pass");
    await userEvent.click(screen.getByRole("button", { name: "Log in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Invalid email or password",
    );
    expect(localStorage.getItem("token")).toBeNull();
  });
});
