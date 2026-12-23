(function () {
  "use strict";

  var AUTH_TOKEN_KEY = "hai_admin_token";
  var AUTH_EMAIL_KEY = "hai_admin_email";
  var ADMIN_EMAIL = "haisoftwareintellegence@gmail.com";

  function apiUrl(path) {
    return String(window.HAI_API_BASE || "").replace(/\/+$/, "") + path;
  }

  async function request(path, options) {
    var config = options || {};
    var headers = { Accept: "application/json" };
    var token = localStorage.getItem(AUTH_TOKEN_KEY);
    if (token) headers.Authorization = "Bearer " + token;
    if (config.body !== undefined) headers["Content-Type"] = "application/json";

    var response;
    try {
      response = await fetch(apiUrl(path), {
        method: config.method || "GET",
        headers: headers,
        body: config.body === undefined ? undefined : JSON.stringify(config.body)
      });
    } catch (networkError) {
      var target = String(window.HAI_API_BASE || "").replace(/\/+$/, "") || window.location.origin;
      throw new Error(
        "Cannot reach the website API at " + target +
        ". Check that XAMPP MySQL and the website server are running, then try again."
      );
    }
    var result;
    try {
      result = await response.json();
    } catch (error) {
      throw new Error("The server returned an invalid response.");
    }
    if (!response.ok) {
      throw new Error(result.error || "Request failed (" + response.status + ").");
    }
    return result;
  }

  function isGithubPagesHost() {
    return /(^|\.)github\.io$/.test(window.location.hostname);
  }

  window.HaiApi = {
    adminEmail: ADMIN_EMAIL,
    isConfigured: function () {
      // On GitHub Pages we need a deployed HTTPS API URL (or a tunnel to XAMPP).
      // On localhost/other hosts the API is served from the same origin.
      return !isGithubPagesHost() || Boolean(window.HAI_API_BASE);
    },
    async isAdmin() {
      if (!localStorage.getItem(AUTH_TOKEN_KEY)) return false;
      try {
        await request("/api/auth/session");
        return true;
      } catch (error) {
        if (error.message === "Authentication required." ||
            error.message === "Session expired or invalid.") {
          localStorage.removeItem(AUTH_TOKEN_KEY);
          localStorage.removeItem(AUTH_EMAIL_KEY);
          return false;
        }
        throw error;
      }
    },
    async loadContent(defaultData, normalizeData) {
      var result = await request("/api/content");
      return normalizeData(result.data || defaultData);
    },
    async saveContent(data, normalizeData) {
      var result = await request("/api/content", {
        method: "PUT",
        body: normalizeData(data)
      });
      return normalizeData(result.data);
    },
    async signIn(password, email) {
      var result = await request("/api/auth/login", {
        method: "POST",
        body: { password: password, email: email || ADMIN_EMAIL }
      });
      localStorage.setItem(AUTH_TOKEN_KEY, result.token);
      localStorage.setItem(AUTH_EMAIL_KEY, result.email || email || ADMIN_EMAIL);
      return result;
    },
    async signOut() {
      try {
        if (localStorage.getItem(AUTH_TOKEN_KEY)) {
          await request("/api/auth/logout", { method: "POST", body: {} });
        }
      } finally {
        localStorage.removeItem(AUTH_TOKEN_KEY);
        localStorage.removeItem(AUTH_EMAIL_KEY);
      }
    }
  };
})();
