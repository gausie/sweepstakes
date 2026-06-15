import type { Config } from "@react-router/dev/config";

export default {
  // SPA mode: no server, builds to static files (build/client). All state lives
  // client-side in localStorage, so we never need server rendering.
  ssr: false,
  basename: process.env.BASE_PATH || "/",
  // Opt into the React Router v8 behaviour now (silences the dev-time future-flag
  // warnings). Safe for this app: SPA mode, no custom middleware or request
  // handling that these changes affect.
  future: {
    v8_middleware: true,
    v8_splitRouteModules: true,
    v8_viteEnvironmentApi: true,
    v8_passThroughRequests: true,
    v8_trailingSlashAwareDataRequests: true,
  },
} satisfies Config;
