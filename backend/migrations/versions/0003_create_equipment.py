"""create equipment, bookings for room or equipment

Revision ID: 0003
Revises: 0002
"""

import sqlalchemy as sa
from alembic import op

revision: str = "0003"
down_revision: str | None = "0002"
branch_labels: str | None = None
depends_on: str | None = None

CATEGORIES = (
    "laptop",
    "projector",
    "camera",
    "audio",
    "vr",
    "3d_printer",
    "electronics",
    "measurement",
    "other",
)


def upgrade() -> None:
    op.create_table(
        "equipment",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("name", sa.String(length=100), nullable=False),
        sa.Column(
            "category",
            sa.Enum(*CATEGORIES, name="equipment_category"),
            nullable=False,
        ),
        sa.Column("inventory_number", sa.String(length=50), nullable=False),
        sa.Column("location", sa.String(length=100), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("is_active", sa.Boolean(), server_default=sa.true(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_equipment")),
        sa.UniqueConstraint("name", name=op.f("uq_equipment_name")),
        sa.UniqueConstraint(
            "inventory_number", name=op.f("uq_equipment_inventory_number")
        ),
    )

    op.add_column("bookings", sa.Column("equipment_id", sa.Integer(), nullable=True))
    op.alter_column("bookings", "room_id", nullable=True)
    op.create_foreign_key(
        op.f("fk_bookings_equipment_id_equipment"),
        "bookings",
        "equipment",
        ["equipment_id"],
        ["id"],
    )
    op.create_index(op.f("ix_bookings_equipment_id"), "bookings", ["equipment_id"])
    op.create_check_constraint(
        op.f("ck_bookings_room_or_equipment"),
        "bookings",
        "num_nonnulls(room_id, equipment_id) = 1",
    )
    # Same rule as for rooms, op.create_exclude_constraint can't take an expression
    op.execute(
        "ALTER TABLE bookings ADD CONSTRAINT excl_bookings_equipment_overlap "
        "EXCLUDE USING gist (equipment_id WITH =, "
        "tstzrange(starts_at, ends_at, '[)') WITH &&) WHERE (status = 'active')"
    )


def downgrade() -> None:
    # Equipment bookings can't exist without the column, drop them first
    op.execute("DELETE FROM bookings WHERE equipment_id IS NOT NULL")
    op.drop_constraint("excl_bookings_equipment_overlap", "bookings")
    op.drop_constraint(op.f("ck_bookings_room_or_equipment"), "bookings")
    op.drop_index(op.f("ix_bookings_equipment_id"), table_name="bookings")
    op.drop_constraint(op.f("fk_bookings_equipment_id_equipment"), "bookings")
    op.alter_column("bookings", "room_id", nullable=False)
    op.drop_column("bookings", "equipment_id")
    op.drop_table("equipment")
    op.execute("DROP TYPE equipment_category")
