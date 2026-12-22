from fastapi import APIRouter, Response

from db.accessors import activities as activities_accessor
from db.accessors import teams as teams_accessor
from ._session import SessionDep

router = APIRouter(tags=["reset"])


@router.post("", operation_id="reset_game", status_code=204)
async def reset_game(response: Response, session: SessionDep) -> None:
    """Start a new game: drop every activity (which holds the scores) and every team."""
    await activities_accessor.delete_all_activities(session)
    await teams_accessor.delete_all_teams(session)
    response.status_code = 204
