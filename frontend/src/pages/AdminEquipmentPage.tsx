import { useState, type FormEvent } from "react";
import { api, errorText } from "../api/client.ts";
import type { Equipment, EquipmentCategory } from "../api/types.ts";
import Icon from "../components/Icon.tsx";
import PageHeader from "../components/PageHeader.tsx";
import { useApi } from "../hooks/useApi.ts";
import { CATEGORIES, category } from "../utils/equipment.ts";

type ItemForm = {
  name: string;
  category: EquipmentCategory;
  inventory_number: string;
  location: string;
  description: string;
};

const EMPTY_FORM: ItemForm = {
  name: "",
  category: "laptop",
  inventory_number: "",
  location: "",
  description: "",
};

function toForm(item: Equipment): ItemForm {
  return {
    name: item.name,
    category: item.category,
    inventory_number: item.inventory_number,
    location: item.location,
    description: item.description ?? "",
  };
}

export default function AdminEquipmentPage() {
  const {
    data: items,
    error: loadError,
    reload,
  } = useApi<Equipment[]>("/equipment?include_inactive=true");
  // null = adding a new item, number = editing that item
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<ItemForm>(EMPTY_FORM);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  function update<K extends keyof ItemForm>(field: K, value: ItemForm[K]) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function startEdit(item: Equipment) {
    setEditingId(item.id);
    setForm(toForm(item));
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
    const body = { ...form, description: form.description.trim() || null };
    const ok =
      editingId === null
        ? await run(
            () => api<Equipment>("/equipment", { method: "POST", body }),
            `Added ${body.name}`,
          )
        : await run(
            () =>
              api<Equipment>(`/equipment/${editingId}`, {
                method: "PATCH",
                body,
              }),
            `Saved ${body.name}`,
          );
    if (ok) resetForm();
  }

  async function setActive(item: Equipment, active: boolean) {
    if (!active && !window.confirm(`Deactivate ${item.name}?`)) return;
    await run(
      () =>
        active
          ? api<Equipment>(`/equipment/${item.id}`, {
              method: "PATCH",
              body: { is_active: true },
            })
          : api<null>(`/equipment/${item.id}`, { method: "DELETE" }),
      `${item.name} ${active ? "activated" : "deactivated"}`,
    );
  }

  const activeCount = items?.filter((item) => item.is_active).length ?? 0;

  return (
    <>
      <PageHeader
        title="Manage equipment"
        subtitle={
          items
            ? `${activeCount} active, ${items.length - activeCount} inactive`
            : "Add, edit and deactivate equipment."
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
          <h2>{editingId === null ? "Add item" : `Edit ${form.name}`}</h2>
          <label>
            Name
            <input
              required
              maxLength={100}
              placeholder="e.g. Laptop Dell Latitude 5440 #04"
              value={form.name}
              onChange={(event) => update("name", event.target.value)}
            />
          </label>
          <div className="row">
            <label>
              Category
              <select
                value={form.category}
                onChange={(event) =>
                  update("category", event.target.value as EquipmentCategory)
                }
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat.value} value={cat.value}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Inventory no.
              <input
                required
                maxLength={50}
                placeholder="W4N/2024/0123"
                value={form.inventory_number}
                onChange={(event) =>
                  update("inventory_number", event.target.value)
                }
              />
            </label>
          </div>
          <label>
            Pick-up place
            <input
              required
              maxLength={100}
              placeholder="e.g. C-16, room 101"
              value={form.location}
              onChange={(event) => update("location", event.target.value)}
            />
          </label>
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
              {editingId === null ? "Add item" : "Save"}
            </button>
            {editingId !== null && (
              <button type="button" onClick={resetForm}>
                Cancel
              </button>
            )}
          </div>
        </form>

        <div>
          {!items && !loadError && <p className="muted">Loading…</p>}
          {items && items.length === 0 && (
            <p className="muted">No equipment yet.</p>
          )}
          {items && items.length > 0 && (
            <ul className="rows">
              {items.map((item) => {
                const cat = category(item.category);
                return (
                  <li
                    key={item.id}
                    className={
                      item.is_active ? "row-item" : "row-item inactive"
                    }
                  >
                    <span className={`tile-icon cat-${item.category}`}>
                      <Icon name={cat.icon} size={20} />
                    </span>
                    <div className="row-main">
                      <h3>
                        {item.name}
                        {!item.is_active && (
                          <span className="badge cancelled">Inactive</span>
                        )}
                      </h3>
                      <p className="muted">
                        {cat.label} · {item.location} · {item.inventory_number}
                      </p>
                    </div>
                    <div className="actions">
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() => startEdit(item)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className={item.is_active ? "danger-button" : undefined}
                        disabled={pending}
                        onClick={() => setActive(item, !item.is_active)}
                      >
                        {item.is_active ? "Deactivate" : "Activate"}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </>
  );
}
