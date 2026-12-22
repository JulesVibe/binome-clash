from datetime import datetime
from typing import Annotated

from db.accessors import activities as activities_accessor
from db.accessors import teams as teams_accessor
from db.models.activities import Activity
from fastapi import APIRouter, HTTPException, Path, Response
from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from ._session import SessionDep

router = APIRouter(tags=["activities"])


class ActivityWrite(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    first_team_id: int = Field(ge=1)
    second_team_id: int = Field(ge=1)
    third_team_id: int = Field(ge=1)

    @field_validator("name", mode="before")
    @classmethod
    def strip_name(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("must not be blank")
        return cleaned

    @model_validator(mode="after")
    def distinct_teams(self) -> "ActivityWrite":
        places = (self.first_team_id, self.second_team_id, self.third_team_id)
        if len(set(places)) != 3:
            raise ValueError("The 1st, 2nd and 3rd team must be three different teams.")
        return self


class ActivityRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    first_team_id: int
    second_team_id: int
    third_team_id: int
    first_team_name: str
    second_team_name: str
    third_team_name: str
    created_at: datetime


async def _to_read(session: SessionDep, activity: Activity) -> ActivityRead:
    teams = {team.id: team for team in await teams_accessor.list_teams(session)}
    return ActivityRead(
        id=activity.id,
        name=activity.name,
        first_team_id=activity.first_team_id,
        second_team_id=activity.second_team_id,
        third_team_id=activity.third_team_id,
        first_team_name=teams[activity.first_team_id].name,
        second_team_name=teams[activity.second_team_id].name,
        third_team_name=teams[activity.third_team_id].name,
        created_at=activity.created_at,
    )


async def _validate_teams(session: SessionDep, payload: ActivityWrite) -> None:
    for team_id in (payload.first_team_id, payload.second_team_id, payload.third_team_id):
        if await teams_accessor.get_team(session, team_id) is None:
            raise HTTPException(status_code=422, detail=f"Team {team_id} does not exist.")


@router.get("", operation_id="list_activities", response_model=list[ActivityRead])
async def list_activities(session: SessionDep) -> list[ActivityRead]:
    activities = await activities_accessor.list_activities(session)
    return [await _to_read(session, activity) for activity in activities]


@router.post("", operation_id="create_activity", response_model=ActivityRead, status_code=201)
async def create_activity(payload: ActivityWrite, session: SessionDep) -> ActivityRead:
    await _validate_teams(session, payload)
    activity = await activities_accessor.create_activity(
        session,
        name=payload.name,
        first_team_id=payload.first_team_id,
        second_team_id=payload.second_team_id,
        third_team_id=payload.third_team_id,
    )
    return await _to_read(session, activity)


@router.put("/{activity_id}", operation_id="update_activity", response_model=ActivityRead)
async def update_activity(
    payload: ActivityWrite,
    session: SessionDep,
    activity_id: Annotated[int, Path(ge=1)],
) -> ActivityRead:
    activity = await activities_accessor.get_activity(session, activity_id)
    if activity is None:
        raise HTTPException(status_code=404, detail="Activity not found.")
    await _validate_teams(session, payload)
    activity = await activities_accessor.update_activity(
        session,
        activity,
        name=payload.name,
        first_team_id=payload.first_team_id,
        second_team_id=payload.second_team_id,
        third_team_id=payload.third_team_id,
    )
    return await _to_read(session, activity)


@router.delete("/{activity_id}", operation_id="delete_activity", status_code=204)
async def delete_activity(
    response: Response,
    session: SessionDep,
    activity_id: Annotated[int, Path(ge=1)],
) -> None:
    activity = await activities_accessor.get_activity(session, activity_id)
    if activity is None:
        raise HTTPException(status_code=404, detail="Activity not found.")
    await activities_accessor.delete_activity(session, activity)
    response.status_code = 204
