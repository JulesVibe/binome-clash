import { queryOptions, useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";

import { getStandings } from "@/api/generated/sdk.gen";
import { unwrap } from "@/api/unwrap";

const standingsQuery = queryOptions({
  queryKey: ["standings"],
  queryFn: () => unwrap(getStandings({ throwOnError: true })),
});

const MEDALS = ["🥇", "🥈", "🥉"];

const Classement = () => {
  const { data, isPending, error } = useQuery(standingsQuery);

  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-xl font-bold">🏆 Classement</h2>
      {isPending && <p className="text-gray-500">Chargement…</p>}
      {error && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error.message}</p>
      )}
      {data && data.length === 0 && (
        <p className="rounded-lg bg-white p-4 text-sm text-gray-600">
          Aucun binôme pour l'instant. Ajoute-les dans l'onglet <strong>Binômes</strong>, puis
          enregistre des activités pour remplir le classement.
        </p>
      )}
      <ol className="flex flex-col gap-3">
        {data?.map((standing, index) => (
          <li
            key={standing.team_id}
            className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
          >
            <span className="w-8 text-center text-2xl">
              {MEDALS[index] ?? `${index + 1}.`}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{standing.name}</p>
              <p className="truncate text-sm text-gray-500">
                {standing.member1} &amp; {standing.member2}
              </p>
              <p className="mt-1 text-xs text-gray-400">
                🥇 {standing.first_count} · 🥈 {standing.second_count} · 🥉{" "}
                {standing.third_count}
              </p>
            </div>
            <span className="text-2xl font-extrabold text-blue-600">{standing.points}</span>
            <span className="text-xs text-gray-400">pts</span>
          </li>
        ))}
      </ol>
    </div>
  );
};

export const Route = createFileRoute("/_app/classement")({
  staticData: { landing: true },
  component: Classement,
});
