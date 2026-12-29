import { describe, expect, it, vi } from "vitest";
import { mockApi } from "../test/mockApi.ts";
import { ApiError, api, errorText, setUnauthorizedHandler } from "./client.ts";

describe("api client", () => {
  it("sends the token and JSON body", async () => {
    localStorage.setItem("token", "abc");
    const fetchMock = mockApi({ "POST /rooms": { status: 201, body: {} } });

    await api("/rooms", { method: "POST", body: { name: "A" } });

    const [, init] = fetchMock.mock.calls[0];
    expect(init?.headers).toEqual({
      Authorization: "Bearer abc",
      "Content-Type": "application/json",
    });
    expect(init?.body).toBe('{"name":"A"}');
  });

  it("uses the detail string as error message", async () => {
    mockApi({
      "GET /rooms/9": { status: 404, body: { detail: "Room not found" } },
    });

    const error = await api("/rooms/9").catch((err: unknown) => err);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(404);
    expect(errorText(error)).toBe("Room not found");
  });

  it("joins validation errors with field names", async () => {
    mockApi({
      "POST /bookings": {
        status: 422,
        body: {
          detail: [
            { loc: ["body", "title"], msg: "Field required" },
            {
              loc: ["body"],
              msg: "Value error, ends_at must be after starts_at",
            },
          ],
        },
      },
    });

    const error = await api("/bookings", { method: "POST", body: {} }).catch(
      (err: unknown) => err,
    );
    expect(errorText(error)).toBe(
      "title: Field required\nends_at must be after starts_at",
    );
  });

  it("calls the unauthorized handler on 401 with a token", async () => {
    localStorage.setItem("token", "expired");
    mockApi({
      "GET /auth/me": { status: 401, body: { detail: "Not authenticated" } },
    });
    const handler = vi.fn();
    setUnauthorizedHandler(handler);

    await expect(api("/auth/me")).rejects.toThrow("Not authenticated");
    expect(handler).toHaveBeenCalledOnce();
    setUnauthorizedHandler(null);
  });

  it("shows a server message when fetch fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("offline")));

    const error = await api("/rooms").catch((err: unknown) => err);
    expect(errorText(error)).toBe("Can't reach the server");
  });
});
