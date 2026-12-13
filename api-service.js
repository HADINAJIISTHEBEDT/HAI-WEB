(function () {
  "use strict";

  var AUTH_TOKEN_KEY = "hai_auth_token";
  var API_BASE = "";

  function apiUrl(path) {
    return API_BASE + path;
  }

  function getAuthToken() {
    return localStorage.getItem(AUTH_TOKEN_KEY) || "";
  }

  function setAuthToken(token) {
    if (token) {
      localStorage.setItem(AUTH_TOKEN_KEY, token);
    } else {
      localStorage.removeItem(AUTH_TOKEN_KEY);
    }
  }

  function authHeaders() {
    var headers = { "Content-Type": "application/json" };
    var token = getAuthToken();
    if (token) headers.Authorization = "Bearer " + token;
    return headers;
  }

  async function parseJsonResponse(response) {
    var body = await response.json().catch(function () {
      return {};
    });
    if (!response.ok) {
      throw new Error(body.error || "Request failed.");
    }
    return body;
  }

  async function loadContent(defaultData, normalizeData) {
    var response = await fetch(apiUrl("/api/content"), {
      method: "GET",
      headers: { Accept: "application/json" }
    });
    var body = await parseJsonResponse(response);
    return normalizeData(body.data || defaultData);
  }

  async function saveContent(data, normalizeData) {
    var normalized = normalizeData(data);
    var response = await fetch(apiUrl("/api/content"), {
      method: "PUT",
      headers: authHeaders(),
      body: JSON.stringify(normalized)
    });
    var body = await parseJsonResponse(response);
    return normalizeData(body.data || normalized);
  }

  async function signIn(password) {
    var response = await fetch(apiUrl("/api/auth/login"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: password })
    });
    var body = await parseJsonResponse(response);
    setAuthToken(body.token || "");
    return body;
  }

  async function signOut() {
    var token = getAuthToken();
    if (token) {
      try {
        await fetch(apiUrl("/api/auth/logout"), {
          method: "POST",
          headers: authHeaders()
        });
      } catch (error) {}
    }
    setAuthToken("");
  }

  function isConfigured() {
    return !window.location.hostname.endsWith(".github.io");
  }

  window.HaiApi = {
    isConfigured: isConfigured,
    loadContent: loadContent,
    saveContent: saveContent,
    signIn: signIn,
    signOut: signOut,
    getAuthToken: getAuthToken,
    setAuthToken: setAuthToken
  };
})();
