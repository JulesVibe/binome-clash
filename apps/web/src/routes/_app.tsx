import { Link, Outlet, createFileRoute, useLocation } from "@tanstack/react-router";

import { useAppName } from "@/app-name";

const NAV = [
  { to: "/classement", label: "Classement", icon: "🏆" },
  { to: "/binomes", label: "Binômes", icon: "👥" },
  { to: "/activite", label: "Activité", icon: "⚡" },
  { to: "/activites", label: "Activités", icon: "📋" },
  { to: "/historique", label: "Historique", icon: "📜" },
] as const;

const Layout = () => {
  const location = useLocation();
  const appName = useAppName();

  return (
    <div className="flex min-h-full flex-col bg-gray-50 text-gray-900">
      <header className="border-b border-gray-200 bg-white px-4 py-3">
        <h1 className="text-center text-lg font-bold">{appName}</h1>
      </header>
      <main className="mx-auto w-full max-w-md flex-1 px-4 pt-4 pb-24">
        <Outlet />
      </main>
      <nav className="fixed inset-x-0 bottom-0 border-t border-gray-200 bg-white">
        <ul className="mx-auto grid max-w-md grid-cols-5">
          {NAV.map((item) => {
            const active = location.pathname.startsWith(item.to);
            return (
              <li key={item.to}>
                <Link
                  to={item.to}
                  className={`flex flex-col items-center gap-0.5 px-2 py-2 text-xs ${
                    active ? "font-semibold text-blue-600" : "text-gray-500"
                  }`}
                >
                  <span aria-hidden="true" className="text-lg leading-none">
                    {item.icon}
                  </span>
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
};

export const Route = createFileRoute("/_app")({
  component: Layout,
});
