import { useState } from "react";
import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";

import {
  createTeam,
  deleteTeam,
  listTeams,
  resetGame,
  updateTeam,
} from "@/api/generated/sdk.gen";
import type { TeamRead } from "@/api/generated/types.gen";
import { unwrap } from "@/api/unwrap";

const teamsQuery = queryOptions({
  queryKey: ["teams"],
  queryFn: () => unwrap(listTeams({ throwOnError: true })),
});

const inputClass =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none";

const Binomes = () => {
  const queryClient = useQueryClient();
  const { data, isPending, error } = useQuery(teamsQuery);
  const [editing, setEditing] = useState<TeamRead | null>(null);
  const [name, setName] = useState("");
  const [member1, setMember1] = useState("");
  const [member2, setMember2] = useState("");
  const [formError, setFormError] = useState("");

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["teams"] });

  const saveMutation = useMutation({
    mutationFn: async () => {
      const body = { name: name.trim(), member1: member1.trim(), member2: member2.trim() };
      if (editing) {
        return unwrap(
          updateTeam({ path: { team_id: editing.id }, body, throwOnError: true })
        );
      }
      return unwrap(createTeam({ body, throwOnError: true }));
    },
    onSuccess: () => {
      invalidate();
      queryClient.invalidateQueries({ queryKey: ["standings"] });
      queryClient.invalidateQueries({ queryKey: ["activities"] });
      resetForm();
    },
    onError: (err) => setFormError(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (team: TeamRead) =>
      unwrap(deleteTeam({ path: { team_id: team.id }, throwOnError: true })),
    onSuccess: () => {
      invalidate();
      queryClient.invalidateQueries({ queryKey: ["standings"] });
      queryClient.invalidateQueries({ queryKey: ["activities"] });
    },
  });

  const resetMutation = useMutation({
    mutationFn: () => unwrap(resetGame({ throwOnError: true })),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["teams"] });
      queryClient.invalidateQueries({ queryKey: ["standings"] });
      queryClient.invalidateQueries({ queryKey: ["activities"] });
      resetForm();
    },
    onError: (err) => setFormError(err.message),
  });

  const resetForm = () => {
    setEditing(null);
    setName("");
    setMember1("");
    setMember2("");
    setFormError("");
  };

  const startEdit = (team: TeamRead) => {
    setEditing(team);
    setName(team.name);
    setMember1(team.member1);
    setMember2(team.member2);
    setFormError("");
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setFormError("");
    saveMutation.mutate();
  };

  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-xl font-bold">👥 Binômes</h2>

      <form
        onSubmit={submit}
        className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
      >
        <p className="font-semibold">{editing ? `Modifier ${editing.name}` : "Nouveau binôme"}</p>
        <input
          className={inputClass}
          placeholder="Nom du binôme"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <input
          className={inputClass}
          placeholder="Membre 1"
          value={member1}
          onChange={(e) => setMember1(e.target.value)}
          required
        />
        <input
          className={inputClass}
          placeholder="Membre 2"
          value={member2}
          onChange={(e) => setMember2(e.target.value)}
          required
        />
        {formError && (
          <p className="rounded-lg bg-red-50 p-2 text-sm text-red-700">{formError}</p>
        )}
        <div className="flex gap-2">
          <button
            type="submit"
            disabled={saveMutation.isPending}
            className="flex-1 rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            {editing ? "Enregistrer" : "Ajouter"}
          </button>
          {editing && (
            <button
              type="button"
              onClick={resetForm}
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
            >
              Annuler
            </button>
          )}
        </div>
      </form>

      {isPending && <p className="text-gray-500">Chargement…</p>}
      {error && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error.message}</p>
      )}
      {data && data.length === 0 && (
        <p className="rounded-lg bg-white p-4 text-sm text-gray-600">
          Aucun binôme enregistré pour l'instant.
        </p>
      )}
      <ul className="flex flex-col gap-3">
        {data?.map((team) => (
          <li
            key={team.id}
            className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
          >
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{team.name}</p>
              <p className="truncate text-sm text-gray-500">
                {team.member1} &amp; {team.member2}
              </p>
            </div>
            <button
              onClick={() => startEdit(team)}
              className="rounded-lg border border-gray-300 px-2 py-1 text-xs"
            >
              Modifier
            </button>
            <button
              onClick={() => {
                if (window.confirm(`Supprimer le binôme ${team.name} ?`)) {
                  deleteMutation.mutate(team);
                }
              }}
              className="rounded-lg border border-red-200 px-2 py-1 text-xs text-red-600"
            >
              Supprimer
            </button>
          </li>
        ))}
      </ul>

      <div className="rounded-xl border border-red-200 bg-red-50 p-4">
        <p className="mb-2 text-sm text-red-800">
          <strong>Zone dangereuse :</strong> réinitialise tous les scores et supprime tous les
          binômes et l'historique des activités. Action irréversible.
        </p>
        <button
          onClick={() => {
            if (
              window.confirm(
                "Tout réinitialiser ? Tous les binômes, scores et activités seront supprimés définitivement."
              )
            ) {
              resetMutation.mutate();
            }
          }}
          disabled={resetMutation.isPending}
          className="w-full rounded-lg bg-red-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
        >
          🗑 Réinitialiser les scores et supprimer tous les binômes
        </button>
      </div>
    </div>
  );
};

export const Route = createFileRoute("/_app/binomes")({
  component: Binomes,
});
