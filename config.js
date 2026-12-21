window.LIGHTSCREEN_CONFIG = {
  // Local development uses the Deno proxy; production uses the Vercel API.
  apiBase: (location.hostname === "127.0.0.1" || location.hostname === "localhost")
    ? "http://127.0.0.1:8790"
    : "https://lightscreen-pwa.vercel.app"
};
