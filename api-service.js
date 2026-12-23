(function () {
  "use strict";

  var AUTH_TOKEN_KEY = "hai_admin_token";
  var AUTH_EMAIL_KEY = "hai_admin_email";
  var GITHUB_TOKEN_KEY = "hai_github_token";
  var ADMIN_EMAIL = "haisoftwareintellegence@gmail.com";
  var GITHUB_REPO = "HADINAJIISTHEBEDT/HAI-WEB";
  var GITHUB_BRANCH = "main";
  var CONTENT_PATH = "content/site-content.json";

  function apiUrl(path) {
    return String(window.HAI_API_BASE || "").replace(/\/+$/, "") + path;
  }

  function isGithubPagesHost() {
    return /(^|\.)github\.io$/.test(window.location.hostname);
  }

  // GitHub Pages without an API server: the admin saves straight into the repo.
  function githubMode() {
    return isGithubPagesHost() && !window.HAI_API_BASE;
  }

  function githubToken() {
    return localStorage.getItem(GITHUB_TOKEN_KEY) || "";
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

  async function githubRequest(path, options) {
    var config = options || {};
    var headers = { Accept: "application/vnd.github+json" };
    var token = githubToken();
    if (token) headers.Authorization = "Bearer " + token;
    if (config.body !== undefined) headers["Content-Type"] = "application/json";

    var response;
    try {
      response = await fetch("https://api.github.com" + path, {
        method: config.method || "GET",
        headers: headers,
        cache: "no-store",
        body: config.body === undefined ? undefined : JSON.stringify(config.body)
      });
    } catch (networkError) {
      throw new Error("Cannot reach GitHub. Check your internet connection and try again.");
    }
    var result = {};
    try {
      result = await response.json();
    } catch (error) {
      result = {};
    }
    if (!response.ok) {
      throw new Error(result.message || "GitHub request failed (" + response.status + ").");
    }
    return result;
  }

  function utf8ToBase64(value) {
    var bytes = new TextEncoder().encode(value);
    var binary = "";
    for (var i = 0; i < bytes.length; i += 1) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }

  function base64ToUtf8(value) {
    var binary = atob(String(value || "").replace(/\s/g, ""));
    var bytes = new Uint8Array(binary.length);
    for (var i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  }

  async function githubReadContent() {
    var result = await githubRequest(
      "/repos/" + GITHUB_REPO + "/contents/" + CONTENT_PATH + "?ref=" + GITHUB_BRANCH + "&t=" + Date.now()
    );
    return { data: JSON.parse(base64ToUtf8(result.content)), sha: result.sha };
  }

  function describeChanges(before, after) {
    if (!before) return "Admin: create site content";
    var changes = [];
    function changed(key) {
      return JSON.stringify(before[key]) !== JSON.stringify(after[key]);
    }
    var labels = {
      companyName: "company name",
      tagline: "description",
      logoUrl: "logo",
      heroImageUrl: "main image",
      primaryColor: "color",
      defaultLanguage: "language",
      badges: "badges",
      heroCtas: "hero buttons",
      footerLinks: "footer links",
      socialLinks: "social links",
      footerOrder: "footer order",
      contactBlock: "contact block",
      newsletterBlock: "newsletter block",
      translations: "translations",
      textOverrides: "text",
      textOverridesByLanguage: "text",
      imageOverrides: "images"
    };
    Object.keys(labels).forEach(function (key) {
      if (changed(key)) changes.push(labels[key]);
    });

    var beforeSections = Array.isArray(before.sections) ? before.sections : [];
    var afterSections = Array.isArray(after.sections) ? after.sections : [];
    var byId = {};
    beforeSections.forEach(function (section) {
      byId[section.id] = section;
    });
    var seen = {};
    afterSections.forEach(function (section) {
      seen[section.id] = true;
      var old = byId[section.id];
      if (!old) changes.push("add section " + (section.title || section.id));
      else if (JSON.stringify(old) !== JSON.stringify(section)) {
        changes.push("section " + (section.title || section.id));
      }
    });
    beforeSections.forEach(function (section) {
      if (!seen[section.id]) changes.push("remove section " + (section.title || section.id));
    });

    if (!changes.length) return "Admin: save content";
    var message = "Admin: change " + changes.slice(0, 8).join(", ");
    if (changes.length > 8) message += " +" + (changes.length - 8) + " more";
    return message.slice(0, 150);
  }

  async function doGithubSave(data) {
    var payload = JSON.stringify(data, null, 2);
    if (payload.length > 900000) {
      throw new Error("Content is too large for GitHub (over 900 KB). Use smaller images.");
    }
    var lastError = null;
    for (var attempt = 0; attempt < 5; attempt += 1) {
      var sha = "";
      var currentData = null;
      try {
        var current = await githubReadContent();
        sha = current.sha || "";
        currentData = current.data;
      } catch (error) {
        // File may not exist yet; create it.
      }
      var body = {
        message: describeChanges(currentData, data),
        content: utf8ToBase64(payload),
        branch: GITHUB_BRANCH
      };
      if (sha) body.sha = sha;
      try {
        await githubRequest("/repos/" + GITHUB_REPO + "/contents/" + CONTENT_PATH, {
          method: "PUT",
          body: body
        });
        return new Date().toISOString();
      } catch (error) {
        lastError = error;
        if (!/does not match|but expected|409|422|conflict|already exists|sha/i.test(error.message)) {
          throw error;
        }
        // Another save may already have written this exact content.
        try {
          var latest = await githubReadContent();
          if (JSON.stringify(latest.data) === JSON.stringify(data)) {
            return new Date().toISOString();
          }
        } catch (readError) {
          // keep retrying
        }
        await new Promise(function (resolve) {
          setTimeout(resolve, 400 * Math.pow(2, attempt) + Math.floor(Math.random() * 300));
        });
      }
    }
    throw new Error(
      "The file changed on GitHub while saving. Press Save again." +
      (lastError ? " (" + lastError.message + ")" : "")
    );
  }

  var githubSaveQueue = Promise.resolve();

  function githubSaveContent(data) {
    var run = function () {
      return doGithubSave(data);
    };
    var next = githubSaveQueue.then(run, run);
    githubSaveQueue = next.then(
      function () {},
      function () {}
    );
    return next;
  }

  async function listContentVersions() {
    if (!githubMode()) return [];
    var commits = await githubRequest(
      "/repos/" + GITHUB_REPO + "/commits?path=" + CONTENT_PATH + "&per_page=15&t=" + Date.now()
    );
    return (commits || []).map(function (commit) {
      return {
        id: commit.sha,
        date: (commit.commit && commit.commit.author && commit.commit.author.date) || "",
        message: (commit.commit && commit.commit.message) || ""
      };
    });
  }

  async function restoreContentVersion(id) {
    if (!githubMode()) {
      throw new Error("Version history is available on the GitHub Pages admin.");
    }
    var result = await githubRequest(
      "/repos/" + GITHUB_REPO + "/contents/" + CONTENT_PATH + "?ref=" + encodeURIComponent(id) + "&t=" + Date.now()
    );
    var data = JSON.parse(base64ToUtf8(result.content));
    await doGithubSave(data);
    return data;
  }

  async function loadCommittedContent(defaultData, normalizeData) {
    try {
      var apiResponse = await fetch(
        "https://api.github.com/repos/" + GITHUB_REPO + "/contents/" + CONTENT_PATH +
          "?ref=" + GITHUB_BRANCH + "&t=" + Date.now(),
        {
          cache: "no-store",
          headers: githubToken()
            ? { Accept: "application/vnd.github.raw", Authorization: "Bearer " + githubToken() }
            : { Accept: "application/vnd.github.raw" }
        }
      );
      if (apiResponse.ok) {
        return normalizeData(await apiResponse.json());
      }
    } catch (error) {
      // Fall through to the other sources.
    }
    var sources = [
      "https://raw.githubusercontent.com/" + GITHUB_REPO + "/" + GITHUB_BRANCH + "/" + CONTENT_PATH,
      "./content/site-content.json"
    ];
    for (var i = 0; i < sources.length; i += 1) {
      try {
        var response = await fetch(sources[i] + "?v=" + Date.now(), { cache: "no-store" });
        if (!response.ok) continue;
        return normalizeData(await response.json());
      } catch (error) {
        // Try the next source.
      }
    }
    return normalizeData(defaultData);
  }

  async function checkGithubToken() {
    if (!githubToken()) return false;
    try {
      await githubRequest("/user");
      return true;
    } catch (error) {
      if (/401|Bad credentials/i.test(error.message)) {
        localStorage.removeItem(GITHUB_TOKEN_KEY);
        return false;
      }
      throw error;
    }
  }

  window.HaiApi = {
    adminEmail: ADMIN_EMAIL,
    isGithubMode: githubMode,
    hasGithubToken: function () {
      return Boolean(githubToken());
    },
    forgetGithubToken: function () {
      localStorage.removeItem(GITHUB_TOKEN_KEY);
    },
    async saveGithubToken(token) {
      var value = String(token || "").trim();
      if (!value) throw new Error("Enter your password.");
      localStorage.setItem(GITHUB_TOKEN_KEY, value);
      try {
        await githubRequest("/user");
      } catch (error) {
        localStorage.removeItem(GITHUB_TOKEN_KEY);
        throw error;
      }
      return true;
    },
    isConfigured: function () {
      if (githubMode()) return true;
      // On GitHub Pages we need a deployed HTTPS API URL (or a tunnel to XAMPP).
      // On localhost/other hosts the API is served from the same origin.
      return !isGithubPagesHost() || Boolean(window.HAI_API_BASE);
    },
    async checkGithubToken() {
      return checkGithubToken();
    },
    async isAdmin() {
      if (githubMode()) {
        try {
          return await checkGithubToken();
        } catch (error) {
          return false;
        }
      }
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
      if (githubMode()) {
        return loadCommittedContent(defaultData, normalizeData);
      }
      var result = await request("/api/content");
      return normalizeData(result.data || defaultData);
    },
    async saveContent(data, normalizeData) {
      if (githubMode()) {
        var normalized = normalizeData(data);
        await githubSaveContent(normalized);
        return normalized;
      }
      var result = await request("/api/content", {
        method: "PUT",
        body: normalizeData(data)
      });
      return normalizeData(result.data);
    },
    listContentVersions: listContentVersions,
    restoreContentVersion: restoreContentVersion,
    async signIn(password, email) {
      if (githubMode()) {
        var token = String(password || "").trim();
        var cleanEmail = String(email || "").trim().toLowerCase();
        if (!token) throw new Error("Enter your GitHub token.");
        if (cleanEmail && cleanEmail !== ADMIN_EMAIL) {
          throw new Error("Use the admin email " + ADMIN_EMAIL + ".");
        }
        localStorage.setItem(GITHUB_TOKEN_KEY, token);
        try {
          await githubRequest("/user");
        } catch (error) {
          localStorage.removeItem(GITHUB_TOKEN_KEY);
          throw error;
        }
        localStorage.setItem(AUTH_EMAIL_KEY, cleanEmail || ADMIN_EMAIL);
        return { token: token, email: cleanEmail || ADMIN_EMAIL };
      }
      var result = await request("/api/auth/login", {
        method: "POST",
        body: { password: password, email: email || ADMIN_EMAIL }
      });
      localStorage.setItem(AUTH_TOKEN_KEY, result.token);
      localStorage.setItem(AUTH_EMAIL_KEY, result.email || email || ADMIN_EMAIL);
      return result;
    },
    async signOut() {
      if (githubMode()) {
        // The GitHub token is a device credential: keep it so the next login
        // only asks for email and password.
        localStorage.removeItem(AUTH_EMAIL_KEY);
        return;
      }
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
