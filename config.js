window.LIGHTSCREEN_CONFIG = {
  // Filled in after the Deno Deploy proxy is live.
  apiBase: (location.hostname === "127.0.0.1" || location.hostname === "localhost")
    ? "http://127.0.0.1:8790"
    : "https://lightscreen-pwa-api.deno.dev"
};
