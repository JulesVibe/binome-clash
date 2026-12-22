from fastapi import APIRouter
from pydantic import BaseModel

from api.scoring import compute_standings
from db.accessors import activities as activities_accessor
from db.accessors import teams as teams_accessor
from ._session import SessionDep

router = APIRouter(tags=["standings"])


class StandingRead(BaseModel):
    team_id: int
    name: str
    member1: str
    member2: str
    points: int
    first_count: int
    second_count: int
    third_count: int


@router.get("", operation_id="get_standings", response_model=list[StandingRead])
async def get_standings(session: SessionDep) -> list[StandingRead]:
    teams = await teams_accessor.list_teams(session)
    activities = await activities_accessor.list_activities(session)
    return [
        StandingRead(
            team_id=standing.team.id,
            name=standing.team.name,
            member1=standing.team.member1,
            member2=standing.team.member2,
            points=standing.points,
            first_count=standing.first_count,
            second_count=standing.second_count,
            third_count=standing.third_count,
        )
        for standing in compute_standings(teams, activities)
    ]
