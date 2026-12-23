(function () {
  "use strict";

  // For the live GitHub Pages site to save to a database, set this to the public
  // HTTPS URL of this project's Node API (no trailing slash). Examples:
  // - a deployed API: https://your-app.onrender.com
  // - your local XAMPP API exposed by a tunnel: https://xxxx.trycloudflare.com
  // Leave empty to use the built-in default content on GitHub Pages.
  // Localhost (npm start + XAMPP MySQL) ignores this and uses the same-origin /api.
  var DEPLOYED_API_URL = "";

  function clean(value) {
    return String(value || "").trim().replace(/\/+$/, "").replace(/\/api$/, "");
  }

  var isGithubPages = /(^|\.)github\.io$/.test(window.location.hostname);
  var configured = clean(DEPLOYED_API_URL);

  if (isGithubPages) {
    try {
      var params = new URLSearchParams(window.location.search);
      var fromQuery = params.get("api");
      if (fromQuery) {
        configured = clean(fromQuery);
        localStorage.setItem("hai_api_base", configured);
      } else {
        configured = configured || clean(localStorage.getItem("hai_api_base"));
      }
    } catch (error) {
      // ignore storage/URL errors
    }
  }

  window.HAI_API_BASE = isGithubPages ? configured : "";

  // Save a new API URL permanently in this browser (used by the admin page).
  window.HAI_setApiBase = function (value) {
    var next = clean(value);
    if (!next) return "";
    try {
      localStorage.setItem("hai_api_base", next);
    } catch (error) {
      // ignore storage errors
    }
    if (isGithubPages) window.HAI_API_BASE = next;
    return next;
  };
})();
