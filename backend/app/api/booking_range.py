from datetime import datetime
from typing import Annotated

from fastapi import HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import InstrumentedAttribute

from app.models import Booking, BookingStatus

RangeFrom = Annotated[datetime, Query(alias="from")]
RangeTo = Annotated[datetime, Query(alias="to")]


async def active_bookings_in_range(
    db: AsyncSession,
    column: InstrumentedAttribute[int | None],
    item_id: int,
    range_from: datetime,
    range_to: datetime,
) -> list[Booking]:
    """Active bookings of one room or item that overlap [from, to)."""
    if range_from.tzinfo is None or range_to.tzinfo is None:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT, "from and to need a timezone"
        )
    if range_to <= range_from:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT, "to must be after from"
        )
    query = (
        select(Booking)
        .where(
            column == item_id,
            Booking.status == BookingStatus.ACTIVE,
            Booking.starts_at < range_to,
            Booking.ends_at > range_from,
        )
        .order_by(Booking.starts_at)
    )
    return list(await db.scalars(query))
