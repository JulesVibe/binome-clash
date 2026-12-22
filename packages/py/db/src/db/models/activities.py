from datetime import UTC, datetime

from sqlmodel import Field, SQLModel


class Activity(SQLModel, table=True):
    __tablename__ = "activities"

    id: int | None = Field(default=None, primary_key=True)
    name: str = Field(min_length=1, max_length=200)
    first_team_id: int = Field(index=True)
    second_team_id: int = Field(index=True)
    third_team_id: int = Field(index=True)
    created_at: datetime = Field(default_factory=lambda: datetime.now(UTC))
