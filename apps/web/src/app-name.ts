import { useRouteContext } from "@tanstack/react-router";
import { createIsomorphicFn } from "@tanstack/react-start";

/** Shown when nothing names the app (a bare shell, or a test run). */
export const DEFAULT_APP_NAME = "App Name";

const SLUG = /^[a-z0-9]+(?:[-_][a-z0-9]+)*$/u;

/**
 * A name as people read it: the slug `mistral apps init` writes (`claims-desk`) reads as words
 * (`Claims Desk`); a name someone wrote by hand stays as written.
 */
const displayAppName = (name: string | undefined): string => {
  if (name === undefined || name === "") {
    return DEFAULT_APP_NAME;
  }

  if (!SLUG.test(name)) {
    return name;
  }

  return name
    .split(/[-_]/u)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
};

/** The app's own display name, overriding the slug-derived `APP_NAME`. */
const CUSTOM_APP_NAME: string | undefined = "Le Clash de chipies";

const resolve = (name: string | undefined): string =>
  CUSTOM_APP_NAME ?? displayAppName(name);

/**
 * The name the bundle was built with: `vite.config.ts` defines it from `APP_NAME` in the app's
 * root `.env` (the variable `mistral apps init` writes), or from the web image's build arg.
 */
const BUILT_APP_NAME = resolve(import.meta.env.APP_NAME);

/**
 * The app's display name, resolved where the page is rendered: the server's `APP_NAME` when the
 * deployment sets one at runtime, else the build-time name. The router carries the server's answer
 * to the browser (`router.tsx`), so the title and brand never disagree across hydration.
 */
export const resolveAppName = createIsomorphicFn()
  .server(() => resolve(process.env.APP_NAME))
  .client(() => BUILT_APP_NAME);

/** The document title and the page brand. */
export const useAppName = (): string =>
  useRouteContext({
    from: "__root__",
    select: (context) => context.appName,
  }) ?? BUILT_APP_NAME;
