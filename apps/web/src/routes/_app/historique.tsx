import { useState } from "react";
import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";

import {
  deleteActivity,
  listActivities,
  listTeams,
  updateActivity,
} from "@/api/generated/sdk.gen";
import type { ActivityRead } from "@/api/generated/types.gen";
import { unwrap } from "@/api/unwrap";

const activitiesQuery = queryOptions({
  queryKey: ["activities"],
  queryFn: () => unwrap(listActivities({ throwOnError: true })),
});

const teamsQuery = queryOptions({
  queryKey: ["teams"],
  queryFn: () => unwrap(listTeams({ throwOnError: true })),
});

const inputClass =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none";

const PLACES = [
  { key: "first_team_id", label: "🥇 1er (3 pts)" },
  { key: "second_team_id", label: "🥈 2ème (2 pts)" },
  { key: "third_team_id", label: "🥉 3ème (1 pt)" },
] as const;

const Historique = () => {
  const queryClient = useQueryClient();
  const { data: activities, isPending, error } = useQuery(activitiesQuery);
  const { data: teams } = useQuery(teamsQuery);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [first, setFirst] = useState("");
  const [second, setSecond] = useState("");
  const [third, setThird] = useState("");
  const [formError, setFormError] = useState("");

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["activities"] });
    queryClient.invalidateQueries({ queryKey: ["standings"] });
  };

  const updateMutation = useMutation({
    mutationFn: (activity: ActivityRead) =>
      unwrap(
        updateActivity({
          path: { activity_id: activity.id },
          body: {
            name: name.trim(),
            first_team_id: Number(first),
            second_team_id: Number(second),
            third_team_id: Number(third),
          },
          throwOnError: true,
        })
      ),
    onSuccess: () => {
      refresh();
      setEditingId(null);
    },
    onError: (err) => setFormError(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (activity: ActivityRead) =>
      unwrap(deleteActivity({ path: { activity_id: activity.id }, throwOnError: true })),
    onSuccess: refresh,
  });

  const startEdit = (activity: ActivityRead) => {
    setEditingId(activity.id);
    setName(activity.name);
    setFirst(String(activity.first_team_id));
    setSecond(String(activity.second_team_id));
    setThird(String(activity.third_team_id));
    setFormError("");
  };

  const submitEdit = (event: React.FormEvent, activity: ActivityRead) => {
    event.preventDefault();
    setFormError("");
    updateMutation.mutate(activity);
  };

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-xl font-bold">📜 Historique</h2>
      {isPending && <p className="text-gray-500">Chargement…</p>}
      {error && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error.message}</p>
      )}
      {activities && activities.length === 0 && (
        <p className="rounded-lg bg-white p-4 text-sm text-gray-600">
          Aucune activité enregistrée pour l'instant.
        </p>
      )}
      <ul className="flex flex-col gap-3">
        {activities?.map((activity) => (
          <li
            key={activity.id}
            className="flex flex-col gap-2 rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
          >
            {editingId === activity.id ? (
              <form
                onSubmit={(e) => submitEdit(e, activity)}
                className="flex flex-col gap-2"
              >
                <input
                  className={inputClass}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
                {PLACES.map((place) => (
                  <select
                    key={place.key}
                    className={inputClass}
                    value={
                      place.key === "first_team_id"
                        ? first
                        : place.key === "second_team_id"
                          ? second
                          : third
                    }
                    onChange={(e) => {
                      const v = e.target.value;
                      if (place.key === "first_team_id") setFirst(v);
                      if (place.key === "second_team_id") setSecond(v);
                      if (place.key === "third_team_id") setThird(v);
                    }}
                    required
                  >
                    <option value="">{place.label}</option>
                    {teams?.map((team) => (
                      <option key={team.id} value={team.id}>
                        {team.name}
                      </option>
                    ))}
                  </select>
                ))}
                {formError && (
                  <p className="rounded-lg bg-red-50 p-2 text-sm text-red-700">{formError}</p>
                )}
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={updateMutation.isPending}
                    className="flex-1 rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    Enregistrer
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingId(null)}
                    className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  >
                    Annuler
                  </button>
                </div>
              </form>
            ) : (
              <>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{activity.name}</p>
                    <p className="text-xs text-gray-400">{formatDate(activity.created_at)}</p>
                  </div>
                </div>
                <ol className="flex flex-col gap-1 text-sm">
                  <li>
                    🥇 {activity.first_team_name} <span className="text-gray-400">+3 pts</span>
                  </li>
                  <li>
                    🥈 {activity.second_team_name} <span className="text-gray-400">+2 pts</span>
                  </li>
                  <li>
                    🥉 {activity.third_team_name} <span className="text-gray-400">+1 pt</span>
                  </li>
                </ol>
                <div className="flex gap-2">
                  <button
                    onClick={() => startEdit(activity)}
                    className="flex-1 rounded-lg border border-gray-300 px-2 py-1 text-xs"
                  >
                    Modifier
                  </button>
                  <button
                    onClick={() => {
                      if (window.confirm(`Supprimer l'activité « ${activity.name} » ?`)) {
                        deleteMutation.mutate(activity);
                      }
                    }}
                    className="flex-1 rounded-lg border border-red-200 px-2 py-1 text-xs text-red-600"
                  >
                    Supprimer
                  </button>
                </div>
              </>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
};

export const Route = createFileRoute("/_app/historique")({
  component: Historique,
});
