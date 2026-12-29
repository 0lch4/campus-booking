from datetime import datetime
from typing import Annotated

from pydantic import BaseModel, ConfigDict, StringConstraints

from app.models import EquipmentCategory

Name = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)
]
InventoryNumber = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=50)
]


class EquipmentCreate(BaseModel):
    name: Name
    category: EquipmentCategory
    inventory_number: InventoryNumber
    location: Name
    description: str | None = None


class EquipmentUpdate(BaseModel):
    # Same rules as RoomUpdate: omitted fields stay, only description takes null
    name: Name = None
    category: EquipmentCategory = None
    inventory_number: InventoryNumber = None
    location: Name = None
    description: str | None = None
    is_active: bool = None


class EquipmentRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    category: EquipmentCategory
    inventory_number: str
    location: str
    description: str | None
    is_active: bool
    created_at: datetime
