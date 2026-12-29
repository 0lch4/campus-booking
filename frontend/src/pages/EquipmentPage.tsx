import { useState } from "react";
import { Link } from "react-router";
import type { Equipment, EquipmentCategory } from "../api/types.ts";
import Icon from "../components/Icon.tsx";
import PageHeader from "../components/PageHeader.tsx";
import { useApi } from "../hooks/useApi.ts";
import { CATEGORIES, category } from "../utils/equipment.ts";

const UNIT = / #(\d+)$/;

/** "Laptop X #03" -> "#03", other names stay as "Book". */
function unitLabel(name: string) {
  return UNIT.exec(name)?.[0].trim() ?? "Book";
}

/** Units of the same model ("Laptop X #01", "#02"...) in one group. */
function groupByModel(items: Equipment[]): [string, Equipment[]][] {
  const groups = new Map<string, Equipment[]>();
  for (const item of items) {
    const model = item.name.replace(UNIT, "");
    groups.set(model, [...(groups.get(model) ?? []), item]);
  }
  return [...groups];
}

export default function EquipmentPage() {
  const [picked, setPicked] = useState<EquipmentCategory | null>(null);
  const [search, setSearch] = useState("");
  const { data: items, error, loading } = useApi<Equipment[]>("/equipment");

  const query = search.trim().toLowerCase();
  const matching = items?.filter((item) =>
    [item.name, item.location, item.inventory_number, item.description ?? ""]
      .join(" ")
      .toLowerCase()
      .includes(query),
  );
  const shown = matching?.filter(
    (item) => picked === null || item.category === picked,
  );
  // Only categories that have items, with counts after the search
  const counts = new Map<EquipmentCategory, number>();
  for (const item of matching ?? []) {
    counts.set(item.category, (counts.get(item.category) ?? 0) + 1);
  }

  return (
    <>
      <PageHeader
        title="Equipment"
        subtitle="Laptops, projectors, cameras and more, booked like rooms."
      />
      <div className="toolbar">
        <label className="search">
          <Icon name="search" />
          <span className="sr-only">Search</span>
          <input
            type="search"
            placeholder="Search by name, place or inventory number"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
      </div>
      <div className="chips" role="group" aria-label="Category">
        <button
          type="button"
          aria-pressed={picked === null}
          onClick={() => setPicked(null)}
        >
          All
          <span className="count">{matching?.length ?? 0}</span>
        </button>
        {CATEGORIES.filter((cat) => counts.has(cat.value)).map((cat) => (
          <button
            key={cat.value}
            type="button"
            aria-pressed={picked === cat.value}
            onClick={() => setPicked(cat.value)}
          >
            <Icon name={cat.icon} size={16} />
            {cat.label}
            <span className="count">{counts.get(cat.value)}</span>
          </button>
        ))}
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {loading && !items && <p className="muted">Loading…</p>}
      {shown && shown.length === 0 && (
        <div className="empty">
          <Icon name="box" size={28} />
          <p>No equipment matches.</p>
        </div>
      )}
      {shown && shown.length > 0 && (
        <ul className="cards">
          {groupByModel(shown).map(([model, units]) => {
            const first = units[0];
            const cat = category(first.category);
            return (
              <li key={model} className="card tile">
                <div className="tile-head">
                  <span className={`tile-icon cat-${first.category}`}>
                    <Icon name={cat.icon} size={22} />
                  </span>
                  <span className="chip">
                    {units.length > 1 ? `${units.length} units` : cat.label}
                  </span>
                </div>
                <h3>{model}</h3>
                <p className="muted tile-meta">
                  <Icon name="pin" size={14} />
                  {first.location}
                </p>
                {first.description && (
                  <p className="tile-text">{first.description}</p>
                )}
                {units.length > 1 ? (
                  <div className="units" aria-label={`${model} units`}>
                    {units.map((unit) => (
                      <Link
                        key={unit.id}
                        to={`/equipment/${unit.id}`}
                        title={unit.inventory_number}
                      >
                        {unitLabel(unit.name)}
                      </Link>
                    ))}
                  </div>
                ) : (
                  <Link to={`/equipment/${first.id}`} className="button">
                    Book
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
