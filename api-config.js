(function () {
  "use strict";

  // For the live GitHub Pages site to save to a database, set this to the public
  // HTTPS URL of this project's Node API (no trailing slash). Examples:
  // - a deployed API: https://your-app.onrender.com
  // - your local XAMPP API exposed by a tunnel: https://xxxx.trycloudflare.com
  // Leave empty to use the built-in default content on GitHub Pages.
  // Localhost (npm start + XAMPP MySQL) ignores this and uses the same-origin /api.
  var DEPLOYED_API_URL = "https://synthesis-live-angeles-ips.trycloudflare.com";

  var isGithubPages = /(^|\.)github\.io$/.test(window.location.hostname);
  var configured = String(DEPLOYED_API_URL || "").replace(/\/+$/, "");
  if (isGithubPages) {
    try {
      var params = new URLSearchParams(window.location.search);
      var fromQuery = params.get("api");
      if (fromQuery) {
        configured = String(fromQuery).replace(/\/+$/, "").replace(/\/api$/, "");
        localStorage.setItem("hai_api_base", configured);
      } else {
        configured = configured || String(localStorage.getItem("hai_api_base") || "").replace(/\/+$/, "");
      }
    } catch (error) {
      // ignore storage/URL errors
    }
  }
  window.HAI_API_BASE = isGithubPages ? configured : "";
})();
