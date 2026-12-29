import { useState, type FormEvent } from "react";
import { api, errorText } from "../api/client.ts";
import type { Room } from "../api/types.ts";
import PageHeader from "../components/PageHeader.tsx";
import { useApi } from "../hooks/useApi.ts";

type RoomForm = {
  name: string;
  building: string;
  capacity: string;
  description: string;
};

const EMPTY_FORM: RoomForm = {
  name: "",
  building: "",
  capacity: "",
  description: "",
};

function toForm(room: Room): RoomForm {
  return {
    name: room.name,
    building: room.building,
    capacity: String(room.capacity),
    description: room.description ?? "",
  };
}

function toBody(form: RoomForm) {
  return {
    name: form.name,
    building: form.building,
    capacity: Number.parseInt(form.capacity, 10),
    description: form.description.trim() || null,
  };
}

export default function AdminRoomsPage() {
  const {
    data: rooms,
    error: loadError,
    reload,
  } = useApi<Room[]>("/rooms?include_inactive=true");
  // null = adding a new room, number = editing that room
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<RoomForm>(EMPTY_FORM);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  function update(field: keyof RoomForm, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function startEdit(room: Room) {
    setEditingId(room.id);
    setForm(toForm(room));
    setError(null);
    setMessage(null);
  }

  function resetForm() {
    setEditingId(null);
    setForm(EMPTY_FORM);
  }

  async function run(action: () => Promise<unknown>, done: string) {
    setError(null);
    setMessage(null);
    setPending(true);
    try {
      await action();
      setMessage(done);
      return true;
    } catch (err) {
      setError(errorText(err));
      return false;
    } finally {
      setPending(false);
      reload();
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = toBody(form);
    const ok =
      editingId === null
        ? await run(
            () => api<Room>("/rooms", { method: "POST", body }),
            `Added ${body.name}`,
          )
        : await run(
            () => api<Room>(`/rooms/${editingId}`, { method: "PATCH", body }),
            `Saved ${body.name}`,
          );
    if (ok) resetForm();
  }

  async function setActive(room: Room, active: boolean) {
    if (!active && !window.confirm(`Deactivate ${room.name}?`)) return;
    await run(
      () =>
        active
          ? api<Room>(`/rooms/${room.id}`, {
              method: "PATCH",
              body: { is_active: true },
            })
          : api<null>(`/rooms/${room.id}`, { method: "DELETE" }),
      `${room.name} ${active ? "activated" : "deactivated"}`,
    );
  }

  const activeCount = rooms?.filter((room) => room.is_active).length ?? 0;

  return (
    <>
      <PageHeader
        title="Manage rooms"
        subtitle={
          rooms
            ? `${activeCount} active, ${rooms.length - activeCount} inactive`
            : "Add, edit and deactivate rooms."
        }
      />
      {(error ?? loadError) && (
        <p className="error" role="alert">
          {error ?? loadError}
        </p>
      )}
      {message && (
        <p className="success" role="status">
          {message}
        </p>
      )}
      <div className="admin-layout">
        <form className="form panel sticky" onSubmit={handleSubmit}>
          <h2>{editingId === null ? "Add room" : `Edit ${form.name}`}</h2>
          <label>
            Name
            <input
              required
              maxLength={100}
              placeholder="e.g. 204 / A-1"
              value={form.name}
              onChange={(event) => update("name", event.target.value)}
            />
          </label>
          <div className="row">
            <label>
              Building
              <input
                required
                maxLength={100}
                placeholder="A-1"
                value={form.building}
                onChange={(event) => update("building", event.target.value)}
              />
            </label>
            <label>
              Capacity
              <input
                type="number"
                required
                min={1}
                value={form.capacity}
                onChange={(event) => update("capacity", event.target.value)}
              />
            </label>
          </div>
          <label>
            Description
            <textarea
              rows={3}
              value={form.description}
              onChange={(event) => update("description", event.target.value)}
            />
          </label>
          <div className="actions">
            <button type="submit" disabled={pending}>
              {editingId === null ? "Add room" : "Save"}
            </button>
            {editingId !== null && (
              <button type="button" onClick={resetForm}>
                Cancel
              </button>
            )}
          </div>
        </form>

        <div>
          {!rooms && !loadError && <p className="muted">Loading…</p>}
          {rooms && rooms.length === 0 && (
            <p className="muted">No rooms yet.</p>
          )}
          {rooms && rooms.length > 0 && (
            <ul className="rows">
              {rooms.map((room) => (
                <li
                  key={room.id}
                  className={room.is_active ? "row-item" : "row-item inactive"}
                >
                  <div className="row-main">
                    <h3>
                      {room.name}
                      {!room.is_active && (
                        <span className="badge cancelled">Inactive</span>
                      )}
                    </h3>
                    <p className="muted">
                      Building {room.building} · {room.capacity} seats
                    </p>
                    {room.description && (
                      <p className="row-text">{room.description}</p>
                    )}
                  </div>
                  <div className="actions">
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => startEdit(room)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className={room.is_active ? "danger-button" : undefined}
                      disabled={pending}
                      onClick={() => setActive(room, !room.is_active)}
                    >
                      {room.is_active ? "Deactivate" : "Activate"}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  );
}
