from datetime import datetime
from typing import Annotated

from fastapi import APIRouter, HTTPException, Path, Response
from pydantic import BaseModel, ConfigDict, Field, field_validator

from db.accessors import teams as teams_accessor
from ._session import SessionDep

router = APIRouter(tags=["teams"])


def _clean(value: str) -> str:
    cleaned = value.strip()
    if not cleaned:
        raise ValueError("must not be blank")
    return cleaned


class TeamWrite(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    member1: str = Field(min_length=1, max_length=100)
    member2: str = Field(min_length=1, max_length=100)

    _strip = field_validator("name", "member1", "member2", mode="before")(_clean)


class TeamRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    member1: str
    member2: str
    created_at: datetime


@router.get("", operation_id="list_teams", response_model=list[TeamRead])
async def list_teams(session: SessionDep) -> list[TeamRead]:
    return [TeamRead.model_validate(team) for team in await teams_accessor.list_teams(session)]


@router.post("", operation_id="create_team", response_model=TeamRead, status_code=201)
async def create_team(payload: TeamWrite, session: SessionDep) -> TeamRead:
    if await teams_accessor.find_team_by_name(session, payload.name) is not None:
        raise HTTPException(status_code=409, detail=f"A team named '{payload.name}' already exists.")
    team = await teams_accessor.create_team(
        session, name=payload.name, member1=payload.member1, member2=payload.member2
    )
    return TeamRead.model_validate(team)


@router.put("/{team_id}", operation_id="update_team", response_model=TeamRead)
async def update_team(
    payload: TeamWrite, session: SessionDep, team_id: Annotated[int, Path(ge=1)]
) -> TeamRead:
    team = await teams_accessor.get_team(session, team_id)
    if team is None:
        raise HTTPException(status_code=404, detail="Team not found.")
    clash = await teams_accessor.find_team_by_name(session, payload.name)
    if clash is not None and clash.id != team_id:
        raise HTTPException(status_code=409, detail=f"A team named '{payload.name}' already exists.")
    team = await teams_accessor.update_team(
        session, team, name=payload.name, member1=payload.member1, member2=payload.member2
    )
    return TeamRead.model_validate(team)


@router.delete("/{team_id}", operation_id="delete_team", status_code=204)
async def delete_team(
    response: Response, session: SessionDep, team_id: Annotated[int, Path(ge=1)]
) -> None:
    team = await teams_accessor.get_team(session, team_id)
    if team is None:
        raise HTTPException(status_code=404, detail="Team not found.")
    if await teams_accessor.team_activity_count(session, team_id) > 0:
        raise HTTPException(
            status_code=409,
            detail="This team is part of recorded activities; delete them first.",
        )
    await teams_accessor.delete_team(session, team)
    response.status_code = 204
