from datetime import datetime
from typing import Annotated

from db.accessors import activity_templates as templates_accessor
from fastapi import APIRouter, HTTPException, Path, Response
from pydantic import BaseModel, ConfigDict, Field, field_validator

from ._session import SessionDep

router = APIRouter(tags=["activity_templates"])


class ActivityTemplateWrite(BaseModel):
    name: str = Field(min_length=1, max_length=200)

    @field_validator("name", mode="before")
    @classmethod
    def strip_name(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("must not be blank")
        return cleaned


class ActivityTemplateRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    created_at: datetime


@router.get("", operation_id="list_activity_templates", response_model=list[ActivityTemplateRead])
async def list_activity_templates(session: SessionDep) -> list[ActivityTemplateRead]:
    return [
        ActivityTemplateRead.model_validate(template)
        for template in await templates_accessor.list_templates(session)
    ]


@router.post(
    "",
    operation_id="create_activity_template",
    response_model=ActivityTemplateRead,
    status_code=201,
)
async def create_activity_template(payload: ActivityTemplateWrite, session: SessionDep) -> ActivityTemplateRead:
    if await templates_accessor.find_template_by_name(session, payload.name) is not None:
        raise HTTPException(status_code=409, detail=f"An activity named '{payload.name}' already exists.")
    template = await templates_accessor.create_template(session, name=payload.name)
    return ActivityTemplateRead.model_validate(template)


@router.put("/{template_id}", operation_id="update_activity_template", response_model=ActivityTemplateRead)
async def update_activity_template(
    payload: ActivityTemplateWrite,
    session: SessionDep,
    template_id: Annotated[int, Path(ge=1)],
) -> ActivityTemplateRead:
    template = await templates_accessor.get_template(session, template_id)
    if template is None:
        raise HTTPException(status_code=404, detail="Activity template not found.")
    clash = await templates_accessor.find_template_by_name(session, payload.name)
    if clash is not None and clash.id != template_id:
        raise HTTPException(status_code=409, detail=f"An activity named '{payload.name}' already exists.")
    template = await templates_accessor.update_template(session, template, name=payload.name)
    return ActivityTemplateRead.model_validate(template)


@router.delete("/{template_id}", operation_id="delete_activity_template", status_code=204)
async def delete_activity_template(
    response: Response,
    session: SessionDep,
    template_id: Annotated[int, Path(ge=1)],
) -> None:
    template = await templates_accessor.get_template(session, template_id)
    if template is None:
        raise HTTPException(status_code=404, detail="Activity template not found.")
    await templates_accessor.delete_template(session, template)
    response.status_code = 204
