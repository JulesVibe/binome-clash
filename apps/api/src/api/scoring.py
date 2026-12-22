"""The game's scoring rules: points per place, and the standings they produce."""

from dataclasses import dataclass

from db.models.activities import Activity
from db.models.teams import Team

# Points for the 1st, 2nd and 3rd team of an activity.
POINTS_BY_PLACE: tuple[int, int, int] = (3, 2, 1)


@dataclass
class Standing:
    team: Team
    points: int
    first_count: int
    second_count: int
    third_count: int


def compute_standings(teams: list[Team], activities: list[Activity]) -> list[Standing]:
    """One standing per team, most points first; ties break on the team name, then id."""
    standings = [
        Standing(team=team, points=0, first_count=0, second_count=0, third_count=0)
        for team in teams
    ]
    by_team_id = {standing.team.id: standing for standing in standings if standing.team.id is not None}

    for activity in activities:
        for place, team_id in enumerate(
            (activity.first_team_id, activity.second_team_id, activity.third_team_id), start=1
        ):
            standing = by_team_id.get(team_id)
            if standing is None:
                continue
            standing.points += POINTS_BY_PLACE[place - 1]
            if place == 1:
                standing.first_count += 1
            elif place == 2:
                standing.second_count += 1
            else:
                standing.third_count += 1

    return sorted(standings, key=lambda s: (-s.points, s.team.name.lower(), s.team.id or 0))
