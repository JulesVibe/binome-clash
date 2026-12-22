from datetime import UTC, datetime

from sqlmodel import Field, SQLModel


class ActivityTemplate(SQLModel, table=True):
    __tablename__ = "activity_templates"

    id: int | None = Field(default=None, primary_key=True)
    name: str = Field(min_length=1, max_length=200, unique=True)
    created_at: datetime = Field(default_factory=lambda: datetime.now(UTC))
