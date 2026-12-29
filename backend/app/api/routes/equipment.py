from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Path, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.booking_range import RangeFrom, RangeTo, active_bookings_in_range
from app.api.deps import CurrentUser, DbSession, get_current_user, require_admin
from app.models import Booking, Equipment, EquipmentCategory, UserRole
from app.schemas.booking import BookingRead
from app.schemas.equipment import EquipmentCreate, EquipmentRead, EquipmentUpdate
from app.schemas.room import INT32_MAX

# Same access rules as rooms: reading for any user, changes for admins
router = APIRouter(
    prefix="/equipment", tags=["equipment"], dependencies=[Depends(get_current_user)]
)
admin_only = [Depends(require_admin)]

EquipmentId = Annotated[int, Path(ge=1, le=INT32_MAX)]


async def get_item_or_404(db: AsyncSession, item_id: int) -> Equipment:
    item = await db.get(Equipment, item_id)
    if item is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Equipment not found")
    return item


async def commit_or_409(db: AsyncSession) -> None:
    try:
        await db.commit()
    except IntegrityError as exc:
        await db.rollback()
        raise HTTPException(
            status.HTTP_409_CONFLICT, "Name or inventory number already taken"
        ) from exc


@router.get("", response_model=list[EquipmentRead])
async def list_equipment(
    db: DbSession,
    user: CurrentUser,
    category: EquipmentCategory | None = None,
    include_inactive: bool = False,
) -> list[Equipment]:
    query = select(Equipment).order_by(Equipment.category, Equipment.name)
    if include_inactive:
        if user.role != UserRole.ADMIN:
            raise HTTPException(status.HTTP_403_FORBIDDEN, "Admin role required")
    else:
        query = query.where(Equipment.is_active)
    if category is not None:
        query = query.where(Equipment.category == category)
    return list(await db.scalars(query))


@router.get("/{item_id}", response_model=EquipmentRead)
async def get_equipment(item_id: EquipmentId, db: DbSession) -> Equipment:
    return await get_item_or_404(db, item_id)


@router.get("/{item_id}/bookings", response_model=list[BookingRead])
async def equipment_bookings(
    item_id: EquipmentId, range_from: RangeFrom, range_to: RangeTo, db: DbSession
) -> list[Booking]:
    await get_item_or_404(db, item_id)
    return await active_bookings_in_range(
        db, Booking.equipment_id, item_id, range_from, range_to
    )


@router.post(
    "",
    response_model=EquipmentRead,
    status_code=status.HTTP_201_CREATED,
    dependencies=admin_only,
)
async def create_equipment(data: EquipmentCreate, db: DbSession) -> Equipment:
    item = Equipment(**data.model_dump())
    db.add(item)
    await commit_or_409(db)
    await db.refresh(item)
    return item


@router.patch("/{item_id}", response_model=EquipmentRead, dependencies=admin_only)
async def update_equipment(
    item_id: EquipmentId, data: EquipmentUpdate, db: DbSession
) -> Equipment:
    item = await get_item_or_404(db, item_id)
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(item, field, value)
    await commit_or_409(db)
    await db.refresh(item)
    return item


@router.delete(
    "/{item_id}", status_code=status.HTTP_204_NO_CONTENT, dependencies=admin_only
)
async def deactivate_equipment(item_id: EquipmentId, db: DbSession) -> None:
    item = await get_item_or_404(db, item_id)
    item.is_active = False
    await db.commit()
