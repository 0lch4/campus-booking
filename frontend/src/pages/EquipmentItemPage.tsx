import { Link, useParams } from "react-router";
import type { Equipment } from "../api/types.ts";
import BookingPanel from "../components/BookingPanel.tsx";
import Icon from "../components/Icon.tsx";
import { useApi } from "../hooks/useApi.ts";
import { category } from "../utils/equipment.ts";

export default function EquipmentItemPage() {
  const { itemId = "" } = useParams();
  const validId = /^\d+$/.test(itemId);
  const item = useApi<Equipment>(validId ? `/equipment/${itemId}` : null);

  if (!validId) return <p>Equipment not found.</p>;

  const cat = item.data ? category(item.data.category) : null;

  return (
    <>
      <p className="back">
        <Link to="/equipment">
          <Icon name="left" size={16} />
          All equipment
        </Link>
      </p>
      {item.error && (
        <p className="error" role="alert">
          {item.error}
        </p>
      )}
      {item.loading && <p className="muted">Loading…</p>}
      {item.data && cat && (
        <>
          <div className="hero hero-equipment">
            <div className="hero-title">
              <span className="hero-icon">
                <Icon name={cat.icon} size={28} />
              </span>
              <div>
                <h1>{item.data.name}</h1>
                {item.data.description && <p>{item.data.description}</p>}
              </div>
            </div>
            <div className="hero-stats">
              <span className="stat">
                <Icon name={cat.icon} />
                {cat.label}
              </span>
              <span className="stat">
                <Icon name="pin" />
                {item.data.location}
              </span>
              <span className="stat">
                <Icon name="tag" />
                {item.data.inventory_number}
              </span>
            </div>
          </div>
          {item.data.is_active ? (
            <BookingPanel
              kind="equipment"
              itemId={item.data.id}
              titlePlaceholder="e.g. Nagranie wykładu"
            />
          ) : (
            <p className="notice">This item is not available for booking.</p>
          )}
        </>
      )}
    </>
  );
}
