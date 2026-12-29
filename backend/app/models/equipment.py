import enum
from datetime import datetime

from sqlalchemy import DateTime, Enum, String, Text, func, true
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class EquipmentCategory(enum.StrEnum):
    LAPTOP = "laptop"
    PROJECTOR = "projector"
    CAMERA = "camera"
    AUDIO = "audio"
    VR = "vr"
    PRINTER_3D = "3d_printer"
    ELECTRONICS = "electronics"
    MEASUREMENT = "measurement"
    OTHER = "other"


class Equipment(Base):
    """One physical item, booked the same way as a room."""

    __tablename__ = "equipment"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(100), unique=True)
    category: Mapped[EquipmentCategory] = mapped_column(
        Enum(
            EquipmentCategory,
            name="equipment_category",
            values_callable=lambda categories: [c.value for c in categories],
        )
    )
    inventory_number: Mapped[str] = mapped_column(String(50), unique=True)
    # Where to pick the item up, e.g. "C-16, room L2.7"
    location: Mapped[str] = mapped_column(String(100))
    description: Mapped[str | None] = mapped_column(Text)
    is_active: Mapped[bool] = mapped_column(server_default=true())
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
