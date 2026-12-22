from sqlalchemy import delete
from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import func, select

from db.models.activities import Activity
from db.models.teams import Team


async def list_teams(session: AsyncSession) -> list[Team]:
    result = await session.execute(select(Team).order_by(Team.name))
    return list(result.scalars().all())


async def get_team(session: AsyncSession, team_id: int) -> Team | None:
    return await session.get(Team, team_id)


async def find_team_by_name(session: AsyncSession, name: str) -> Team | None:
    result = await session.execute(select(Team).where(Team.name == name))
    return result.scalar_one_or_none()


async def create_team(session: AsyncSession, *, name: str, member1: str, member2: str) -> Team:
    team = Team(name=name, member1=member1, member2=member2)
    session.add(team)
    await session.commit()
    await session.refresh(team)
    return team


async def update_team(
    session: AsyncSession, team: Team, *, name: str, member1: str, member2: str
) -> Team:
    team.name = name
    team.member1 = member1
    team.member2 = member2
    session.add(team)
    await session.commit()
    await session.refresh(team)
    return team


async def delete_team(session: AsyncSession, team: Team) -> None:
    await session.delete(team)
    await session.commit()


async def delete_all_teams(session: AsyncSession) -> None:
    await session.execute(delete(Team))
    await session.commit()


async def team_activity_count(session: AsyncSession, team_id: int) -> int:
    result = await session.execute(
        select(func.count())
        .select_from(Activity)
        .where(
            (Activity.first_team_id == team_id)
            | (Activity.second_team_id == team_id)
            | (Activity.third_team_id == team_id)
        )
    )
    return result.scalar_one()
