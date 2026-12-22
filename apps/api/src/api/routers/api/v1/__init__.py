"""The app's versioned HTTP API, mounted at ``/api/v1``.

The deployment gateway requires a Mistral sign-in for every request, and the app is visible to its
workspace only, so these routes serve the workspace's signed-in members. They act for no caller
themselves (no Mistral API calls on a user's behalf), so the access rule declares no dependency:
the declaration's presence is what keeps a subtree from defaulting to public.
"""

from fastapi import params

segment = "v1"

dependencies: tuple[params.Depends, ...] = ()
