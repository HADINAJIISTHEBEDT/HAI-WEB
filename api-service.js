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

  // GitHub Pages without Supabase/API: the admin saves straight into the repo.
  function githubMode() {
    return isGithubPagesHost() && !window.HAI_API_BASE && !window.HAI_SUPABASE;
  }

  function supabaseConfig() {
    var cfg = window.HAI_SUPABASE;
    return cfg && cfg.url && cfg.anonKey ? cfg : null;
  }

  function supabaseMode() {
    return Boolean(supabaseConfig() && !window.HAI_API_BASE);
  }

  async function supabaseRequest(path, options) {
    var cfg = supabaseConfig();
    var config = options || {};
    var headers = {
      apikey: cfg.anonKey,
      Authorization: "Bearer " + (localStorage.getItem(AUTH_TOKEN_KEY) || cfg.anonKey),
      Accept: "application/json"
    };
    if (config.anonymous) headers.Authorization = "Bearer " + cfg.anonKey;
    if (config.headers) {
      Object.keys(config.headers).forEach(function (key) {
        headers[key] = config.headers[key];
      });
    }
    if (config.body !== undefined) headers["Content-Type"] = "application/json";
    var response;
    try {
      response = await fetch(String(cfg.url).replace(/\/+$/, "") + path, {
        method: config.method || "GET",
        headers: headers,
        body: config.body === undefined ? undefined : JSON.stringify(config.body)
      });
    } catch (networkError) {
      throw new Error(
        "Cannot reach Supabase at " + cfg.url +
        ". Check your internet connection and that your Supabase project is active."
      );
    }
    var result = null;
    try {
      result = await response.json();
    } catch (error) {
      result = null;
    }
    if (!response.ok) {
      throw new Error(
        (result && (result.error_description || result.error || result.message)) ||
        "Supabase request failed (" + response.status + ")."
      );
    }
    return result;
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

  function shortText(value, max) {
    var text = String(value == null ? "" : value).replace(/\s+/g, " ").trim();
    if (!text) return "(empty)";
    var limit = max || 40;
    return text.length > limit ? text.slice(0, limit) + "…" : text;
  }

  function describeChanges(before, after) {
    if (!before) return "Admin: create site content";
    var out = [];
    function push(label) {
      if (label && out.indexOf(label) < 0) out.push(label);
    }
    function fieldDiff(oldObj, newObj, key, name) {
      var a = oldObj ? oldObj[key] : undefined;
      var b = newObj ? newObj[key] : undefined;
      if (JSON.stringify(a) === JSON.stringify(b)) return;
      if (typeof a === "string" || typeof b === "string") {
        push(name + ': "' + shortText(a) + '" → "' + shortText(b) + '"');
      } else {
        push(name + " changed");
      }
    }
    function mapDiff(oldMap, newMap, name) {
      oldMap = oldMap || {};
      newMap = newMap || {};
      var keys = {};
      Object.keys(oldMap).forEach(function (key) { keys[key] = true; });
      Object.keys(newMap).forEach(function (key) { keys[key] = true; });
      Object.keys(keys).forEach(function (key) {
        var a = oldMap[key];
        var b = newMap[key];
        if (JSON.stringify(a) === JSON.stringify(b)) return;
        push(name + ': "' + shortText(a) + '" → "' + shortText(b) + '"');
      });
    }
    function linkArrayDiff(oldList, newList, name) {
      oldList = Array.isArray(oldList) ? oldList : [];
      newList = Array.isArray(newList) ? newList : [];
      var max = Math.max(oldList.length, newList.length);
      for (var i = 0; i < max; i += 1) {
        var a = oldList[i];
        var b = newList[i];
        if (JSON.stringify(a) === JSON.stringify(b)) continue;
        var label = (b && b.label) || (a && a.label) || name + " " + (i + 1);
        if (!a) {
          push(name + " added " + label);
        } else if (!b) {
          push(name + " removed " + label);
        } else {
          var oldTarget = a.href || a.url || "";
          var newTarget = b.href || b.url || "";
          if (oldTarget !== newTarget) {
            push(name + " " + label + ': "' + shortText(oldTarget) + '" → "' + shortText(newTarget) + '"');
          } else {
            push(name + " " + label + " changed");
          }
        }
      }
    }

    fieldDiff(before, after, "companyName", "company name");
    fieldDiff(before, after, "tagline", "description");
    fieldDiff(before, after, "logoUrl", "logo");
    fieldDiff(before, after, "heroImageUrl", "main image");
    fieldDiff(before, after, "primaryColor", "color");
    fieldDiff(before, after, "defaultLanguage", "language");
    fieldDiff(before, after, "footerOrder", "footer order");
    fieldDiff(before, after, "contactBlock", "contact block");
    fieldDiff(before, after, "newsletterBlock", "newsletter block");

    linkArrayDiff(before.footerLinks, after.footerLinks, "footer");
    linkArrayDiff(before.socialLinks, after.socialLinks, "social");
    linkArrayDiff(before.heroCtas, after.heroCtas, "hero button");

    mapDiff(before.textOverrides, after.textOverrides, "text");
    Object.keys(after.textOverridesByLanguage || {}).forEach(function (lang) {
      mapDiff(
        (before.textOverridesByLanguage || {})[lang],
        after.textOverridesByLanguage[lang],
        lang + " text"
      );
    });
    mapDiff(before.imageOverrides, after.imageOverrides, "image");

    var beforeHa = before.heroAds || {};
    var afterHa = after.heroAds || {};
    if (!!beforeHa.enabled !== !!afterHa.enabled) {
      push(afterHa.enabled ? "hero ads enabled" : "hero ads disabled");
    }
    var beforeHaSlides = Array.isArray(beforeHa.slides) ? beforeHa.slides : [];
    var afterHaSlides = Array.isArray(afterHa.slides) ? afterHa.slides : [];
    var beforeHaById = {};
    beforeHaSlides.forEach(function (slide) { beforeHaById[slide.id] = slide; });
    var seenHa = {};
    afterHaSlides.forEach(function (slide) {
      seenHa[slide.id] = true;
      var old = beforeHaById[slide.id];
      var name = slide.title || "ad slide";
      if (!old) {
        push("hero ad added " + name);
        return;
      }
      ["title", "description", "imageUrl", "images", "videoUrl", "videoType", "buttonText", "buttonUrl", "fontFamily", "fontSize", "textColor", "bgColor"].forEach(function (key) {
        fieldDiff(old, slide, key, "hero ad " + name + " " + key);
      });
      if (!!old.enabled !== !!slide.enabled) {
        push("hero ad " + name + (slide.enabled === false ? " hidden" : " shown"));
      }
    });
    beforeHaSlides.forEach(function (slide) {
      if (!seenHa[slide.id]) push("hero ad removed " + (slide.title || "slide"));
    });

    var beforeSections = Array.isArray(before.sections) ? before.sections : [];
    var afterSections = Array.isArray(after.sections) ? after.sections : [];
    var byId = {};
    beforeSections.forEach(function (section) { byId[section.id] = section; });
    var seen = {};
    afterSections.forEach(function (section) {
      seen[section.id] = true;
      var old = byId[section.id];
      var name = section.title || section.id;
      if (!old) {
        push("added section " + name);
        return;
      }
      fieldDiff(old, section, "title", "section " + name + " title");
      fieldDiff(old, section, "description", "section " + name + " description");
      var oldItems = Array.isArray(old.items) ? old.items : [];
      var newItems = Array.isArray(section.items) ? section.items : [];
      var maxItems = Math.max(oldItems.length, newItems.length);
      for (var i = 0; i < maxItems; i += 1) {
        var a = oldItems[i];
        var b = newItems[i];
        if (JSON.stringify(a) === JSON.stringify(b)) continue;
        var cardName = (b && b.title) || (a && a.title) || "card " + (i + 1);
        if (!a) {
          push(name + ": added " + cardName);
        } else if (!b) {
          push(name + ": removed " + cardName);
        } else {
          ["title", "description", "url", "actionLabel", "videoUrl", "imageUrl"].forEach(function (key) {
            fieldDiff(a, b, key, name + " · " + cardName + " " + key);
          });
        }
      }
    });
    beforeSections.forEach(function (section) {
      if (!seen[section.id]) push("removed section " + (section.title || section.id));
    });

    if (!out.length) return "Admin: save content";
    var message = "Admin: " + out.slice(0, 6).join("; ");
    if (out.length > 6) message += " +" + (out.length - 6) + " more";
    return message.slice(0, 350);
  }

  async function doGithubSave(data) {
    var payload = JSON.stringify(data, null, 2);
    if (payload.length > 900000) {
      throw new Error("Content is too large for GitHub (over 900 KB). Use smaller images.");
    }
    var lastError = null;
    for (var attempt = 0; attempt < 5; attempt += 1) {
      var sha = lastSavedSha || "";
      var currentData = lastSavedData;
      if (!sha) {
        try {
          var current = await githubReadContent();
          sha = current.sha || "";
          currentData = current.data;
        } catch (error) {
          // File may not exist yet; create it.
        }
      }
      var body = {
        message: describeChanges(currentData, data),
        content: utf8ToBase64(payload),
        branch: GITHUB_BRANCH
      };
      if (sha) body.sha = sha;
      try {
        var result = await githubRequest("/repos/" + GITHUB_REPO + "/contents/" + CONTENT_PATH, {
          method: "PUT",
          body: body
        });
        lastSavedSha = (result && result.content && result.content.sha) || "";
        lastSavedData = data;
        return new Date().toISOString();
      } catch (error) {
        lastError = error;
        lastSavedSha = "";
        if (!/does not match|but expected|409|422|conflict|already exists|sha/i.test(error.message)) {
          throw error;
        }
        // Another save may already have written this exact content.
        try {
          var latest = await githubReadContent();
          if (JSON.stringify(latest.data) === JSON.stringify(data)) {
            lastSavedSha = latest.sha || "";
            lastSavedData = data;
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
  var lastSavedSha = "";
  var lastSavedData = null;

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

  var VERSIONS_CUTOFF_KEY = "hai_versions_hidden_before";

  function versionsCutoff() {
    try {
      return localStorage.getItem(VERSIONS_CUTOFF_KEY) || "";
    } catch (error) {
      return "";
    }
  }

  async function listContentVersions() {
    if (!githubMode()) return [];
    var commits = await githubRequest(
      "/repos/" + GITHUB_REPO + "/commits?path=" + CONTENT_PATH + "&per_page=15&t=" + Date.now()
    );
    var cutoff = versionsCutoff();
    var cutoffTime = cutoff ? new Date(cutoff).getTime() : 0;
    return (commits || [])
      .map(function (commit) {
        return {
          id: commit.sha,
          date: (commit.commit && commit.commit.author && commit.commit.author.date) || "",
          message: (commit.commit && commit.commit.message) || ""
        };
      })
      .filter(function (version) {
        return !cutoffTime || new Date(version.date).getTime() > cutoffTime;
      });
  }

  function hideContentVersions() {
    try {
      localStorage.setItem(VERSIONS_CUTOFF_KEY, new Date().toISOString());
    } catch (error) {}
  }

  function showAllContentVersions() {
    try {
      localStorage.removeItem(VERSIONS_CUTOFF_KEY);
    } catch (error) {}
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

  async function getContentVersion(id) {
    if (!githubMode()) {
      throw new Error("Version history is available on the GitHub Pages admin.");
    }
    var result = await githubRequest(
      "/repos/" + GITHUB_REPO + "/contents/" + CONTENT_PATH + "?ref=" + encodeURIComponent(id) + "&t=" + Date.now()
    );
    return JSON.parse(base64ToUtf8(result.content));
  }

  async function setLivePaused(paused, message) {
    if (!githubMode()) {
      throw new Error("Live pause is available on the GitHub Pages admin.");
    }
    var sha = "";
    try {
      var current = await githubRequest(
        "/repos/" + GITHUB_REPO + "/contents/content/site-status.json?ref=" + GITHUB_BRANCH + "&t=" + Date.now()
      );
      sha = current.sha || "";
    } catch (error) {
      // File may not exist yet; create it.
    }
    var data = {
      paused: !!paused,
      message: String(message || "The website is paused by the admin.").slice(0, 300),
      updatedAt: new Date().toISOString()
    };
    var body = {
      message: paused ? "Pause live website" : "Resume live website",
      content: utf8ToBase64(JSON.stringify(data, null, 2)),
      branch: GITHUB_BRANCH
    };
    if (sha) body.sha = sha;
    await githubRequest("/repos/" + GITHUB_REPO + "/contents/content/site-status.json", {
      method: "PUT",
      body: body
    });
    return data;
  }

  async function loadCommittedContent(defaultData, normalizeData) {
    var token = githubToken();
    var sources = [];
    var apiSource = {
      url:
        "https://api.github.com/repos/" + GITHUB_REPO + "/contents/" + CONTENT_PATH +
        "?ref=" + GITHUB_BRANCH,
      headers: token
        ? { Accept: "application/vnd.github.raw", Authorization: "Bearer " + token }
        : { Accept: "application/vnd.github.raw" }
    };
    var pagesSource = { url: "./content/site-content.json", headers: {} };
    var rawSource = {
      url: "https://raw.githubusercontent.com/" + GITHUB_REPO + "/" + GITHUB_BRANCH + "/" + CONTENT_PATH,
      headers: {}
    };
    if (token) {
      sources = [apiSource, pagesSource, rawSource];
    } else {
      sources = [pagesSource, apiSource, rawSource];
    }
    for (var i = 0; i < sources.length; i += 1) {
      try {
        var response = await fetch(
          sources[i].url + (sources[i].url.indexOf("?") >= 0 ? "&" : "?") + "t=" + Date.now(),
          { cache: "no-store", headers: sources[i].headers }
        );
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
    isSupabaseMode: supabaseMode,
    supabaseConfig: supabaseConfig,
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
      if (supabaseMode()) return true;
      // On GitHub Pages we need Supabase or a deployed HTTPS API URL.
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
        if (supabaseMode()) {
          await supabaseRequest("/auth/v1/user");
        } else {
          await request("/api/auth/session");
        }
        return true;
      } catch (error) {
        if (supabaseMode() || error.message === "Authentication required." ||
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
      if (supabaseMode()) {
        var rows = await supabaseRequest(
          "/rest/v1/site_content?id=eq.main&select=payload,updated_at&limit=1"
        );
        if (!rows || !rows.length) return normalizeData(defaultData);
        var payload = rows[0].payload;
        if (typeof payload === "string") {
          try {
            payload = JSON.parse(payload);
          } catch (error) {
            return normalizeData(defaultData);
          }
        }
        return normalizeData(payload || defaultData);
      }
      var result = await request("/api/content");
      return normalizeData(result.data || defaultData);
    },
    async saveContent(data, normalizeData) {
      var normalized = normalizeData(data);
      if (githubMode()) {
        await githubSaveContent(normalized);
        return normalized;
      }
      if (supabaseMode()) {
        await supabaseRequest("/rest/v1/site_content", {
          method: "POST",
          headers: { Prefer: "resolution=merge-duplicates,return=representation" },
          body: [{
            id: "main",
            payload: JSON.stringify(normalized),
            updated_at: new Date().toISOString()
          }]
        });
        return normalized;
      }
      var result = await request("/api/content", {
        method: "PUT",
        body: normalized
      });
      return normalizeData(result.data);
    },
    listContentVersions: listContentVersions,
    hideContentVersions: hideContentVersions,
    showAllContentVersions: showAllContentVersions,
    restoreContentVersion: restoreContentVersion,
    getContentVersion: getContentVersion,
    describeChanges: describeChanges,
    setLivePaused: setLivePaused,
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
      if (supabaseMode()) {
        var cfg = supabaseConfig();
        var supabaseEmail = String(email || ADMIN_EMAIL).trim().toLowerCase();
        if (!String(password || "").trim()) throw new Error("Enter your password.");
        var authResult;
        try {
          authResult = await supabaseRequest("/auth/v1/token?grant_type=password", {
            method: "POST",
            anonymous: true,
            body: { email: supabaseEmail, password: String(password) }
          });
        } catch (error) {
          if (/invalid login credentials|invalid email or password/i.test(error.message)) {
            throw new Error("Wrong email or password. Create your admin user in Supabase Authentication -> Users.");
          }
          throw error;
        }
        if (!authResult || !authResult.access_token) {
          throw new Error("Supabase sign-in did not return a session.");
        }
        localStorage.setItem(AUTH_TOKEN_KEY, authResult.access_token);
        localStorage.setItem(AUTH_EMAIL_KEY, (authResult.user && authResult.user.email) || supabaseEmail);
        return { token: authResult.access_token, email: (authResult.user && authResult.user.email) || supabaseEmail };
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
          if (supabaseMode()) {
            await supabaseRequest("/auth/v1/logout", { method: "POST" });
          } else {
            await request("/api/auth/logout", { method: "POST", body: {} });
          }
        }
      } catch (error) {
        // always clear local session
      } finally {
        localStorage.removeItem(AUTH_TOKEN_KEY);
        localStorage.removeItem(AUTH_EMAIL_KEY);
      }
    }
  };
})();
