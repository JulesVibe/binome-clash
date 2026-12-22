from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import select

from db.models.activity_templates import ActivityTemplate


async def list_templates(session: AsyncSession) -> list[ActivityTemplate]:
    result = await session.execute(select(ActivityTemplate).order_by(ActivityTemplate.name))
    return list(result.scalars().all())


async def get_template(session: AsyncSession, template_id: int) -> ActivityTemplate | None:
    return await session.get(ActivityTemplate, template_id)


async def find_template_by_name(session: AsyncSession, name: str) -> ActivityTemplate | None:
    result = await session.execute(select(ActivityTemplate).where(ActivityTemplate.name == name))
    return result.scalar_one_or_none()


async def create_template(session: AsyncSession, *, name: str) -> ActivityTemplate:
    template = ActivityTemplate(name=name)
    session.add(template)
    await session.commit()
    await session.refresh(template)
    return template


async def update_template(session: AsyncSession, template: ActivityTemplate, *, name: str) -> ActivityTemplate:
    template.name = name
    session.add(template)
    await session.commit()
    await session.refresh(template)
    return template


async def delete_template(session: AsyncSession, template: ActivityTemplate) -> None:
    await session.delete(template)
    await session.commit()
