from sqlalchemy import delete
from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import select

from db.models.activities import Activity


async def list_activities(session: AsyncSession) -> list[Activity]:
    result = await session.execute(select(Activity).order_by(Activity.created_at.desc(), Activity.id.desc()))
    return list(result.scalars().all())


async def get_activity(session: AsyncSession, activity_id: int) -> Activity | None:
    return await session.get(Activity, activity_id)


async def create_activity(
    session: AsyncSession,
    *,
    name: str,
    first_team_id: int,
    second_team_id: int,
    third_team_id: int,
) -> Activity:
    activity = Activity(
        name=name,
        first_team_id=first_team_id,
        second_team_id=second_team_id,
        third_team_id=third_team_id,
    )
    session.add(activity)
    await session.commit()
    await session.refresh(activity)
    return activity


async def update_activity(
    session: AsyncSession,
    activity: Activity,
    *,
    name: str,
    first_team_id: int,
    second_team_id: int,
    third_team_id: int,
) -> Activity:
    activity.name = name
    activity.first_team_id = first_team_id
    activity.second_team_id = second_team_id
    activity.third_team_id = third_team_id
    session.add(activity)
    await session.commit()
    await session.refresh(activity)
    return activity


async def delete_activity(session: AsyncSession, activity: Activity) -> None:
    await session.delete(activity)
    await session.commit()


async def delete_all_activities(session: AsyncSession) -> None:
    await session.execute(delete(Activity))
    await session.commit()
