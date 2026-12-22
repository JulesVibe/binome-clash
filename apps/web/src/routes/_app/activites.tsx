import { useState } from "react";
import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";

import {
  createActivityTemplate,
  deleteActivityTemplate,
  listActivityTemplates,
} from "@/api/generated/sdk.gen";
import { unwrap } from "@/api/unwrap";

const templatesQuery = queryOptions({
  queryKey: ["activity_templates"],
  queryFn: () => unwrap(listActivityTemplates({ throwOnError: true })),
});

const inputClass =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none";

const Activites = () => {
  const queryClient = useQueryClient();
  const { data, isPending, error } = useQuery(templatesQuery);
  const [name, setName] = useState("");
  const [formError, setFormError] = useState("");

  const createMutation = useMutation({
    mutationFn: () =>
      unwrap(
        createActivityTemplate({ body: { name: name.trim() }, throwOnError: true })
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["activity_templates"] });
      setName("");
      setFormError("");
    },
    onError: (err) => setFormError(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) =>
      unwrap(deleteActivityTemplate({ path: { template_id: id }, throwOnError: true })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["activity_templates"] }),
  });

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setFormError("");
    createMutation.mutate();
  };

  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-xl font-bold">📋 Activités prédéfinies</h2>
      <p className="text-sm text-gray-600">
        Crée ici la liste de tes activités récurrentes. Dans l'onglet <strong>Activité</strong>,
        un tap sur une activité la sélectionne directement.
      </p>

      <form
        onSubmit={submit}
        className="flex gap-2 rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
      >
        <input
          className={inputClass}
          placeholder="Nouvelle activité (ex: 100 pompes, chapeau rouge…)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <button
          type="submit"
          disabled={createMutation.isPending || name.trim() === ""}
          className="shrink-0 rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
        >
          Ajouter
        </button>
      </form>
      {formError && (
        <p className="rounded-lg bg-red-50 p-2 text-sm text-red-700">{formError}</p>
      )}

      {isPending && <p className="text-gray-500">Chargement…</p>}
      {error && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error.message}</p>
      )}
      {data && data.length === 0 && (
        <p className="rounded-lg bg-white p-4 text-sm text-gray-600">
          Aucune activité prédéfinie pour l'instant.
        </p>
      )}
      <ul className="flex flex-col gap-2">
        {data?.map((template) => (
          <li
            key={template.id}
            className="flex items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 shadow-sm"
          >
            <span className="truncate text-sm font-medium">{template.name}</span>
            <button
              onClick={() => {
                if (window.confirm(`Supprimer l'activité « ${template.name} » ?`)) {
                  deleteMutation.mutate(template.id);
                }
              }}
              className="shrink-0 rounded-lg border border-red-200 px-2 py-1 text-xs text-red-600"
            >
              Supprimer
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
};

export const Route = createFileRoute("/_app/activites")({
  component: Activites,
});
