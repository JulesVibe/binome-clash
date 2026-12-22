import { useState } from "react";
import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";

import { createActivity, listActivityTemplates, listTeams } from "@/api/generated/sdk.gen";
import { unwrap } from "@/api/unwrap";

const teamsQuery = queryOptions({
  queryKey: ["teams"],
  queryFn: () => unwrap(listTeams({ throwOnError: true })),
});

const templatesQuery = queryOptions({
  queryKey: ["activity_templates"],
  queryFn: () => unwrap(listActivityTemplates({ throwOnError: true })),
});

const inputClass =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none";

const PLACES = [
  { key: "first_team_id", label: "🥇 1er binôme", points: 3 },
  { key: "second_team_id", label: "🥈 2ème binôme", points: 2 },
  { key: "third_team_id", label: "🥉 3ème binôme", points: 1 },
] as const;

const Activite = () => {
  const queryClient = useQueryClient();
  const { data: teams, isPending, error } = useQuery(teamsQuery);
  const { data: templates } = useQuery(templatesQuery);
  const [name, setName] = useState("");
  const [first, setFirst] = useState("");
  const [second, setSecond] = useState("");
  const [third, setThird] = useState("");
  const [formError, setFormError] = useState("");
  const [confirmMsg, setConfirmMsg] = useState("");

  const createMutation = useMutation({
    mutationFn: () =>
      unwrap(
        createActivity({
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
      queryClient.invalidateQueries({ queryKey: ["activities"] });
      queryClient.invalidateQueries({ queryKey: ["standings"] });
      setName("");
      setFirst("");
      setSecond("");
      setThird("");
      setFormError("");
      setConfirmMsg("Activité enregistrée, le classement est à jour ! ✅");
    },
    onError: (err) => {
      setConfirmMsg("");
      setFormError(err.message);
    },
  });

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setFormError("");
    setConfirmMsg("");
    createMutation.mutate();
  };

  const placeValue = { first_team_id: first, second_team_id: second, third_team_id: third };
  const chosen = [first, second, third].filter((v) => v !== "");
  const duplicate = new Set(chosen).size !== chosen.length;
  const ready =
    name.trim() !== "" &&
    first !== "" &&
    second !== "" &&
    third !== "" &&
    !duplicate;

  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-xl font-bold">⚡ Nouvelle activité</h2>

      {isPending && <p className="text-gray-500">Chargement…</p>}
      {error && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error.message}</p>
      )}
      {teams && teams.length < 3 && (
        <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
          Il faut au moins 3 binômes pour enregistrer une activité. Ajoute-les dans l'onglet{" "}
          <strong>Binômes</strong> (il y en a {teams.length}).
        </p>
      )}

      <form
        onSubmit={submit}
        className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
      >
        {templates && templates.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {templates.map((template) => (
              <button
                key={template.id}
                type="button"
                onClick={() => setName(template.name)}
                className={`rounded-full border px-3 py-1 text-xs ${
                  name === template.name
                    ? "border-blue-600 bg-blue-600 text-white"
                    : "border-gray-300 bg-white text-gray-700"
                }`}
              >
                {template.name}
              </button>
            ))}
          </div>
        )}
        <input
          className={inputClass}
          placeholder="Nom de l'activité (ex: 100 pompes, 1er à voir un chapeau rouge…)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        {PLACES.map((place) => (
          <label key={place.key} className="flex flex-col gap-1 text-sm">
            <span className="font-medium">
              {place.label} — <strong>{place.points} pts</strong>
            </span>
            <select
              className={inputClass}
              value={placeValue[place.key]}
              onChange={(e) => {
                const v = e.target.value;
                if (place.key === "first_team_id") setFirst(v);
                if (place.key === "second_team_id") setSecond(v);
                if (place.key === "third_team_id") setThird(v);
              }}
              required
            >
              <option value="">Choisir un binôme…</option>
              {teams?.map((team) => (
                <option key={team.id} value={team.id}>
                  {team.name}
                </option>
              ))}
            </select>
          </label>
        ))}
        {duplicate && (
          <p className="rounded-lg bg-red-50 p-2 text-sm text-red-700">
            Le 1er, le 2ème et le 3ème doivent être trois binômes différents.
          </p>
        )}
        {formError && (
          <p className="rounded-lg bg-red-50 p-2 text-sm text-red-700">{formError}</p>
        )}
        {confirmMsg && (
          <p className="rounded-lg bg-green-50 p-2 text-sm text-green-700">{confirmMsg}</p>
        )}
        <button
          type="submit"
          disabled={!ready || createMutation.isPending || (teams?.length ?? 0) < 3}
          className="rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
        >
          Enregistrer l'activité
        </button>
      </form>
    </div>
  );
};

export const Route = createFileRoute("/_app/activite")({
  component: Activite,
});
