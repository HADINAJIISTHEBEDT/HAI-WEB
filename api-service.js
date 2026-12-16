(function () {
  "use strict";

  var CONTENT_ID = "main";
  var AUTH_KEY = "hai_admin_unlocked";
  var config = window.HAI_SUPABASE_CONFIG || {};
  var sdk = window.supabase;
  var client =
    sdk &&
    typeof sdk.createClient === "function" &&
    config.url &&
    config.publishableKey
      ? sdk.createClient(config.url, config.publishableKey)
      : null;

  function requireClient() {
    if (!client) {
      throw new Error("Supabase is not configured. Check supabase-config.js.");
    }
    return client;
  }

  async function loadContent(defaultData, normalizeData) {
    var result = await requireClient()
      .from("site_content")
      .select("payload")
      .eq("id", CONTENT_ID)
      .maybeSingle();

    if (result.error) throw result.error;
    return normalizeData(result.data ? result.data.payload : defaultData);
  }

  async function saveContent(data, normalizeData) {
    var normalized = normalizeData(data);
    var result = await requireClient()
      .from("site_content")
      .upsert(
        {
          id: CONTENT_ID,
          payload: normalized,
          updated_at: new Date().toISOString()
        },
        { onConflict: "id" }
      )
      .select("payload")
      .single();

    if (result.error) throw result.error;
    return normalizeData(result.data.payload || normalized);
  }

  async function isAdmin() {
    var current = requireClient();
    var userResult = await current.auth.getUser();
    if (userResult.error) throw userResult.error;
    if (!userResult.data.user) return false;

    var adminResult = await current
      .from("site_admins")
      .select("user_id")
      .eq("user_id", userResult.data.user.id)
      .maybeSingle();

    if (adminResult.error) throw adminResult.error;
    return Boolean(adminResult.data);
  }

  async function signIn(email, password) {
    var current = requireClient();
    var result = await current.auth.signInWithPassword({
      email: email,
      password: password
    });

    if (result.error) throw result.error;

    try {
      if (!(await isAdmin())) {
        throw new Error("This account is not authorized to edit the website.");
      }
      return result.data;
    } catch (error) {
      await current.auth.signOut();
      throw error;
    }
  }

  async function signOut() {
    try {
      var result = await requireClient().auth.signOut();
      if (result.error) throw result.error;
    } finally {
      localStorage.removeItem(AUTH_KEY);
    }
  }

  window.HaiApi = {
    isConfigured: function () {
      return Boolean(client);
    },
    isAdmin: isAdmin,
    loadContent: loadContent,
    saveContent: saveContent,
    signIn: signIn,
    signOut: signOut
  };
})();
