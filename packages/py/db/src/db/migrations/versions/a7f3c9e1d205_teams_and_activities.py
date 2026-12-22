"""teams and activities tables

Revision ID: a7f3c9e1d205
Revises:
Create Date: 2025-12-22 13:00:00.000000

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "a7f3c9e1d205"
down_revision: str | Sequence[str] | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "teams",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("name", sa.String(length=100), nullable=False),
        sa.Column("member1", sa.String(length=100), nullable=False),
        sa.Column("member2", sa.String(length=100), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("name"),
    )
    op.create_table(
        "activities",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("name", sa.String(length=200), nullable=False),
        sa.Column("first_team_id", sa.Integer(), nullable=False),
        sa.Column("second_team_id", sa.Integer(), nullable=False),
        sa.Column("third_team_id", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_activities_first_team_id", "activities", ["first_team_id"])
    op.create_index("ix_activities_second_team_id", "activities", ["second_team_id"])
    op.create_index("ix_activities_third_team_id", "activities", ["third_team_id"])


def downgrade() -> None:
    op.drop_index("ix_activities_third_team_id", table_name="activities")
    op.drop_index("ix_activities_second_team_id", table_name="activities")
    op.drop_index("ix_activities_first_team_id", table_name="activities")
    op.drop_table("activities")
    op.drop_table("teams")
