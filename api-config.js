(function () {
  "use strict";

  // Recommended: the static GitHub Pages site talks directly to Supabase.
  // Project URL is public; the anon/public key is also safe for browser code
  // (access is controlled by the Row Level Security policies in supabase/schema.sql).
  // Paste your anon key here to connect the site for every visitor, or enter it
  // once in admin.html -> Connect (saved in this browser's localStorage).
  var SUPABASE_URL = "https://laoadxukjsfhocyldgz.supabase.co";
  var SUPABASE_ANON_KEY = "";

  // Optional deployed Node API (Render/Railway). Leave empty to use Supabase directly.
  // On localhost the API is always served from the same origin (npm start / run-web.bat).
  var DEPLOYED_API_URL = "";

  var API_BASE_KEY = "hai_api_base";
  var SUPABASE_URL_KEY = "hai_supabase_url";
  var SUPABASE_KEY_KEY = "hai_supabase_anon_key";

  function clean(value) {
    return String(value || "").trim().replace(/\/+$/, "").replace(/\/api$/, "");
  }

  function readLocal(key) {
    try {
      return localStorage.getItem(key) || "";
    } catch (error) {
      return "";
    }
  }

  function writeLocal(key, value) {
    try {
      if (value) localStorage.setItem(key, value);
      else localStorage.removeItem(key);
    } catch (error) {
      // ignore storage errors
    }
  }

  var isGithubPages = /(^|\.)github\.io$/.test(window.location.hostname);
  var params = new URLSearchParams(window.location.search);
  var fromQueryApi = params.get("api");
  var fromQuerySupabase = params.get("supabase");
  var fromQueryAnon = params.get("anon");

  if (fromQuerySupabase) writeLocal(SUPABASE_URL_KEY, clean(fromQuerySupabase));
  if (fromQueryAnon) writeLocal(SUPABASE_KEY_KEY, clean(fromQueryAnon));

  var supabaseUrl = clean(readLocal(SUPABASE_URL_KEY) || SUPABASE_URL);
  var supabaseKey = clean(readLocal(SUPABASE_KEY_KEY) || SUPABASE_ANON_KEY);

  var configuredApi = clean(DEPLOYED_API_URL);
  if (fromQueryApi) {
    configuredApi = clean(fromQueryApi);
    writeLocal(API_BASE_KEY, configuredApi);
  } else if (isGithubPages) {
    configuredApi = configuredApi || clean(readLocal(API_BASE_KEY));
  } else {
    configuredApi = "";
  }

  // A stale quick-tunnel URL must never override a working Supabase connection.
  var isTemporaryTunnel = /trycloudflare\.com|\.ngrok/i.test(configuredApi);
  var useSupabase = isGithubPages && Boolean(supabaseUrl && supabaseKey) &&
    !DEPLOYED_API_URL && !fromQueryApi && (!configuredApi || isTemporaryTunnel);

  window.HAI_API_BASE = isGithubPages ? (useSupabase ? "" : configuredApi) : "";
  window.HAI_SUPABASE = useSupabase ? { url: supabaseUrl, anonKey: supabaseKey } : null;
  window.HAI_SUPABASE_DEFAULT_URL = SUPABASE_URL;
  window.HAI_BACKEND = window.HAI_API_BASE
    ? "api"
    : window.HAI_SUPABASE
      ? "supabase"
      : isGithubPages
        ? "github"
        : "api";

  // Save a Node API URL permanently in this browser (used by the admin page).
  window.HAI_setApiBase = function (value) {
    var next = clean(value);
    if (!next) return "";
    writeLocal(API_BASE_KEY, next);
    writeLocal(SUPABASE_URL_KEY, "");
    writeLocal(SUPABASE_KEY_KEY, "");
    if (isGithubPages) {
      window.HAI_API_BASE = next;
      window.HAI_SUPABASE = null;
      window.HAI_BACKEND = "api";
    }
    return next;
  };

  // Save a Supabase project URL + anon/public key permanently in this browser.
  window.HAI_setSupabase = function (url, anonKey) {
    var nextUrl = clean(url);
    var nextKey = clean(anonKey);
    if (!nextUrl || !nextKey) return null;
    writeLocal(SUPABASE_URL_KEY, nextUrl);
    writeLocal(SUPABASE_KEY_KEY, nextKey);
    writeLocal(API_BASE_KEY, "");
    if (isGithubPages) {
      window.HAI_API_BASE = "";
      window.HAI_SUPABASE = { url: nextUrl, anonKey: nextKey };
      window.HAI_BACKEND = "supabase";
    }
    return window.HAI_SUPABASE;
  };

  window.HAI_clearApiConfig = function () {
    writeLocal(API_BASE_KEY, "");
    writeLocal(SUPABASE_URL_KEY, "");
    writeLocal(SUPABASE_KEY_KEY, "");
    window.HAI_API_BASE = "";
    window.HAI_SUPABASE = null;
    window.HAI_BACKEND = isGithubPages ? "github" : "api";
    return window.HAI_BACKEND;
  };
})();
