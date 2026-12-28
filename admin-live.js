(function () {
  "use strict";

  var BUILD = "2026-12-28.10";
  try {
    console.log("HAI admin build " + BUILD);
  } catch (error) {}

  var AUTH_KEY = "hai_admin_unlocked";
  var STORAGE_KEY = "hai_site_content_local_v2";
  var params = new URLSearchParams(window.location.search);
  var wantsAdmin = params.get("admin") === "1";
  var unlocked = localStorage.getItem(AUTH_KEY) === "1";

  if (!wantsAdmin) return;

  if (!unlocked) {
    window.location.href = "./admin.html";
    return;
  }

  var dataApi = window.HaiSiteData;
  var siteData = null;
  var rerender = null;
  var historyPast = [];
  var historyFuture = [];
  var lastSerialized = "";
  var applyingHistory = false;
  var HISTORY_MAX = 60;
  var ADMIN_ARABIC_COPY = {
    "Admin Edit Mode": "وضع تحرير الموقع",
    "Click any text to edit. Drag ⋮⋮ to reorder. Save when done.": "انقر على أي نص لتعديله، واسحب ⋮⋮ لإعادة ترتيبه، ثم احفظ التغييرات.",
    Undo: "تراجع",
    Redo: "إعادة",
    "+ Button": "+ زر",
    "Add Section": "إضافة قسم",
    Settings: "الإعدادات",
    Logo: "الشعار",
    "Main Image": "الصورة الرئيسية",
    "Social Icons": "أيقونات التواصل",
    Save: "حفظ",
    "Add Photo": "إضافة صورة",
    "Add Btn": "إضافة زر",
    Lock: "قفل",
    "Click to change logo": "انقر لتغيير الشعار",
    "Click to change main image": "انقر لتغيير الصورة الرئيسية",
    "Click to replace image or icon": "انقر لاستبدال الصورة أو الأيقونة",
    "Nothing to undo.": "لا توجد تغييرات للتراجع عنها.",
    "Nothing to redo.": "لا توجد تغييرات لإعادتها.",
    Undone: "تم التراجع عن التغيير.",
    Redone: "تمت إعادة التغيير.",
    "Saved.": "تم الحفظ.",
    "Text updated.": "تم تحديث النص.",
    "Could not update text.": "تعذّر تحديث النص.",
    "Image or icon updated.": "تم تحديث الصورة أو الأيقونة.",
    "Logo updated.": "تم تحديث الشعار.",
    "Main image updated.": "تم تحديث الصورة الرئيسية."
  };

  function localizeAdminCopy(value) {
    return currentLanguage() === "ar" ? ADMIN_ARABIC_COPY[value] || value : value;
  }

  function loadSiteData() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return dataApi.normalize(JSON.parse(raw));
    } catch (error) {}
    return dataApi.clone(dataApi.DEFAULT_SITE_DATA);
  }

  function updateUndoRedoButtons() {
    var undoBtn = document.querySelector("#admin-undo");
    var redoBtn = document.querySelector("#admin-redo");
    if (undoBtn) undoBtn.disabled = !historyPast.length;
    if (redoBtn) redoBtn.disabled = !historyFuture.length;
  }

  function rememberHistoryBeforeWrite() {
    if (applyingHistory) return;
    var next = JSON.stringify(siteData);
    if (!lastSerialized) {
      lastSerialized = next;
      return;
    }
    if (lastSerialized === next) return;
    try {
      historyPast.push(JSON.parse(lastSerialized));
    } catch (error) {
      historyPast.push(dataApi.clone(JSON.parse(lastSerialized)));
    }
    if (historyPast.length > HISTORY_MAX) historyPast.shift();
    historyFuture = [];
  }

  function saveSiteData() {
    siteData = dataApi.normalize(siteData);
    rememberHistoryBeforeWrite();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(siteData));
    lastSerialized = JSON.stringify(siteData);
    updateUndoRedoButtons();
    scheduleServerSync();
  }

  var serverSyncTimer = null;
  function scheduleServerSync() {
    if (serverSyncTimer) window.clearTimeout(serverSyncTimer);
    serverSyncTimer = window.setTimeout(function () {
      serverSyncTimer = null;
      syncToServer();
    }, 900);
  }

  function syncToServer() {
    if (!window.HaiApi) {
      toast("API not loaded.", true);
      return Promise.resolve(false);
    }
    if (window.HaiSiteContentLoadFailed) {
      toast("Could not load saved site content. Reload before saving.", true);
      return Promise.resolve(false);
    }
    var sentSnapshot = JSON.stringify(siteData);
    return window.HaiApi.saveContent(siteData, dataApi.normalize)
      .then(function (saved) {
        if (JSON.stringify(siteData) === sentSnapshot) {
          siteData = saved;
          localStorage.setItem(STORAGE_KEY, JSON.stringify(siteData));
          lastSerialized = JSON.stringify(siteData);
        } else {
          // Edits happened while saving; keep them and save again.
          scheduleServerSync();
        }
        toast(
          window.HaiApi.isGithubMode && window.HaiApi.isGithubMode()
            ? "Saved. Site updates in about a minute."
            : "Saved to database."
        );
        return true;
      })
      .catch(function (error) {
        toast("Database save failed: " + error.message, true);
        return false;
      });
  }

  function undoChange() {
    if (!historyPast.length) {
      toast("Nothing to undo.");
      return;
    }
    historyFuture.push(dataApi.clone(siteData));
    applyingHistory = true;
    siteData = dataApi.normalize(historyPast.pop());
    localStorage.setItem(STORAGE_KEY, JSON.stringify(siteData));
    lastSerialized = JSON.stringify(siteData);
    applyingHistory = false;
    if (typeof rerender === "function") rerender(siteData);
    updateUndoRedoButtons();
    toast("Undone");
  }

  function redoChange() {
    if (!historyFuture.length) {
      toast("Nothing to redo.");
      return;
    }
    historyPast.push(dataApi.clone(siteData));
    applyingHistory = true;
    siteData = dataApi.normalize(historyFuture.pop());
    localStorage.setItem(STORAGE_KEY, JSON.stringify(siteData));
    lastSerialized = JSON.stringify(siteData);
    applyingHistory = false;
    if (typeof rerender === "function") rerender(siteData);
    updateUndoRedoButtons();
    toast("Redone");
  }

  function toast(message, isError) {
    var box = document.querySelector("#admin-live-toast");
    if (!box) return;
    if (box.clearTimer) window.clearTimeout(box.clearTimer);
    box.textContent = localizeAdminCopy(message);
    box.style.color = isError ? "#ff8ea6" : "#9bd0ff";
    box.clearTimer = window.setTimeout(function () {
      box.textContent = localizeAdminCopy("Click any text to edit. Press Save when done.");
      box.style.color = "";
      box.clearTimer = null;
    }, 5000);
  }

  function findSection(sectionId) {
    return (siteData.sections || []).find(function (section) {
      return section.id === sectionId;
    });
  }

  function currentLanguage() {
    return window.HaiSiteApp && typeof window.HaiSiteApp.getCurrentLanguage === "function"
      ? window.HaiSiteApp.getCurrentLanguage()
      : "en";
  }

  function setLocalizedField(target, field, value) {
    var lang = currentLanguage();
    if (lang === "en") target[field] = value;
    if (!target.i18n || typeof target.i18n !== "object") target.i18n = {};
    if (!target.i18n[lang] || typeof target.i18n[lang] !== "object") target.i18n[lang] = {};
    target.i18n[lang][field] = value;
  }

  function setTranslationValue(group, field, value) {
    var lang = currentLanguage();
    if (!siteData.translations) siteData.translations = {};
    if (!siteData.translations[lang]) siteData.translations[lang] = {};
    siteData.translations[lang][group] = siteData.translations[lang][group] || {};
    siteData.translations[lang][group][field] = value;
  }

  function currentFreeTextOverrides() {
    var lang = currentLanguage();
    if (lang === "en") return siteData.textOverrides || {};
    return (siteData.textOverridesByLanguage && siteData.textOverridesByLanguage[lang]) || {};
  }

  function refresh() {
    saveSiteData();
    if (typeof rerender === "function") {
      rerender(siteData);
    }
    toast("Saved.");
  }

  function readFileAsDataUrl(file, callback) {
    var reader = new FileReader();
    reader.onload = function () {
      callback(reader.result);
    };
    reader.readAsDataURL(file);
  }

  function pickImageFile(callback) {
    var input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.addEventListener("change", function () {
      var file = input.files && input.files[0];
      if (!file) return;
      readFileAsDataUrl(file, callback);
    });
    input.click();
  }

  // Ad photos are resized/compressed so GitHub saves always succeed.
  function pickAdPhotoFile(callback) {
    var input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.addEventListener("change", function () {
      var file = input.files && input.files[0];
      if (!file) return;
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        try {
          var max = 1280;
          var scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
          var canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
          canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
          var ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          URL.revokeObjectURL(url);
          callback(canvas.toDataURL("image/jpeg", 0.82));
        } catch (error) {
          URL.revokeObjectURL(url);
          readFileAsDataUrl(file, callback);
        }
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        readFileAsDataUrl(file, callback);
      };
      img.src = url;
    });
    input.click();
  }

  function addPhotoAdSlide(dataUrl) {
    if (!siteData.heroAds) siteData.heroAds = { enabled: true, slides: [] };
    if (!siteData.heroAds.slides) siteData.heroAds.slides = [];
    siteData.heroAds.slides.push({
      id: dataApi.createId("ha"),
      title: "New Ad",
      description: "",
      imageUrl: dataUrl,
      images: [dataUrl],
      videoUrl: "",
      videoType: "youtube",
      buttonText: "Learn More",
      buttonUrl: "#contact",
      fontFamily: "system-ui",
      fontSize: "1.15rem",
      textColor: "#ffffff",
      bgColor: "rgba(0, 0, 0, 0.5)",
      sortOrder: siteData.heroAds.slides.length,
      enabled: true
    });
    siteData.heroAds.enabled = true;
    refresh();
    toast("Photo ad added. Press Save to publish.");
  }

  function addSection() {
    siteData.sections.push({
      id: dataApi.createId("section"),
      type: "custom",
      title: "New Section",
      description: "Click to edit this section.",
      enabled: true,
      items: [
        {
          title: "New Card",
          description: "Click to edit this card.",
          actionType: "link",
          actionLabel: "Open Link",
          url: "https://",
          videoUrl: "",
          imageUrl: ""
        }
      ]
    });
    refresh();
    toast("Section added.");
  }

  function deleteSection(sectionId) {
    var index = (siteData.sections || []).findIndex(function (section) {
      return section.id === sectionId;
    });
    if (index < 0) return;
    if (!window.confirm("Delete this section?")) return;
    siteData.sections.splice(index, 1);
    refresh();
    toast("Section deleted.");
  }

  function duplicateSection(sectionId) {
    var section = findSection(sectionId);
    if (!section) return;
    var copy = dataApi.clone(section);
    copy.id = dataApi.createId("section");
    copy.title = (section.title || "Section") + " (Copy)";
    var index = siteData.sections.findIndex(function (s) {
      return s.id === sectionId;
    });
    siteData.sections.splice(index + 1, 0, copy);
    refresh();
    toast("Section duplicated.");
  }

  function moveSection(sectionId, direction) {
    var index = siteData.sections.findIndex(function (s) {
      return s.id === sectionId;
    });
    if (index < 0) return;
    var next = index + direction;
    if (next < 0 || next >= siteData.sections.length) return;
    var temp = siteData.sections[index];
    siteData.sections[index] = siteData.sections[next];
    siteData.sections[next] = temp;
    refresh();
    toast("Section moved.");
  }

  function addItem(sectionId) {
    var section = findSection(sectionId);
    if (!section) return;
    if (!Array.isArray(section.items)) section.items = [];
    section.items.push({
      title: "New Card",
      description: "Click to edit this card.",
      actionType: "link",
      actionLabel: "Open Link",
      url: "https://",
      videoUrl: "",
      imageUrl: ""
    });
    refresh();
    toast("Card added.");
  }

  function deleteItem(sectionId, itemIndex) {
    var section = findSection(sectionId);
    var idx = Number(itemIndex);
    if (!section || !section.items || !section.items[idx]) return;
    if (!window.confirm("Delete this card?")) return;
    section.items.splice(idx, 1);
    refresh();
    toast("Card deleted.");
  }

  function duplicateItem(sectionId, itemIndex) {
    var section = findSection(sectionId);
    var idx = Number(itemIndex);
    if (!section || !section.items || !section.items[idx]) return;
    var copy = dataApi.clone(section.items[idx]);
    copy.title = (copy.title || "Card") + " (Copy)";
    section.items.splice(idx + 1, 0, copy);
    refresh();
    toast("Card duplicated.");
  }

  function moveItem(sectionId, itemIndex, direction) {
    var section = findSection(sectionId);
    var idx = Number(itemIndex);
    if (!section || !section.items || !section.items[idx]) return;
    var next = idx + direction;
    if (next < 0 || next >= section.items.length) return;
    var temp = section.items[idx];
    section.items[idx] = section.items[next];
    section.items[next] = temp;
    refresh();
    toast("Card moved.");
  }

  function moveInArray(list, fromIndex, toIndex) {
    if (!Array.isArray(list)) return false;
    var from = Number(fromIndex);
    var to = Number(toIndex);
    if (Number.isNaN(from) || Number.isNaN(to) || from < 0 || from >= list.length) return false;
    if (to < 0) to = 0;
    if (to > list.length) to = list.length;
    // insert mode: to is "before this index" in the list before removal
    if (to === from || to === from + 1) return false;
    var item = list.splice(from, 1)[0];
    if (to > from) to -= 1;
    list.splice(to, 0, item);
    return true;
  }

  function reorderList(payload) {
    var group = payload.group;
    var fromIndex = payload.fromIndex;
    var toIndex = payload.toIndex;
    var moved = false;

    if (group === "items") {
      var section = findSection(payload.sectionId);
      if (!section) return;
      moved = moveInArray(section.items, fromIndex, toIndex);
    } else if (group === "sections") {
      moved = moveInArray(siteData.sections, fromIndex, toIndex);
    } else if (group === "ctas") {
      moved = moveInArray(siteData.heroCtas, fromIndex, toIndex);
    } else if (group === "badges") {
      moved = moveInArray(siteData.badges, fromIndex, toIndex);
    } else if (group === "footer") {
      moved = moveInArray(siteData.footerLinks, fromIndex, toIndex);
    } else if (group === "social") {
      moved = moveInArray(siteData.socialLinks, fromIndex, toIndex);
    } else if (group === "footer-cols") {
      if (!Array.isArray(siteData.footerOrder) || !siteData.footerOrder.length) {
        siteData.footerOrder = ["brand", "links", "social"];
      }
      moved = moveInArray(siteData.footerOrder, fromIndex, toIndex);
    } else if (group === "section-btns") {
      var btnSection = findSection(payload.sectionId);
      if (!btnSection) return;
      if (!Array.isArray(btnSection.buttons)) btnSection.buttons = [];
      moved = moveInArray(btnSection.buttons, fromIndex, toIndex);
    }

    if (!moved) return;
    refresh();
    toast("Pasted in place.");
  }

  function sectionLinkOptions(selectedHref) {
    var options =
      '<option value="">Custom / other...</option>' +
      '<option value="#contact-form-section">#contact-form-section (Message form)</option>' +
      '<option value="#newsletter-section">#newsletter-section (Newsletter)</option>';
    (siteData.sections || []).forEach(function (section) {
      if (section.enabled === false) return;
      var value = "#" + section.id;
      var selected = selectedHref === value ? " selected" : "";
      options +=
        '<option value="' +
        value +
        '"' +
        selected +
        ">" +
        value +
        " — " +
        (section.title || section.id) +
        "</option>";
    });
    return options;
  }

  function cardLinkOptions(sectionId, selectedHref) {
    var section = findSection(sectionId);
    var options = '<option value="">Select a card...</option>';
    if (!section || !Array.isArray(section.items)) return options;
    section.items.forEach(function (item, index) {
      var value = "#" + section.id + "/card/" + index;
      var selected = selectedHref === value ? " selected" : "";
      var label = (item && item.title) || "Card " + (index + 1);
      options +=
        '<option value="' +
        value +
        '"' +
        selected +
        ">" +
        label +
        " (" +
        value +
        ")</option>";
    });
    return options;
  }

  function allCardsLinkOptions(selectedHref) {
    var options = '<option value="">Select a card from any section...</option>';
    (siteData.sections || []).forEach(function (section) {
      if (section.enabled === false || !Array.isArray(section.items)) return;
      section.items.forEach(function (item, index) {
        var value = "#" + section.id + "/card/" + index;
        var selected = selectedHref === value ? " selected" : "";
        var label = (item && item.title) || "Card " + (index + 1);
        options +=
          '<option value="' +
          value +
          '"' +
          selected +
          ">[" +
          (section.title || section.id) +
          "] " +
          label +
          " — " +
          value +
          "</option>";
      });
    });
    return options;
  }

  function sectionOnlyOptions(selectedHref) {
    var options = '<option value="">Select a section...</option>';
    options +=
      '<option value="#contact-form-section"' +
      (selectedHref === "#contact-form-section" ? " selected" : "") +
      ">Message form — #contact-form-section</option>";
    options +=
      '<option value="#newsletter-section"' +
      (selectedHref === "#newsletter-section" ? " selected" : "") +
      ">Newsletter — #newsletter-section</option>";
    (siteData.sections || []).forEach(function (section) {
      if (section.enabled === false) return;
      var value = "#" + section.id;
      var selected = selectedHref === value ? " selected" : "";
      options +=
        '<option value="' +
        value +
        '"' +
        selected +
        ">" +
        (section.title || section.id) +
        " — " +
        value +
        "</option>";
    });
    return options;
  }

  function parseCtaTarget(href) {
    var raw = String(href || "").trim();
    var cardMatch = raw.match(/^#([^/#\s]+)\/card\/(\d+)$/i);
    if (cardMatch) {
      return { type: "card", sectionId: cardMatch[1], cardIndex: Number(cardMatch[2]), href: raw };
    }
    if (raw.charAt(0) === "#") {
      var sid = raw.slice(1);
      var isSection =
        sid === "contact-form-section" ||
        sid === "newsletter-section" ||
        (siteData.sections || []).some(function (s) {
          return s.id === sid;
        });
      if (isSection) return { type: "section", sectionId: sid, href: raw };
    }
    return { type: "custom", href: raw || "#" };
  }

  function setCardImage(sectionId, itemIndex) {
    var section = findSection(sectionId);
    var idx = Number(itemIndex);
    if (!section || !section.items || !section.items[idx]) return;
    pickImageFile(function (dataUrl) {
      section.items[idx].imageUrl = dataUrl;
      if (!section.items[idx].actionType || section.items[idx].actionType === "none") {
        section.items[idx].actionType = "image";
        section.items[idx].actionLabel = "View Image";
      }
      refresh();
      toast("Card image updated.");
    });
  }

  function setSiteImage(kind) {
    pickImageFile(function (dataUrl) {
      if (kind === "logo") siteData.logoUrl = dataUrl;
      if (kind === "hero") siteData.heroImageUrl = dataUrl;
      refresh();
      toast(kind === "logo" ? "Logo updated." : "Main image updated.");
    });
  }

  function updateText(type, sectionId, itemIndex, value) {
    if (type === "company-name") {
      var lang = currentLanguage();
      if (lang === "en") siteData.companyName = value;
      if (!siteData.translations) siteData.translations = {};
      if (!siteData.translations[lang]) siteData.translations[lang] = {};
      siteData.translations[lang].companyName = value;
      return true;
    }
    if (type === "tagline") {
      var taglineLanguage = currentLanguage();
      if (taglineLanguage === "en") siteData.tagline = value;
      if (!siteData.translations) siteData.translations = {};
      if (!siteData.translations[taglineLanguage]) siteData.translations[taglineLanguage] = {};
      siteData.translations[taglineLanguage].tagline = value;
      return true;
    }
    if (type === "rights-text") {
      setTranslationValue("ui", "allRightsReserved", value);
      return true;
    }
    if (type === "contact-title") {
      siteData.contactBlock = siteData.contactBlock || {};
      setLocalizedField(siteData.contactBlock, "title", value);
      return true;
    }
    if (type === "contact-description") {
      siteData.contactBlock = siteData.contactBlock || {};
      setLocalizedField(siteData.contactBlock, "description", value);
      return true;
    }
    if (type === "contact-button") {
      siteData.contactBlock = siteData.contactBlock || {};
      setLocalizedField(siteData.contactBlock, "buttonText", value);
      return true;
    }
    if (type === "news-title") {
      siteData.newsletterBlock = siteData.newsletterBlock || {};
      setLocalizedField(siteData.newsletterBlock, "title", value);
      return true;
    }
    if (type === "news-description") {
      siteData.newsletterBlock = siteData.newsletterBlock || {};
      setLocalizedField(siteData.newsletterBlock, "description", value);
      return true;
    }
    if (type === "news-button") {
      siteData.newsletterBlock = siteData.newsletterBlock || {};
      setLocalizedField(siteData.newsletterBlock, "buttonText", value);
      return true;
    }
    if (type === "badge-text") {
      var bIdx = Number(itemIndex);
      if (!siteData.badges || !siteData.badges[bIdx]) return false;
      setLocalizedField(siteData.badges[bIdx], "text", value);
      return true;
    }
    if (type === "cta-label") {
      var cIdx = Number(itemIndex);
      if (!siteData.heroCtas || !siteData.heroCtas[cIdx]) return false;
      setLocalizedField(siteData.heroCtas[cIdx], "label", value);
      return true;
    }
    if (type === "section-btn-label") {
      var sBtnSection = findSection(sectionId);
      var sbIdx = Number(itemIndex);
      if (!sBtnSection || !sBtnSection.buttons || !sBtnSection.buttons[sbIdx]) return false;
      setLocalizedField(sBtnSection.buttons[sbIdx], "label", value);
      return true;
    }
    if (type === "footer-label") {
      var fIdx = Number(itemIndex);
      if (!siteData.footerLinks || !siteData.footerLinks[fIdx]) return false;
      setLocalizedField(siteData.footerLinks[fIdx], "label", value);
      return true;
    }
    if (type === "free-text") {
      var key = sectionId || "";
      if (!key) return false;
      var lang = currentLanguage();
      if (lang === "en") {
        if (!siteData.textOverrides || typeof siteData.textOverrides !== "object") {
          siteData.textOverrides = {};
        }
        siteData.textOverrides[key] = value;
      } else {
        if (!siteData.textOverridesByLanguage || typeof siteData.textOverridesByLanguage !== "object") {
          siteData.textOverridesByLanguage = {};
        }
        if (!siteData.textOverridesByLanguage[lang]) siteData.textOverridesByLanguage[lang] = {};
        siteData.textOverridesByLanguage[lang][key] = value;
      }
      return true;
    }
    if (type === "social-label") {
      var sIdx = Number(itemIndex);
      if (!siteData.socialLinks || !siteData.socialLinks[sIdx]) return false;
      setLocalizedField(siteData.socialLinks[sIdx], "label", value);
      return true;
    }
    if (type === "custom-btn-label") {
      var cbIdx = Number(itemIndex);
      if (!siteData.customButtons || !siteData.customButtons[cbIdx]) return false;
      siteData.customButtons[cbIdx].label = value;
      return true;
    }
    if (type === "ha-title") {
      var idx = Number(itemIndex);
      if (!siteData.heroAds || !siteData.heroAds.slides || !siteData.heroAds.slides[idx]) return false;
      siteData.heroAds.slides[idx].title = value;
      return true;
    }
    if (type === "ha-desc") {
      var idx = Number(itemIndex);
      if (!siteData.heroAds || !siteData.heroAds.slides || !siteData.heroAds.slides[idx]) return false;
      siteData.heroAds.slides[idx].description = value;
      return true;
    }
    if (type === "ha-btn-text") {
      var idx = Number(itemIndex);
      if (!siteData.heroAds || !siteData.heroAds.slides || !siteData.heroAds.slides[idx]) return false;
      siteData.heroAds.slides[idx].buttonText = value;
      return true;
    }
    if (type === "sidebar-title") {
      setTranslationValue("ui", "sectionsMenu", value);
      return true;
    }
    if (type === "admin-link-text") {
      setTranslationValue("ui", "adminPanel", value);
      return true;
    }

    var section = findSection(sectionId);
    if (!section) return false;

    if (type === "section-title") {
      setLocalizedField(section, "title", value);
      return true;
    }
    if (type === "section-description") {
      setLocalizedField(section, "description", value);
      return true;
    }

    var idx = Number(itemIndex);
    if (!section.items || !section.items[idx]) return false;
    var item = section.items[idx];

    if (type === "item-title") {
      setLocalizedField(item, "title", value);
      return true;
    }
    if (type === "item-description") {
      setLocalizedField(item, "description", value);
      return true;
    }
    if (type === "item-action-label") {
      setLocalizedField(item, "actionLabel", value);
      return true;
    }
    return false;
  }

  function promptUrl(current) {
    return window.prompt("Enter URL", current || "https://");
  }

  function editCta(itemIndex) {
    var idx = Number(itemIndex);
    if (!siteData.heroCtas || !siteData.heroCtas[idx]) return;
    var cta = siteData.heroCtas[idx];
    var existing = document.querySelector("#cta-editor");
    if (existing) existing.remove();

    var target = parseCtaTarget(cta.href);
    var modal = document.createElement("div");
    modal.id = "cta-editor";
    modal.className = "card-link-editor";
    modal.innerHTML =
      '<div class="card-link-backdrop"></div>' +
      '<div class="card-link-panel">' +
      "<h3>Edit Button</h3>" +
      '<div class="field"><label>Name</label><input id="cta-name" placeholder="Contact Us" /></div>' +
      '<div class="field"><label>Opens</label>' +
      '<select id="cta-target-type">' +
      '<option value="section">Any section</option>' +
      '<option value="card">Any card in any section</option>' +
      '<option value="custom">Custom link / URL</option>' +
      "</select></div>" +
      '<div class="field" id="cta-section-field"><label>Section (all sections)</label>' +
      '<select id="cta-section">' +
      sectionOnlyOptions(target.type === "section" ? target.href : "") +
      "</select></div>" +
      '<div class="field" id="cta-card-field"><label>Card (all sections)</label>' +
      '<select id="cta-card">' +
      allCardsLinkOptions(target.type === "card" ? target.href : "") +
      "</select></div>" +
      '<div class="field" id="cta-href-field"><label>Custom link</label>' +
      '<input id="cta-href" placeholder="#about or https://..." /></div>' +
      '<p class="section-description" style="margin:0 0 0.8rem;font-size:0.82rem">' +
      "Pick any section (e.g. Contact) or any card from any section. Card links look like #services/card/0." +
      "</p>" +
      '<div class="field"><label>Style</label>' +
      '<select id="cta-style"><option value="primary">Primary</option><option value="soft">Soft</option></select></div>' +
      '<div class="mini-actions">' +
      '<button type="button" class="btn-primary" id="cta-save">Save</button>' +
      '<button type="button" class="btn-danger" id="cta-cancel">Cancel</button>' +
      "</div></div>";
    document.body.appendChild(modal);

    var typeSelect = modal.querySelector("#cta-target-type");
    var sectionSelect = modal.querySelector("#cta-section");
    var cardSelect = modal.querySelector("#cta-card");
    var hrefInput = modal.querySelector("#cta-href");

    modal.querySelector("#cta-name").value = cta.label || "";
    hrefInput.value = cta.href || "#";
    modal.querySelector("#cta-style").value = cta.style === "soft" ? "soft" : "primary";
    typeSelect.value = target.type === "card" || target.type === "section" || target.type === "custom"
      ? target.type
      : "section";

    function syncFields() {
      var type = typeSelect.value;
      modal.querySelector("#cta-section-field").style.display = type === "section" ? "" : "none";
      modal.querySelector("#cta-card-field").style.display = type === "card" ? "" : "none";
      modal.querySelector("#cta-href-field").style.display = type === "custom" ? "" : "none";
      if (type === "section" && sectionSelect.value) hrefInput.value = sectionSelect.value;
      if (type === "card" && cardSelect.value) hrefInput.value = cardSelect.value;
    }
    syncFields();

    typeSelect.addEventListener("change", syncFields);
    sectionSelect.addEventListener("change", function () {
      if (sectionSelect.value) hrefInput.value = sectionSelect.value;
    });
    cardSelect.addEventListener("change", function () {
      if (cardSelect.value) hrefInput.value = cardSelect.value;
    });

    modal.querySelector(".card-link-backdrop").addEventListener("click", function () {
      modal.remove();
    });
    modal.querySelector("#cta-cancel").addEventListener("click", function () {
      modal.remove();
    });
    modal.querySelector("#cta-save").addEventListener("click", function () {
      var name = modal.querySelector("#cta-name").value.trim() || "Button";
      var type = typeSelect.value;
      var href = "#";
      if (type === "section") {
        href = sectionSelect.value || "#";
        if (!href || href === "#") {
          toast("Pick a section.", true);
          return;
        }
      } else if (type === "card") {
        href = cardSelect.value || "#";
        if (!href || href === "#") {
          toast("Pick a card.", true);
          return;
        }
      } else {
        href = hrefInput.value.trim() || "#";
        if (href.charAt(0) !== "#" && href.indexOf("http") !== 0 && href.indexOf("mailto:") !== 0) {
          href = "#" + href.replace(/^#/, "");
        }
      }
      cta.label = name;
      cta.href = href;
      cta.style = modal.querySelector("#cta-style").value === "soft" ? "soft" : "primary";
      modal.remove();
      refresh();
      toast("Button saved.");
    });
  }

  function editFooterLink(itemIndex) {
    var idx = Number(itemIndex);
    if (!siteData.footerLinks || !siteData.footerLinks[idx]) return;
    var link = siteData.footerLinks[idx];
    var existing = document.querySelector("#footer-link-editor");
    if (existing) existing.remove();

    var target = parseCtaTarget(link.href);
    var modal = document.createElement("div");
    modal.id = "footer-link-editor";
    modal.className = "card-link-editor";
    modal.innerHTML =
      '<div class="card-link-backdrop"></div>' +
      '<div class="card-link-panel">' +
      "<h3>Edit Footer Link</h3>" +
      '<div class="field"><label>Name</label><input id="flink-name" placeholder="About Us" /></div>' +
      '<div class="field"><label>Opens</label>' +
      '<select id="flink-target-type">' +
      '<option value="section">Any section</option>' +
      '<option value="card">Any card in any section</option>' +
      '<option value="custom">Custom link / URL</option>' +
      "</select></div>" +
      '<div class="field" id="flink-section-field"><label>Section (all sections)</label>' +
      '<select id="flink-section">' +
      sectionOnlyOptions(target.type === "section" ? target.href : "") +
      "</select></div>" +
      '<div class="field" id="flink-card-field"><label>Card (all sections)</label>' +
      '<select id="flink-card">' +
      allCardsLinkOptions(target.type === "card" ? target.href : "") +
      "</select></div>" +
      '<div class="field" id="flink-href-field"><label>Custom link</label>' +
      '<input id="flink-href" placeholder="#about" /></div>' +
      '<div class="mini-actions">' +
      '<button type="button" class="btn-primary" id="flink-save">Save</button>' +
      '<button type="button" class="btn-danger" id="flink-cancel">Cancel</button>' +
      "</div></div>";
    document.body.appendChild(modal);

    var typeSelect = modal.querySelector("#flink-target-type");
    var sectionSelect = modal.querySelector("#flink-section");
    var cardSelect = modal.querySelector("#flink-card");
    var hrefInput = modal.querySelector("#flink-href");

    modal.querySelector("#flink-name").value = link.label || "";
    hrefInput.value = link.href || "#";
    typeSelect.value =
      target.type === "card" || target.type === "section" || target.type === "custom"
        ? target.type
        : "section";

    function syncFields() {
      var type = typeSelect.value;
      modal.querySelector("#flink-section-field").style.display = type === "section" ? "" : "none";
      modal.querySelector("#flink-card-field").style.display = type === "card" ? "" : "none";
      modal.querySelector("#flink-href-field").style.display = type === "custom" ? "" : "none";
      if (type === "section" && sectionSelect.value) hrefInput.value = sectionSelect.value;
      if (type === "card" && cardSelect.value) hrefInput.value = cardSelect.value;
    }
    syncFields();

    typeSelect.addEventListener("change", syncFields);
    sectionSelect.addEventListener("change", function () {
      if (sectionSelect.value) hrefInput.value = sectionSelect.value;
    });
    cardSelect.addEventListener("change", function () {
      if (cardSelect.value) hrefInput.value = cardSelect.value;
    });
    modal.querySelector(".card-link-backdrop").addEventListener("click", function () {
      modal.remove();
    });
    modal.querySelector("#flink-cancel").addEventListener("click", function () {
      modal.remove();
    });
    modal.querySelector("#flink-save").addEventListener("click", function () {
      var type = typeSelect.value;
      var href = "#";
      if (type === "section") href = sectionSelect.value || "#";
      else if (type === "card") href = cardSelect.value || "#";
      else {
        href = hrefInput.value.trim() || "#";
        if (href.charAt(0) !== "#" && href.indexOf("http") !== 0 && href.indexOf("mailto:") !== 0) {
          href = "#" + href.replace(/^#/, "");
        }
      }
      if ((type === "section" || type === "card") && (!href || href === "#")) {
        toast(type === "section" ? "Pick a section." : "Pick a card.", true);
        return;
      }
      link.label = modal.querySelector("#flink-name").value.trim() || "Link";
      link.href = href;
      modal.remove();
      refresh();
      toast("Footer link saved.");
    });
  }

  function openSocialEditor(itemIndex) {
    var isNew = itemIndex == null;
    var social = isNew
      ? { id: dataApi.createId("social"), platform: "youtube", label: "YouTube", url: "https://", enabled: true }
      : siteData.socialLinks[Number(itemIndex)];
    if (!social) return;

    var existing = document.querySelector("#social-editor");
    if (existing) existing.remove();

    var modal = document.createElement("div");
    modal.id = "social-editor";
    modal.className = "card-link-editor";
    modal.innerHTML =
      '<div class="card-link-backdrop"></div>' +
      '<div class="card-link-panel">' +
      "<h3>Social Icon</h3>" +
      '<div class="field"><label>Platform</label>' +
      '<select id="social-platform">' +
      '<option value="youtube">YouTube</option>' +
      '<option value="instagram">Instagram</option>' +
      '<option value="facebook">Facebook</option>' +
      '<option value="custom">Custom</option>' +
      "</select></div>" +
      '<div class="field"><label>Label</label><input id="social-label" /></div>' +
      '<div class="field"><label>Link URL</label><input id="social-url" placeholder="https://..." /></div>' +
      '<div class="field"><label>Enabled</label>' +
      '<select id="social-enabled"><option value="true">Yes</option><option value="false">No</option></select></div>' +
      '<div class="mini-actions">' +
      '<button type="button" class="btn-primary" id="social-save">Save</button>' +
      '<button type="button" class="btn-danger" id="social-cancel">Cancel</button>' +
      "</div></div>";
    document.body.appendChild(modal);

    modal.querySelector("#social-platform").value = social.platform || "youtube";
    modal.querySelector("#social-label").value = social.label || "";
    modal.querySelector("#social-url").value = social.url || "";
    modal.querySelector("#social-enabled").value = social.enabled === false ? "false" : "true";

    modal.querySelector(".card-link-backdrop").addEventListener("click", function () {
      modal.remove();
    });
    modal.querySelector("#social-cancel").addEventListener("click", function () {
      modal.remove();
    });
    modal.querySelector("#social-save").addEventListener("click", function () {
      social.platform = modal.querySelector("#social-platform").value;
      social.label = modal.querySelector("#social-label").value.trim() || social.platform;
      social.url = modal.querySelector("#social-url").value.trim();
      social.enabled = modal.querySelector("#social-enabled").value === "true";
      if (isNew) {
        if (!Array.isArray(siteData.socialLinks)) siteData.socialLinks = [];
        siteData.socialLinks.push(social);
      }
      modal.remove();
      refresh();
      toast("Social icon saved.");
    });
  }

  function closeLinkEditor() {
    var modal = document.querySelector("#card-link-editor");
    if (modal) modal.remove();
  }

  function extractEmailFromUrl(url) {
    var value = String(url || "").trim();
    var match = /^mailto:([^?#]+)/i.exec(value);
    var source = match && match[1] ? decodeURIComponent(match[1]) : "";
    if (!source && /mail\.google\.com\/mail/i.test(value)) {
      try {
        var q = new URLSearchParams(value.slice(value.indexOf("?") + 1));
        source = q.get("to") || "";
      } catch (error) {}
    }
    var email = String(source || "").split(",")[0].trim();
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : "";
  }

  function describeLinkApp(url) {
    var value = String(url || "").trim();
    if (!value) return "";
    if (/^mailto:/i.test(value)) return "Email app (Gmail, Outlook, Apple Mail...)";
    if (/mail\.google\.com\/mail/i.test(value)) return "Gmail in the browser";
    if (/^tel:/i.test(value)) return "Phone app";
    if (/^#/.test(value)) return "This page";
    if (/^(https?:)?\/\//i.test(value) || value.charAt(0) === "/") return "Browser";
    return "Default app";
  }

  function openLinkEditor(sectionId, itemIndex) {
    var section = findSection(sectionId);
    var idx = Number(itemIndex);
    if (!section || !section.items || !section.items[idx]) return;
    var item = section.items[idx];
    closeLinkEditor();

    var target = parseCtaTarget(item.url);
    var actionType = item.actionType || "link";
    if (actionType === "link" && target.type === "section") actionType = "section";
    if (actionType === "link" && target.type === "card") actionType = "card";

    var modal = document.createElement("div");
    modal.id = "card-link-editor";
    modal.className = "card-link-editor";
    modal.innerHTML =
      '<div class="card-link-backdrop"></div>' +
      '<div class="card-link-panel">' +
      "<h3>Edit Card Link / Media</h3>" +
      '<div class="field"><label>Action Type</label>' +
      '<select id="card-action-type">' +
      '<option value="none">Text only</option>' +
      '<option value="section">Open any section</option>' +
      '<option value="card">Open any card in any section</option>' +
      '<option value="link">Open external link</option>' +
      '<option value="video">Open Video</option>' +
      '<option value="image">Open Image</option>' +
      "</select></div>" +
      '<div class="field"><label>Button Text</label><input id="card-action-label" /></div>' +
      '<div class="field"><label>Button Style</label>' +
      '<select id="card-action-style"><option value="primary">Primary</option><option value="soft">Soft</option></select></div>' +
      '<div class="field" id="card-section-field"><label>Section (all sections)</label>' +
      '<select id="card-section-target">' +
      sectionOnlyOptions(target.type === "section" ? target.href : "") +
      "</select></div>" +
      '<div class="field" id="card-card-field"><label>Card (all sections)</label>' +
      '<select id="card-card-target">' +
      allCardsLinkOptions(target.type === "card" ? target.href : "") +
      "</select></div>" +
      '<div class="field" id="card-url-field"><label>Link URL</label><input id="card-url" placeholder="https://..." /></div>' +
      '<div class="field" id="card-link-info" style="display:none;"><label>Link details</label><p class="section-description" id="card-link-info-text"></p></div>' +
      '<div class="field" id="card-video-field"><label>Video URL</label><input id="card-video" placeholder="YouTube URL" /></div>' +
      '<div class="field" id="card-image-field"><label>Image URL</label><input id="card-image" placeholder="https://image..." /></div>' +
      '<div class="mini-actions">' +
      '<button type="button" class="btn-soft" id="card-upload-image">Upload Image File</button>' +
      '<button type="button" class="btn-primary" id="card-link-save">Save</button>' +
      '<button type="button" class="btn-danger" id="card-link-cancel">Cancel</button>' +
      "</div></div>";

    document.body.appendChild(modal);

    var typeSelect = modal.querySelector("#card-action-type");
    typeSelect.value = actionType;
    modal.querySelector("#card-action-label").value = item.actionLabel || "Open";
    modal.querySelector("#card-action-style").value =
      item.actionStyle === "soft" ? "soft" : "primary";
    modal.querySelector("#card-url").value = item.url || "";
    modal.querySelector("#card-video").value = item.videoUrl || "";
    modal.querySelector("#card-image").value = item.imageUrl || "";

    function updateLinkInfo() {
      var info = modal.querySelector("#card-link-info");
      var text = modal.querySelector("#card-link-info-text");
      var url = modal.querySelector("#card-url").value.trim();
      if (typeSelect.value !== "link" || !url) {
        info.style.display = "none";
        text.textContent = "";
        return;
      }
      var email = extractEmailFromUrl(url);
      info.style.display = "";
      text.textContent =
        (email ? "Email address: " + email + " · " : "") +
        "Opens with: " + describeLinkApp(url);
    }

    modal.querySelector("#card-url").addEventListener("input", updateLinkInfo);

    function syncCardFields() {
      var type = typeSelect.value;
      modal.querySelector("#card-section-field").style.display = type === "section" ? "" : "none";
      modal.querySelector("#card-card-field").style.display = type === "card" ? "" : "none";
      modal.querySelector("#card-url-field").style.display = type === "link" ? "" : "none";
      modal.querySelector("#card-video-field").style.display = type === "video" ? "" : "none";
      modal.querySelector("#card-image-field").style.display = type === "image" ? "" : "none";
      modal.querySelector("#card-upload-image").style.display = type === "image" ? "" : "none";
      modal.querySelector("#card-action-style").parentElement.style.display =
        type === "none" ? "none" : "";
      updateLinkInfo();
    }
    syncCardFields();
    typeSelect.addEventListener("change", syncCardFields);

    modal.querySelector(".card-link-backdrop").addEventListener("click", closeLinkEditor);
    modal.querySelector("#card-link-cancel").addEventListener("click", closeLinkEditor);
    modal.querySelector("#card-upload-image").addEventListener("click", function () {
      pickImageFile(function (dataUrl) {
        modal.querySelector("#card-image").value = dataUrl;
        typeSelect.value = "image";
        syncCardFields();
      });
    });
    modal.querySelector("#card-link-save").addEventListener("click", function () {
      var type = typeSelect.value;
      item.actionType = type;
      item.actionLabel = modal.querySelector("#card-action-label").value.trim() || "Open";
      item.actionStyle =
        modal.querySelector("#card-action-style").value === "soft" ? "soft" : "primary";
      item.videoUrl = modal.querySelector("#card-video").value.trim();
      item.imageUrl = modal.querySelector("#card-image").value.trim();
      if (type === "none") {
        item.actionLabel = "";
      } else if (type === "section") {
        item.url = modal.querySelector("#card-section-target").value || "#";
      } else if (type === "card") {
        item.url = modal.querySelector("#card-card-target").value || "#";
      } else {
        item.url = modal.querySelector("#card-url").value.trim();
      }
      closeLinkEditor();
      refresh();
      toast("Card link saved.");
    });
  }

  function editSectionBtn(sectionId, itemIndex) {
    var section = findSection(sectionId);
    var idx = Number(itemIndex);
    if (!section || !section.buttons || !section.buttons[idx]) return;
    var btn = section.buttons[idx];
    var existing = document.querySelector("#section-btn-editor");
    if (existing) existing.remove();

    var target = parseCtaTarget(btn.href);
    var modal = document.createElement("div");
    modal.id = "section-btn-editor";
    modal.className = "card-link-editor";
    modal.innerHTML =
      '<div class="card-link-backdrop"></div>' +
      '<div class="card-link-panel">' +
      "<h3>Section Button</h3>" +
      '<div class="field"><label>Name</label><input id="sbtn-name" placeholder="Contact Us" /></div>' +
      '<div class="field"><label>Opens</label>' +
      '<select id="sbtn-target-type">' +
      '<option value="section">Any section</option>' +
      '<option value="card">Any card in any section</option>' +
      '<option value="custom">Custom link / URL</option>' +
      "</select></div>" +
      '<div class="field" id="sbtn-section-field"><label>Section</label>' +
      '<select id="sbtn-section">' +
      sectionOnlyOptions(target.type === "section" ? target.href : "") +
      "</select></div>" +
      '<div class="field" id="sbtn-card-field"><label>Card</label>' +
      '<select id="sbtn-card">' +
      allCardsLinkOptions(target.type === "card" ? target.href : "") +
      "</select></div>" +
      '<div class="field" id="sbtn-href-field"><label>Custom link</label>' +
      '<input id="sbtn-href" /></div>' +
      '<div class="field"><label>Style</label>' +
      '<select id="sbtn-style"><option value="primary">Primary</option><option value="soft">Soft</option></select></div>' +
      '<div class="mini-actions">' +
      '<button type="button" class="btn-primary" id="sbtn-save">Save</button>' +
      '<button type="button" class="btn-danger" id="sbtn-cancel">Cancel</button>' +
      "</div></div>";
    document.body.appendChild(modal);

    var typeSelect = modal.querySelector("#sbtn-target-type");
    var sectionSelect = modal.querySelector("#sbtn-section");
    var cardSelect = modal.querySelector("#sbtn-card");
    var hrefInput = modal.querySelector("#sbtn-href");
    modal.querySelector("#sbtn-name").value = btn.label || "";
    hrefInput.value = btn.href || "#";
    modal.querySelector("#sbtn-style").value = btn.style === "soft" ? "soft" : "primary";
    typeSelect.value =
      target.type === "card" || target.type === "section" || target.type === "custom"
        ? target.type
        : "section";

    function syncFields() {
      var type = typeSelect.value;
      modal.querySelector("#sbtn-section-field").style.display = type === "section" ? "" : "none";
      modal.querySelector("#sbtn-card-field").style.display = type === "card" ? "" : "none";
      modal.querySelector("#sbtn-href-field").style.display = type === "custom" ? "" : "none";
      if (type === "section" && sectionSelect.value) hrefInput.value = sectionSelect.value;
      if (type === "card" && cardSelect.value) hrefInput.value = cardSelect.value;
    }
    syncFields();
    typeSelect.addEventListener("change", syncFields);
    sectionSelect.addEventListener("change", function () {
      if (sectionSelect.value) hrefInput.value = sectionSelect.value;
    });
    cardSelect.addEventListener("change", function () {
      if (cardSelect.value) hrefInput.value = cardSelect.value;
    });
    modal.querySelector(".card-link-backdrop").addEventListener("click", function () {
      modal.remove();
    });
    modal.querySelector("#sbtn-cancel").addEventListener("click", function () {
      modal.remove();
    });
    modal.querySelector("#sbtn-save").addEventListener("click", function () {
      var type = typeSelect.value;
      var href = "#";
      if (type === "section") href = sectionSelect.value || "#";
      else if (type === "card") href = cardSelect.value || "#";
      else href = hrefInput.value.trim() || "#";
      if ((type === "section" || type === "card") && href === "#") {
        toast("Pick a target.", true);
        return;
      }
      btn.label = modal.querySelector("#sbtn-name").value.trim() || "Button";
      btn.href = href;
      btn.style = modal.querySelector("#sbtn-style").value === "soft" ? "soft" : "primary";
      modal.remove();
      refresh();
      toast("Section button saved.");
    });
  }

  function renderHeroAdsSlidesList(host) {
    if (!host) return;
    host.innerHTML = "";
    var slides = (siteData.heroAds && siteData.heroAds.slides) || [];
    slides.forEach(function (slide, index) {
      var row = document.createElement("div");
      row.className = "version-row";
      row.style.padding = "0.6rem 0";
      row.style.borderBottom = "1px solid rgba(169, 185, 212, 0.12)";
      var info = document.createElement("span");
      info.textContent = slide.title || "Untitled";
      info.style.fontWeight = "600";
      var status = document.createElement("span");
      status.textContent = slide.enabled === false ? " · Off" : "";
      status.style.color = "#ff8ea6";
      info.appendChild(status);
      var photoCount = slide.images && slide.images.length ? slide.images.length : slide.imageUrl ? 1 : 0;
      if (photoCount > 1) {
        var count = document.createElement("span");
        count.textContent = " · " + photoCount + " photos";
        count.style.color = "#9fb1cc";
        info.appendChild(count);
      }
      var actions = document.createElement("div");
      actions.style.display = "flex";
      actions.style.gap = "0.4rem";
      var editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "btn-soft";
      editBtn.textContent = "Edit";
      var delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn-danger";
      delBtn.textContent = "Del";
      actions.appendChild(editBtn);
      actions.appendChild(delBtn);
      row.appendChild(info);
      row.appendChild(actions);
      host.appendChild(row);
      editBtn.addEventListener("click", function () {
        openHaSlideEditor(slide, index);
      });
      delBtn.addEventListener("click", function () {
        if (!window.confirm("Delete this ad slide?")) return;
        siteData.heroAds.slides.splice(index, 1);
        renderHeroAdsSlidesList(host);
        refresh();
      });
    });
  }

  function renderCustomButtonsList(host) {
    if (!host) return;
    host.innerHTML = "";
    var buttons = siteData.customButtons || [];
    buttons.forEach(function (btn, index) {
      var row = document.createElement("div");
      row.className = "version-row";
      row.style.padding = "0.6rem 0";
      row.style.borderBottom = "1px solid rgba(169, 185, 212, 0.12)";
      var info = document.createElement("span");
      info.textContent = (btn.label || "Button") + " · " + (btn.zone || "hero");
      info.style.fontWeight = "600";
      var status = document.createElement("span");
      status.textContent = btn.enabled === false ? " · Off" : "";
      status.style.color = "#ff8ea6";
      info.appendChild(status);
      var actions = document.createElement("div");
      actions.style.display = "flex";
      actions.style.gap = "0.4rem";
      var editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "btn-soft";
      editBtn.textContent = "Edit";
      var delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn-danger";
      delBtn.textContent = "Del";
      actions.appendChild(editBtn);
      actions.appendChild(delBtn);
      row.appendChild(info);
      row.appendChild(actions);
      host.appendChild(row);
      editBtn.addEventListener("click", function () {
        openCustomBtnEditor(btn, index);
      });
      delBtn.addEventListener("click", function () {
        if (!window.confirm("Delete this button?")) return;
        siteData.customButtons.splice(index, 1);
        renderCustomButtonsList(host);
        refresh();
      });
    });
  }

  function openCustomBtnEditor(btn, index) {
    var existing = document.querySelector("#custom-btn-editor");
    if (existing) existing.remove();

    var isNew = !btn;
    if (!btn) {
      btn = {
        id: dataApi.createId("cbtn"),
        label: "New Button",
        href: "#contact",
        style: "primary",
        zone: "header",
        sortOrder: 0,
        enabled: true
      };
    }

    var modal = document.createElement("div");
    modal.id = "custom-btn-editor";
    modal.className = "card-link-editor";
    modal.innerHTML =
      '<div class="card-link-backdrop"></div>' +
      '<div class="card-link-panel">' +
      "<h3>" + (isNew ? "Add Btn" : "Edit Button") + "</h3>" +
      '<div class="field"><label>Button Text</label><input id="cbtn-label" /></div>' +
      '<div class="field"><label>Link URL</label><input id="cbtn-href" placeholder="#contact or https://..." /></div>' +
      '<div class="field"><label>Style</label>' +
      '<select id="cbtn-style"><option value="primary">Primary</option><option value="soft">Soft</option></select></div>' +
      '<div class="field"><label>Place</label>' +
      '<select id="cbtn-zone">' +
      '<option value="header">Header (top)</option>' +
      '<option value="hero">Hero section</option>' +
      '<option value="sidebar">Sidebar menu</option>' +
      '<option value="footer">Footer</option>' +
      "</select></div>" +
      '<div class="field"><label>' +
      '<input type="checkbox" id="cbtn-enabled" /> Visible</label></div>' +
      '<div class="mini-actions">' +
      '<button type="button" class="btn-primary" id="cbtn-save">Save Button</button>' +
      '<button type="button" class="btn-danger" id="cbtn-delete">Delete</button>' +
      '<button type="button" class="btn-soft" id="cbtn-cancel">Cancel</button>' +
      "</div></div>";
    document.body.appendChild(modal);

    modal.querySelector("#cbtn-label").value = btn.label || "";
    modal.querySelector("#cbtn-href").value = btn.href || "#contact";
    modal.querySelector("#cbtn-style").value = btn.style === "soft" ? "soft" : "primary";
    modal.querySelector("#cbtn-zone").value = btn.zone || "hero";
    modal.querySelector("#cbtn-enabled").checked = btn.enabled !== false;
    if (isNew) modal.querySelector("#cbtn-delete").style.display = "none";

    modal.querySelector(".card-link-backdrop").addEventListener("click", function () {
      modal.remove();
    });
    modal.querySelector("#cbtn-cancel").addEventListener("click", function () {
      modal.remove();
    });
    modal.querySelector("#cbtn-delete").addEventListener("click", function () {
      if (!window.confirm("Delete this button?")) return;
      if (index !== null && index !== undefined && siteData.customButtons) {
        siteData.customButtons.splice(index, 1);
      }
      var host = document.querySelector("#set-custom-buttons-list");
      if (host) renderCustomButtonsList(host);
      refresh();
      modal.remove();
      toast("Button deleted.");
    });
    modal.querySelector("#cbtn-save").addEventListener("click", function () {
      btn.label = modal.querySelector("#cbtn-label").value.trim() || "Button";
      btn.href = modal.querySelector("#cbtn-href").value.trim() || "#contact";
      btn.style = modal.querySelector("#cbtn-style").value;
      var newZone = modal.querySelector("#cbtn-zone").value;
      btn.enabled = modal.querySelector("#cbtn-enabled").checked;
      btn.id = btn.id || dataApi.createId("cbtn");
      if (!Array.isArray(siteData.customButtons)) siteData.customButtons = [];
      if (isNew) {
        btn.zone = newZone;
        btn.sortOrder = siteData.customButtons.filter(function (b) {
          return b.zone === newZone;
        }).length;
        siteData.customButtons.push(btn);
      } else {
        if (newZone !== btn.zone) {
          btn.zone = newZone;
          btn.sortOrder = siteData.customButtons.filter(function (b) {
            return b.zone === newZone && b !== btn;
          }).length;
        }
        if (index !== null && index !== undefined) {
          siteData.customButtons[index] = btn;
        }
      }
      var host = document.querySelector("#set-custom-buttons-list");
      if (host) renderCustomButtonsList(host);
      refresh();
      modal.remove();
      toast("Button saved.");
    });
  }

  function openHaSlideEditor(slide, index) {
    var existing = document.querySelector("#ha-slide-editor");
    if (existing) existing.remove();

    var isNew = !slide;
    if (!slide) {
      slide = {
        id: dataApi.createId("ha"),
        title: "",
        description: "",
        imageUrl: "",
        images: [],
        videoUrl: "",
        videoType: "youtube",
        buttonText: "Learn More",
        buttonUrl: "#",
        fontFamily: "system-ui",
        fontSize: "1.15rem",
        textColor: "#ffffff",
        bgColor: "rgba(0, 0, 0, 0.5)",
        sortOrder: (siteData.heroAds && siteData.heroAds.slides) ? siteData.heroAds.slides.length : 0,
        enabled: true
      };
    }

    var modal = document.createElement("div");
    modal.id = "ha-slide-editor";
    modal.className = "card-link-editor";
    modal.innerHTML =
      '<div class="card-link-backdrop"></div>' +
      '<div class="card-link-panel" style="max-height:85vh;overflow:auto">' +
      "<h3>" + (isNew ? "Add Ad Slide" : "Edit Ad Slide") + "</h3>" +
      '<div class="field"><label>Enabled</label>' +
      '<input type="checkbox" id="ha-enabled" />' +
      "</div>" +
      '<div class="field"><label>Slide Title</label><input id="ha-title" /></div>' +
      '<div class="field"><label>Description</label><textarea id="ha-desc"></textarea></div>' +
      '<div class="field"><label>Photo links (one per line) — or upload a photo file below</label><textarea id="ha-images" rows="3"></textarea></div>' +
      '<div class="mini-actions" style="margin-bottom:0.6rem">' +
      '<button type="button" class="btn-soft" id="ha-upload-img">Upload Photo File</button>' +
      "</div>" +
      '<div id="ha-photos-preview" class="ha-photos-preview"></div>' +
      '<div class="field"><label>Video URL (YouTube / Vimeo / direct)</label><input id="ha-video" /></div>' +
      '<div class="field"><label>Video Type</label>' +
      '<select id="ha-video-type">' +
      '<option value="youtube">YouTube</option>' +
      '<option value="vimeo">Vimeo</option>' +
      '<option value="direct">Direct File</option>' +
      '</select></div>' +
      '<div class="field"><label>Button Text</label><input id="ha-btn-text" /></div>' +
      '<div class="field"><label>Button URL</label><input id="ha-btn-url" /></div>' +
      '<div class="field"><label>Font Family</label><input id="ha-font" /></div>' +
      '<div class="field"><label>Font Size</label><input id="ha-font-size" /></div>' +
      '<div class="field"><label>Text Color</label><input id="ha-text-color" placeholder="#ffffff" /></div>' +
      '<div class="field"><label>Background Color</label><input id="ha-bg-color" placeholder="rgba(0, 0, 0, 0.5)" /></div>' +
      '<div class="mini-actions">' +
      '<button type="button" class="btn-primary" id="ha-slide-save">Save Slide</button>' +
      '<button type="button" class="btn-danger" id="ha-slide-cancel">Cancel</button>' +
      "</div></div>";
    document.body.appendChild(modal);

    modal.querySelector("#ha-enabled").checked = slide.enabled !== false;
    modal.querySelector("#ha-title").value = slide.title || "";
    modal.querySelector("#ha-desc").value = slide.description || "";
    var haImagesInit =
      slide.images && slide.images.length ? slide.images : slide.imageUrl ? [slide.imageUrl] : [];
    modal.querySelector("#ha-images").value = haImagesInit.join("\n");

    function refreshHaPreview() {
      var host = modal.querySelector("#ha-photos-preview");
      if (!host) return;
      host.innerHTML = "";
      modal
        .querySelector("#ha-images")
        .value.split("\n")
        .forEach(function (line) {
          var src = line.trim();
          if (!src) return;
          var img = document.createElement("img");
          img.src = src;
          img.alt = "";
          img.loading = "lazy";
          host.appendChild(img);
        });
    }
    refreshHaPreview();
    modal.querySelector("#ha-images").addEventListener("input", refreshHaPreview);
    modal.querySelector("#ha-video").value = slide.videoUrl || "";
    modal.querySelector("#ha-video-type").value = slide.videoType || "youtube";
    modal.querySelector("#ha-btn-text").value = slide.buttonText || "";
    modal.querySelector("#ha-btn-url").value = slide.buttonUrl || "";
    modal.querySelector("#ha-font").value = slide.fontFamily || "system-ui";
    modal.querySelector("#ha-font-size").value = slide.fontSize || "1.15rem";
    modal.querySelector("#ha-text-color").value = slide.textColor || "#ffffff";
    modal.querySelector("#ha-bg-color").value = slide.bgColor || "rgba(0, 0, 0, 0.5)";

    modal.querySelector("#ha-upload-img").addEventListener("click", function () {
      pickAdPhotoFile(function (dataUrl) {
        var box = modal.querySelector("#ha-images");
        var current = (box.value || "").trim();
        box.value = current ? current + "\n" + dataUrl : dataUrl;
        refreshHaPreview();
        toast("Photo added.");
      });
    });

    modal.querySelector(".card-link-backdrop").addEventListener("click", function () {
      modal.remove();
    });
    modal.querySelector("#ha-slide-cancel").addEventListener("click", function () {
      modal.remove();
    });
    modal.querySelector("#ha-slide-save").addEventListener("click", function () {
      slide.enabled = modal.querySelector("#ha-enabled").checked;
      slide.title = modal.querySelector("#ha-title").value.trim() || "Hero Slide";
      slide.description = modal.querySelector("#ha-desc").value.trim();
      var haLines = modal
        .querySelector("#ha-images")
        .value.split("\n")
        .map(function (value) { return value.trim(); })
        .filter(Boolean);
      slide.images = haLines;
      slide.imageUrl = haLines[0] || "";
      slide.videoUrl = modal.querySelector("#ha-video").value.trim();
      slide.videoType = modal.querySelector("#ha-video-type").value;
      slide.buttonText = modal.querySelector("#ha-btn-text").value.trim() || "Learn More";
      slide.buttonUrl = modal.querySelector("#ha-btn-url").value.trim() || "#";
      slide.fontFamily = modal.querySelector("#ha-font").value.trim() || "system-ui";
      slide.fontSize = modal.querySelector("#ha-font-size").value.trim() || "1.15rem";
      slide.textColor = modal.querySelector("#ha-text-color").value || "#ffffff";
      slide.bgColor = modal.querySelector("#ha-bg-color").value || "rgba(0, 0, 0, 0.5)";
      slide.id = slide.id || dataApi.createId("ha");

      if (!siteData.heroAds) siteData.heroAds = { enabled: true, slides: [] };
      if (!siteData.heroAds.slides) siteData.heroAds.slides = [];

      if (isNew) {
        siteData.heroAds.slides.push(slide);
      }
      if (index !== null && index !== undefined) {
        siteData.heroAds.slides[index] = slide;
      }
      var listHost = document.querySelector("#set-ha-slides-list");
      if (listHost) renderHeroAdsSlidesList(listHost);
      refresh();
      modal.remove();
      toast("Ad slide saved.");
    });
  }

  function openSiteSettings() {
    var existing = document.querySelector("#site-settings-editor");
    if (existing) existing.remove();

    var modal = document.createElement("div");
    modal.id = "site-settings-editor";
    modal.className = "card-link-editor";
    modal.innerHTML =
      '<div class="card-link-backdrop"></div>' +
      '<div class="card-link-panel" style="max-height:85vh;overflow:auto">' +
      "<h3>Site Settings</h3>" +
      '<div class="field"><label>Company Name</label><input id="set-company" /></div>' +
      '<div class="field"><label>Tagline</label><textarea id="set-tagline"></textarea></div>' +
      '<div class="field"><label>Primary Color</label><input id="set-color" placeholder="#1e72ff" /></div>' +
      '<div class="field"><label>Default Language</label>' +
      '<select id="set-lang"><option value="en">English</option><option value="ar">Arabic</option></select></div>' +
      '<details class="settings-group"><summary>Website Server</summary>' +
      '<div class="field"><label>Choose action</label>' +
      '<select id="set-web-action">' +
      '<option value="">Select</option>' +
      '<option value="run">Run Web</option>' +
      '<option value="stop">Stop Web</option>' +
      "</select></div>" +
      '<div class="field"><label>Command</label>' +
      '<input id="set-web-command" placeholder="run | stop | restart | status" />' +
      "</div>" +
      '<p class="section-description" id="set-web-status">Choose Run Web or Stop Web, then press Save. You can also type a command above.</p>' +
      "</details>" +
      '<details class="settings-group"><summary>Versions</summary>' +
      '<div class="mini-actions" style="margin:0.2rem 0 0.5rem">' +
      '<button type="button" class="btn-soft" id="set-versions-clear">Clear list</button>' +
      '<button type="button" class="btn-soft" id="set-versions-show">Show all</button>' +
      "</div>" +
      '<div id="set-versions" class="section-description">Loading versions...</div>' +
      "</details>" +
      '<details class="settings-group" open><summary>Advertisement</summary>' +
      '<div class="field"><label>' +
      '<input type="checkbox" id="set-ha-enabled" /> Activate advertisement popup</label>' +
      ' <span id="set-ha-status" class="section-description"></span></div>' +
      '<div class="mini-actions" style="margin:0.4rem 0">' +
      '<button type="button" class="btn-soft" id="set-ha-add-photo">Add Photo Ad</button>' +
      '<button type="button" class="btn-soft" id="set-ha-add-slide">Add Slide</button>' +
      "</div>" +
      '<div class="field" id="set-ha-slides-wrap">' +
      '<div id="set-ha-slides-list"></div>' +
      "</div>" +
      "</details>" +
      '<details class="settings-group"><summary>Buttons</summary>' +
      '<p class="section-description">Add a button anywhere: header, hero, sidebar menu or footer. Drag it on the page to move it.</p>' +
      '<div class="mini-actions" style="margin:0.4rem 0">' +
      '<button type="button" class="btn-soft" id="set-add-btn">Add Btn</button>' +
      "</div>" +
      '<div id="set-custom-buttons-list"></div>' +
      "</details>" +
      '<div class="mini-actions">' +
      '<button type="button" class="btn-soft" id="set-logo">Change Logo</button>' +
      '<button type="button" class="btn-soft" id="set-hero">Change Main Image</button>' +
      '<button type="button" class="btn-primary" id="set-save">Save</button>' +
      '<button type="button" class="btn-danger" id="set-cancel">Close</button>' +
      "</div>" +
      '<p class="section-description" style="margin-top:0.6rem">Build ' + BUILD + "</p>" +
      "</div>";
    document.body.appendChild(modal);

    modal.querySelector("#set-company").value = siteData.companyName || "";
    modal.querySelector("#set-tagline").value = siteData.tagline || "";
    modal.querySelector("#set-color").value = siteData.primaryColor || "#1e72ff";
    modal.querySelector("#set-lang").value = siteData.defaultLanguage || "en";

    var setHaEnabled = modal.querySelector("#set-ha-enabled");
    var setHaSlidesList = modal.querySelector("#set-ha-slides-list");
    var setHaStatus = modal.querySelector("#set-ha-status");
    setHaEnabled.checked = siteData.heroAds && siteData.heroAds.enabled === true;

    function updateHaStatus() {
      if (setHaStatus) {
        setHaStatus.textContent = setHaEnabled.checked ? "— popup is ON" : "— popup is OFF";
      }
    }
    updateHaStatus();
    setHaEnabled.addEventListener("change", updateHaStatus);

    function renderHaSlides() {
      renderHeroAdsSlidesList(setHaSlidesList);
    }

    renderHaSlides();

    modal.querySelector("#set-ha-add-slide").addEventListener("click", function () {
      openHaSlideEditor(null, null);
    });

    renderCustomButtonsList(modal.querySelector("#set-custom-buttons-list"));

    modal.querySelector("#set-add-btn").addEventListener("click", function () {
      openCustomBtnEditor(null, null);
    });

    modal.querySelector("#set-ha-add-photo").addEventListener("click", function () {
      pickAdPhotoFile(function (dataUrl) {
        addPhotoAdSlide(dataUrl);
        setHaEnabled.checked = true;
        updateHaStatus();
        renderHaSlides();
      });
    });

    var statusEl = modal.querySelector("#set-web-status");

    function renderVersions() {
      var host = modal.querySelector("#set-versions");
      if (!window.HaiApi || typeof window.HaiApi.listContentVersions !== "function") {
        host.textContent = "Version history is unavailable.";
        return;
      }
      window.HaiApi.listContentVersions()
        .then(function (list) {
          if (!list || !list.length) {
            host.textContent = "No versions to show. Old versions are still safe on GitHub.";
            return;
          }
          host.textContent = "";
          list.forEach(function (version, index) {
            var row = document.createElement("div");
            row.className = "version-row";
            var label = document.createElement("span");
            var date = version.date ? new Date(version.date).toLocaleString() : "";
            label.textContent = date + " · " + (version.message || "saved");
            var detailsBtn = document.createElement("button");
            detailsBtn.type = "button";
            detailsBtn.className = "btn-soft";
            detailsBtn.textContent = "Details";
            var detailsBox = document.createElement("div");
            detailsBox.className = "version-details";
            detailsBtn.addEventListener("click", function () {
              if (detailsBox.textContent) {
                detailsBox.textContent = "";
                return;
              }
              var older = list[index + 1];
              if (!older) {
                detailsBox.textContent = "No earlier version in this list to compare with.";
                return;
              }
              detailsBtn.disabled = true;
              Promise.all([
                window.HaiApi.getContentVersion(version.id),
                window.HaiApi.getContentVersion(older.id)
              ])
                .then(function (results) {
                  detailsBox.textContent = window.HaiApi.describeChanges(
                    dataApi.normalize(results[1]),
                    dataApi.normalize(results[0])
                  );
                })
                .catch(function (error) {
                  detailsBox.textContent = error.message || "Could not load details.";
                })
                .finally(function () {
                  detailsBtn.disabled = false;
                });
            });
            var btn = document.createElement("button");
            btn.type = "button";
            btn.className = "btn-soft";
            btn.textContent = "Re-run";
            btn.addEventListener("click", function () {
              if (!window.confirm("Re-run this version? The website will be updated to it.")) return;
              btn.disabled = true;
              window.HaiApi.restoreContentVersion(version.id)
                .then(function (data) {
                  siteData = dataApi.normalize(data);
                  saveSiteData();
                  if (typeof rerender === "function") rerender(siteData);
                  modal.remove();
                  toast("Version re-run. Website updated to that version.");
                })
                .catch(function (error) {
                  btn.disabled = false;
                  toast("Re-run failed: " + error.message, true);
                });
            });
            row.appendChild(label);
            row.appendChild(detailsBtn);
            row.appendChild(btn);
            row.appendChild(detailsBox);
            host.appendChild(row);
          });
        })
        .catch(function (error) {
          host.textContent = error.message || "Could not load versions.";
        });
    }
    renderVersions();

    var clearVersionsBtn = modal.querySelector("#set-versions-clear");
    if (clearVersionsBtn) {
      clearVersionsBtn.addEventListener("click", function () {
        if (!window.confirm("Hide all versions from this list? They stay safe on GitHub.")) return;
        window.HaiApi.hideContentVersions();
        renderVersions();
      });
    }
    var showVersionsBtn = modal.querySelector("#set-versions-show");
    if (showVersionsBtn) {
      showVersionsBtn.addEventListener("click", function () {
        window.HaiApi.showAllContentVersions();
        renderVersions();
      });
    }

    function callWebControl(action, done) {
      var isLocal = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(window.location.hostname);
      if (!isLocal) {
        if (!window.HaiApi || typeof window.HaiApi.setLivePaused !== "function") {
          statusEl.textContent = "Live pause is unavailable.";
          if (typeof done === "function") done(false);
          return;
        }
        statusEl.textContent = action === "run" ? "Resuming live website..." : "Pausing live website...";
        window.HaiApi.setLivePaused(action === "stop")
          .then(function () {
            statusEl.textContent = action === "stop" ? "Live website paused." : "Live website resumed.";
            toast(statusEl.textContent);
            if (typeof done === "function") done(true);
          })
          .catch(function (error) {
            statusEl.textContent = "Could not update the live site: " + error.message;
            toast(statusEl.textContent, true);
            if (typeof done === "function") done(false);
          });
        return;
      }
      statusEl.textContent =
        action === "run"
          ? "Starting website..."
          : action === "restart"
            ? "Restarting website..."
            : "Pausing website...";
      fetch("http://127.0.0.1:5501/" + action, { method: "POST" })
        .then(function (res) {
          return res.json();
        })
        .then(function (data) {
          statusEl.textContent = (data && data.message) || (action === "run" ? "Website running." : "Website paused.");
          toast(statusEl.textContent);
          if (action === "run" || action === "stop" || action === "restart") {
            window.setTimeout(function () {
              window.open("http://localhost:5500", "_blank");
            }, 700);
          }
          if (typeof done === "function") done(true);
        })
        .catch(function () {
          statusEl.textContent =
            "Web control is not running. Close this and double-click run-web.bat, then try again.";
          toast("Start run-web.bat first.", true);
          if (typeof done === "function") done(false);
        });
    }


    var commandInput = modal.querySelector("#set-web-command");
    if (commandInput) {
      commandInput.addEventListener("keydown", function (event) {
        if (event.key !== "Enter") return;
        event.preventDefault();
        var command = commandInput.value.trim().toLowerCase();
        if (["run", "stop", "restart", "status"].indexOf(command) < 0) {
          statusEl.textContent = "Use one of: run, stop, restart, status.";
          return;
        }
        var isLocal = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(window.location.hostname);
        if (command === "status") {
          fetch("http://127.0.0.1:5501/status")
            .then(function (res) { return res.json(); })
            .then(function (data) {
              statusEl.textContent =
                "Website is " + (data.paused ? "paused" : "running") + " on port " + data.webPort + ".";
            })
            .catch(function () {
              statusEl.textContent = "Web control is not running. Start run-web.bat first.";
            });
          return;
        }
        if (!isLocal && command === "restart") {
          statusEl.textContent = "Restart works on the local site only. Use Run or Stop for the live site.";
          return;
        }
        commandInput.value = "";
        callWebControl(command);
      });
    }

    modal.querySelector(".card-link-backdrop").addEventListener("click", function () {
      modal.remove();
    });
    modal.querySelector("#set-cancel").addEventListener("click", function () {
      modal.remove();
    });
    modal.querySelector("#set-logo").addEventListener("click", function () {
      setSiteImage("logo");
    });
    modal.querySelector("#set-hero").addEventListener("click", function () {
      setSiteImage("hero");
    });
    modal.querySelector("#set-save").addEventListener("click", function () {
      var saveBtn = modal.querySelector("#set-save");
      if (saveBtn.disabled) return;
      saveBtn.disabled = true;
      var webAction = modal.querySelector("#set-web-action")
        ? modal.querySelector("#set-web-action").value
        : "";
      siteData.companyName = modal.querySelector("#set-company").value.trim() || siteData.companyName;
      siteData.tagline = modal.querySelector("#set-tagline").value.trim();
      siteData.primaryColor = modal.querySelector("#set-color").value.trim() || "#1e72ff";
      siteData.defaultLanguage = modal.querySelector("#set-lang").value;
      if (siteData.heroAds) {
        siteData.heroAds.enabled = modal.querySelector("#set-ha-enabled").checked;
      }
      refresh();
      syncToServer().then(function () {
        if (webAction === "run" || webAction === "stop") {
          callWebControl(webAction, function (ok) {
            saveBtn.disabled = false;
            if (ok) modal.remove();
          });
        } else {
          modal.remove();
          toast("Settings saved.");
        }
      });
    });
  }

  function buildFreeTextKey(el) {
    if (el.getAttribute("data-free-text")) return el.getAttribute("data-free-text");
    if (el.id) return "id:" + el.id;
    var copyKey = el.getAttribute("data-copy-key");
    if (copyKey) return "copy:" + copyKey;
    var parts = [];
    var node = el;
    var depth = 0;
    while (node && node.nodeType === 1 && node !== document.body && depth < 12) {
      var name = node.tagName.toLowerCase();
      if (node.id) {
        parts.unshift("#" + node.id);
        break;
      }
      var parent = node.parentElement;
      if (parent) {
        var same = Array.prototype.filter.call(parent.children, function (child) {
          return child.tagName === node.tagName;
        });
        var idx = same.indexOf(node);
        parts.unshift(name + (same.length > 1 ? "[" + idx + "]" : ""));
      } else {
        parts.unshift(name);
      }
      node = parent;
      depth += 1;
    }
    return parts.join("/");
  }

  function isEditableTextTarget(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.closest(".admin-live-bar, .hover-toolbar, .hover-btn, .drag-handle, .drop-slot, .card-link-editor, .card-action-del, .admin-link-hint, .media-modal, script, style, noscript")) {
      return false;
    }
    if (el.closest("input, textarea, select, option")) return false;
    if (el.matches("input, textarea, select, option, img, svg, path, button.hover-btn, .drag-handle")) {
      return false;
    }
    var tag = el.tagName.toLowerCase();
    if (tag === "button" && (el.classList.contains("hover-btn") || el.classList.contains("add-inline-btn") || el.classList.contains("card-action-del"))) {
      return false;
    }
    return true;
  }

  function enableInlineTextEditing() {
    document.body.classList.add("admin-inline-mode");

    var selector =
      "h1, h2, h3, h4, h5, h6, p, label, span, a, li, " +
      "[data-company-name], [data-tagline], [data-rights], [data-sidebar-title], [data-admin-link], " +
      "[data-contact-title], [data-contact-desc], [data-contact-button], " +
      "[data-news-title], [data-news-desc], [data-news-button], " +
      ".brand-name, .sidebar-title, .hero-cta, .section-cta, .card-action, .social-icon, .badge-chip";

    document.querySelectorAll(selector).forEach(function (el) {
      if (!isEditableTextTarget(el)) return;
      // Don't nest editable hosts inside other marked text fields
      if (!el.getAttribute("data-inline-edit") && el.querySelector("[data-inline-edit], [data-free-text]")) {
        return;
      }
      if (el.matches("div, section, article, nav, main, header, footer, form, ul, ol")) return;
      if (el.children.length && !el.matches("a, label, .badge-chip, .hero-cta, .section-cta, .card-action, .social-icon, button")) {
        // allow if it has direct text
        var hasDirectText = Array.prototype.some.call(el.childNodes, function (n) {
          return n.nodeType === 3 && (n.textContent || "").trim();
        });
        if (!hasDirectText) return;
      }

      if (!el.getAttribute("data-inline-edit") && !el.getAttribute("data-free-text")) {
        el.setAttribute("data-free-text", buildFreeTextKey(el));
      }

      el.setAttribute("contenteditable", "true");
      el.setAttribute("spellcheck", "true");
      el.classList.add("inline-editable");
    });

    document.querySelectorAll("[data-inline-edit]").forEach(function (el) {
      if (!isEditableTextTarget(el)) return;
      el.setAttribute("contenteditable", "true");
      el.setAttribute("spellcheck", "true");
      el.classList.add("inline-editable");
    });

    var textWalker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    var textNodes = [];
    while (textWalker.nextNode()) {
      var textNode = textWalker.currentNode;
      var parent = textNode.parentElement;
      if (
        !(textNode.textContent || "").trim() ||
        !parent ||
        !isEditableTextTarget(parent) ||
        parent.closest("[contenteditable='true']")
      ) {
        continue;
      }
      textNodes.push(textNode);
    }

    textNodes.forEach(function (textNode) {
      var editable = document.createElement("span");
      editable.textContent = textNode.textContent;
      editable.setAttribute("contenteditable", "true");
      editable.setAttribute("spellcheck", "true");
      editable.classList.add("inline-editable");
      var parent = textNode.parentNode;
      parent.replaceChild(editable, textNode);
      editable.setAttribute("data-free-text", buildFreeTextKey(editable));
    });

    if (document.body.dataset.adminTextWired === "1") return;
    document.body.dataset.adminTextWired = "1";

    document.addEventListener("click", function (event) {
      var el = event.target.closest("[contenteditable='true']");
      if (!el || !isEditableTextTarget(el)) return;
      if (el.closest("a")) event.preventDefault();
    }, true);

    document.addEventListener("click", function (event) {
      var el = event.target.closest("[contenteditable='true']");
      if (!el || !isEditableTextTarget(el) || !el.closest("button")) return;
      event.preventDefault();
      event.stopPropagation();
      el.focus();
      var range = document.caretRangeFromPoint
        ? document.caretRangeFromPoint(event.clientX, event.clientY)
        : null;
      if (range && el.contains(range.startContainer)) {
        var selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
      }
    }, true);

    document.addEventListener("keydown", function (event) {
      var el = event.target.closest("[contenteditable='true']");
      if (!el || !isEditableTextTarget(el)) return;
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        el.blur();
      }
    });

    document.addEventListener("focusout", function (event) {
      var el = event.target.closest("[contenteditable='true']");
      if (!el || !isEditableTextTarget(el)) return;
      var value = (el.textContent || "").trim();
      var inline = el.getAttribute("data-inline-edit");
      var ok = false;

      if (inline) {
        ok = updateText(
          inline,
          el.getAttribute("data-section-id") || "",
          el.getAttribute("data-item-index") || "",
          value
        );
      } else {
        var key = el.getAttribute("data-free-text") || buildFreeTextKey(el);
        el.setAttribute("data-free-text", key);
        ok = updateText("free-text", key, "", value);
      }

      if (!ok) {
        toast("Could not update text.", true);
        return;
      }
      saveSiteData();
      toast("Text updated.");
    });

    var overrides = currentFreeTextOverrides();
    document.querySelectorAll("[data-free-text]").forEach(function (el) {
      var key = el.getAttribute("data-free-text");
      if (Object.prototype.hasOwnProperty.call(overrides, key)) {
        el.textContent = overrides[key];
      }
    });

    document.querySelectorAll("input[placeholder], textarea[placeholder]").forEach(function (el) {
      if (el.type === "hidden" || el.closest(".admin-live-bar")) return;
      el.title = localizeAdminCopy("Double-click to edit placeholder");
      el.addEventListener("dblclick", function () {
        var suffix = el.id || el.name || "";
        if (!suffix) return;
        var key = "placeholder:" + suffix;
        var next = window.prompt("Placeholder text", el.getAttribute("placeholder") || "");
        if (next === null) return;
        if (!updateText("free-text", key, "", next)) {
          toast("Could not update placeholder.", true);
          return;
        }
        el.setAttribute("placeholder", next);
        saveSiteData();
        toast("Placeholder updated.");
      });
    });
  }

  function wireImageClickTargets() {
    var logo = document.querySelector("[data-logo]");
    if (logo) {
      logo.classList.add("editable-image");
      logo.title = localizeAdminCopy("Click to change logo");
      logo.setAttribute("role", "button");
      logo.setAttribute("aria-label", logo.title);
      logo.tabIndex = 0;
      logo.onclick = function () {
        setSiteImage("logo");
      };
      logo.onkeydown = function (event) {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        setSiteImage("logo");
      };
    }
    var hero = document.querySelector("[data-hero-image]");
    if (hero) {
      hero.classList.add("editable-image");
      hero.title = localizeAdminCopy("Click to change main image");
      hero.setAttribute("role", "button");
      hero.setAttribute("aria-label", hero.title);
      hero.tabIndex = 0;
      hero.onclick = function () {
        setSiteImage("hero");
      };
      hero.onkeydown = function (event) {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        setSiteImage("hero");
      };
    }

    document.querySelectorAll("[data-image-edit], [data-edit-card-image], [data-edit-hero-ad-image]").forEach(function (image) {
      image.classList.add("editable-image");
      image.title = localizeAdminCopy("Click to replace image or icon");
      var isNestedControl = image.closest("button, label");
      if (isNestedControl) {
        image.removeAttribute("role");
        image.removeAttribute("aria-label");
        image.removeAttribute("title");
        image.setAttribute("aria-hidden", "true");
        image.tabIndex = -1;
      } else {
        image.removeAttribute("aria-hidden");
        image.setAttribute("role", "button");
        image.setAttribute("aria-label", image.title);
        image.tabIndex = 0;
      }
      image.onclick = function (event) {
        event.preventDefault();
        event.stopPropagation();
        pickImageFile(function (dataUrl) {
          var sectionId = image.getAttribute("data-section-id");
          var itemIndex = image.getAttribute("data-item-index");
          if (image.hasAttribute("data-edit-hero-ad-image")) {
            var haIndex = Number(image.getAttribute("data-edit-hero-ad-image"));
            var haSlide = siteData.heroAds && siteData.heroAds.slides && siteData.heroAds.slides[haIndex];
            if (!haSlide) {
              toast("Could not update this image.", true);
              return;
            }
            haSlide.imageUrl = dataUrl;
          } else if (image.hasAttribute("data-edit-card-image")) {
            var section = findSection(sectionId);
            var item = section && section.items && section.items[Number(itemIndex)];
            if (!item) {
              toast("Could not update this image.", true);
              return;
            }
            item.imageUrl = dataUrl;
          } else {
            if (!siteData.imageOverrides || typeof siteData.imageOverrides !== "object") {
              siteData.imageOverrides = {};
            }
            siteData.imageOverrides[image.getAttribute("data-image-edit")] = dataUrl;
          }
          refresh();
          toast("Image or icon updated.");
        });
      };
      image.onkeydown = function (event) {
        if (isNestedControl) return;
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        image.click();
      };
    });
  }

  function buildToolbar() {
    var existing = document.querySelector("#admin-live-bar");
    if (existing) existing.remove();

    var bar = document.createElement("div");
    bar.id = "admin-live-bar";
    bar.className = "admin-live-bar";
    bar.innerHTML =
      '<div class="admin-live-left">' +
      "<strong>" + localizeAdminCopy("Admin Edit Mode") + "</strong>" +
      '<span id="admin-live-toast">' + localizeAdminCopy("Click any text to edit. Press Save when done.") + "</span>" +
      "</div>" +
      '<div class="mini-actions admin-live-actions">' +
      '<button type="button" class="btn-soft admin-history-btn" id="admin-undo" title="' + localizeAdminCopy("Undo") + ' (Ctrl+Z)">' + localizeAdminCopy("Undo") + "</button>" +
      '<button type="button" class="btn-soft admin-history-btn" id="admin-redo" title="' + localizeAdminCopy("Redo") + ' (Ctrl+Y)">' + localizeAdminCopy("Redo") + "</button>" +
      '<button type="button" class="btn-soft" id="admin-add-photo">' + localizeAdminCopy("Add Photo") + "</button>" +
      '<button type="button" class="btn-primary" id="admin-save">' + localizeAdminCopy("Save") + "</button>" +
      '<button type="button" class="btn-soft admin-icon-btn" id="admin-settings" title="' + localizeAdminCopy("Settings") + '" aria-label="' + localizeAdminCopy("Settings") + '">⚙</button>' +
      '<button type="button" class="admin-live-exit" id="admin-lock" title="' + localizeAdminCopy("Lock") + '" aria-label="' + localizeAdminCopy("Lock") + '">×</button>' +
      "</div>";
    var headerInner = document.querySelector(".site-header .header-inner");
    var languageSwitch = document.querySelector("#language-switch");
    if (headerInner) {
      if (languageSwitch && languageSwitch.parentNode === headerInner) {
        headerInner.insertBefore(bar, languageSwitch);
      } else {
        headerInner.appendChild(bar);
      }
    } else {
      document.body.insertBefore(bar, document.body.firstChild);
    }

    document.querySelector("#admin-undo").addEventListener("click", undoChange);
    document.querySelector("#admin-redo").addEventListener("click", redoChange);
    document.querySelector("#admin-add-photo").addEventListener("click", function () {
      pickAdPhotoFile(function (dataUrl) {
        addPhotoAdSlide(dataUrl);
      });
    });
    document.querySelector("#admin-save").addEventListener("click", function () {
      saveSiteData();
      syncToServer();
    });
    document.querySelector("#admin-settings").addEventListener("click", openSiteSettings);
    document.querySelector("#admin-lock").addEventListener("click", function () {
      var signOut = window.HaiApi && window.HaiApi.signOut
        ? window.HaiApi.signOut()
        : Promise.resolve();
      signOut
        .then(function () {
          localStorage.removeItem(AUTH_KEY);
          window.location.href = "./admin.html";
        })
        .catch(function (error) {
          toast("Sign-out failed: " + error.message, true);
        });
    });
    updateUndoRedoButtons();
  }

  function updateToolbarLanguage() {
    var bar = document.querySelector("#admin-live-bar");
    if (!bar) return;
    var title = bar.querySelector(".admin-live-left strong");
    if (title) title.textContent = localizeAdminCopy("Admin Edit Mode");
    var toastBox = bar.querySelector("#admin-live-toast");
    if (toastBox) toastBox.textContent = localizeAdminCopy("Click any text to edit. Press Save when done.");
    [["#admin-undo", "Undo"], ["#admin-redo", "Redo"], ["#admin-add-photo", "Add Photo"], ["#admin-save", "Save"], ["#admin-settings", "Settings"]].forEach(function (entry) {
      var button = bar.querySelector(entry[0]);
      if (!button) return;
      if (entry[0] === "#admin-settings") {
        button.title = localizeAdminCopy(entry[1]);
        button.setAttribute("aria-label", localizeAdminCopy(entry[1]));
      } else {
        button.textContent = localizeAdminCopy(entry[1]);
      }
    });
    var lock = bar.querySelector("#admin-lock");
    if (lock) {
      lock.title = localizeAdminCopy("Lock");
      lock.setAttribute("aria-label", localizeAdminCopy("Lock"));
    }
  }

  window.HaiAdminLive = {
    isActive: true,
    getData: function () {
      return siteData;
    },
    onReady: function (initialData, renderFn) {
      siteData = dataApi.normalize(initialData || loadSiteData());
      lastSerialized = JSON.stringify(siteData);
      historyPast = [];
      historyFuture = [];
      rerender = renderFn;
      document.body.classList.add("admin-inline-mode");
      buildToolbar();
      enableInlineTextEditing();
      wireImageClickTargets();
      if (!document.body.dataset.adminHistoryKeys) {
        document.body.dataset.adminHistoryKeys = "1";
        document.addEventListener("keydown", function (event) {
          var tag = (event.target && event.target.tagName) || "";
          if (tag === "INPUT" || tag === "TEXTAREA" || event.target.isContentEditable) return;
          if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z" && !event.shiftKey) {
            event.preventDefault();
            undoChange();
          }
          if (
            (event.ctrlKey || event.metaKey) &&
            (event.key.toLowerCase() === "y" || (event.key.toLowerCase() === "z" && event.shiftKey))
          ) {
            event.preventDefault();
            redoChange();
          }
        });
      }
    },
    onRendered: function () {
      enableInlineTextEditing();
      wireImageClickTargets();
    },
    onLanguageChanged: updateToolbarLanguage,
    handleAction: function (payload) {
      if (!payload) return;
      if (payload.action === "add-section") addSection();
      if (payload.action === "delete-section") deleteSection(payload.sectionId);
      if (payload.action === "duplicate-section") duplicateSection(payload.sectionId);
      if (payload.action === "move-section-up") moveSection(payload.sectionId, -1);
      if (payload.action === "move-section-down") moveSection(payload.sectionId, 1);
      if (payload.action === "add-item") addItem(payload.sectionId);
      if (payload.action === "delete-item") deleteItem(payload.sectionId, payload.itemIndex);
      if (payload.action === "duplicate-item") duplicateItem(payload.sectionId, payload.itemIndex);
      if (payload.action === "move-item-up") moveItem(payload.sectionId, payload.itemIndex, -1);
      if (payload.action === "move-item-down") moveItem(payload.sectionId, payload.itemIndex, 1);
      if (payload.action === "reorder") reorderList(payload);
      if (payload.action === "edit-link") openLinkEditor(payload.sectionId, payload.itemIndex);
      if (payload.action === "add-card-btn") {
        var cardSec = findSection(payload.sectionId);
        var cardIdx = Number(payload.itemIndex);
        if (!cardSec || !cardSec.items || !cardSec.items[cardIdx]) return;
        var cardItem = cardSec.items[cardIdx];
        if (!cardItem.actionType || cardItem.actionType === "none") {
          cardItem.actionType = "section";
          cardItem.actionLabel = "Open";
          var firstOpen = (siteData.sections || []).find(function (s) {
            return s.enabled !== false;
          });
          cardItem.url = firstOpen ? "#" + firstOpen.id : "#about";
          cardItem.actionStyle = "primary";
        }
        refresh();
        openLinkEditor(payload.sectionId, payload.itemIndex);
      }
      if (payload.action === "remove-card-btn") {
        var remSec = findSection(payload.sectionId);
        var remIdx = Number(payload.itemIndex);
        if (!remSec || !remSec.items || !remSec.items[remIdx]) return;
        remSec.items[remIdx].actionType = "none";
        remSec.items[remIdx].actionLabel = "";
        refresh();
        toast("Card button removed.");
      }
      if (payload.action === "set-card-image") setCardImage(payload.sectionId, payload.itemIndex);
      if (payload.action === "set-section-image") {
        var secImg = findSection(payload.sectionId);
        if (!secImg) return;
        pickImageFile(function (dataUrl) {
          secImg.imageUrl = dataUrl;
          refresh();
          toast("Section image updated.");
        });
      }
      if (payload.action === "add-section-btn") {
        var secBtnHost = findSection(payload.sectionId);
        if (!secBtnHost) return;
        if (!Array.isArray(secBtnHost.buttons)) secBtnHost.buttons = [];
        var firstOpen = (siteData.sections || []).find(function (s) {
          return s.enabled !== false;
        });
        secBtnHost.buttons.push({
          id: dataApi.createId("sbtn"),
          label: "New Button",
          href: firstOpen ? "#" + firstOpen.id : "#about",
          style: "primary"
        });
        refresh();
        editSectionBtn(payload.sectionId, secBtnHost.buttons.length - 1);
      }
      if (payload.action === "edit-section-btn") {
        editSectionBtn(payload.sectionId, payload.itemIndex);
      }
      if (payload.action === "delete-section-btn") {
        var secDel = findSection(payload.sectionId);
        if (!secDel || !secDel.buttons) return;
        secDel.buttons.splice(Number(payload.itemIndex), 1);
        refresh();
      }
      if (payload.action === "set-logo") setSiteImage("logo");
      if (payload.action === "set-hero") setSiteImage("hero");

      if (payload.action === "add-badge") {
        if (!Array.isArray(siteData.badges)) siteData.badges = [];
        siteData.badges.push({ id: dataApi.createId("badge"), text: "New" });
        refresh();
      }
      if (payload.action === "delete-badge") {
        if (!siteData.badges) return;
        siteData.badges.splice(Number(payload.itemIndex), 1);
        refresh();
      }
      if (payload.action === "add-cta") {
        if (!Array.isArray(siteData.heroCtas)) siteData.heroCtas = [];
        var firstSection = (siteData.sections || []).find(function (s) {
          return s.enabled !== false;
        });
        siteData.heroCtas.push({
          id: dataApi.createId("cta"),
          label: "New Button",
          href: firstSection ? "#" + firstSection.id : "#about",
          style: "primary"
        });
        refresh();
        editCta(siteData.heroCtas.length - 1);
      }
      if (payload.action === "delete-cta") {
        if (!siteData.heroCtas) return;
        siteData.heroCtas.splice(Number(payload.itemIndex), 1);
        refresh();
      }
      if (payload.action === "edit-cta") editCta(payload.itemIndex);
      if (payload.action === "add-footer-link") {
        if (!Array.isArray(siteData.footerLinks)) siteData.footerLinks = [];
        var firstSec = (siteData.sections || []).find(function (s) {
          return s.enabled !== false;
        });
        siteData.footerLinks.push({
          id: dataApi.createId("flink"),
          label: "New Link",
          href: firstSec ? "#" + firstSec.id : "#about"
        });
        refresh();
        editFooterLink(siteData.footerLinks.length - 1);
      }
      if (payload.action === "delete-footer-link") {
        if (!siteData.footerLinks) return;
        siteData.footerLinks.splice(Number(payload.itemIndex), 1);
        refresh();
      }
      if (payload.action === "edit-footer-link") editFooterLink(payload.itemIndex);
      if (payload.action === "add-social") openSocialEditor(null);
      if (payload.action === "edit-social") openSocialEditor(payload.itemIndex);
      if (payload.action === "delete-social") {
        if (!siteData.socialLinks) return;
        if (!window.confirm("Delete this social icon?")) return;
        siteData.socialLinks.splice(Number(payload.itemIndex), 1);
        refresh();
      }
      if (payload.action === "toggle-contact") {
        siteData.contactBlock = siteData.contactBlock || {};
        siteData.contactBlock.enabled = siteData.contactBlock.enabled === false;
        refresh();
      }
      if (payload.action === "delete-contact") {
        if (!window.confirm("Hide/delete contact section?")) return;
        siteData.contactBlock = siteData.contactBlock || {};
        siteData.contactBlock.enabled = false;
        refresh();
      }
      if (payload.action === "toggle-newsletter") {
        siteData.newsletterBlock = siteData.newsletterBlock || {};
        siteData.newsletterBlock.enabled = siteData.newsletterBlock.enabled === false;
        refresh();
      }
      if (payload.action === "delete-newsletter") {
        if (!window.confirm("Hide/delete newsletter section?")) return;
        siteData.newsletterBlock = siteData.newsletterBlock || {};
        siteData.newsletterBlock.enabled = false;
        refresh();
      }
      if (payload.action === "edit-custom-btn") {
        var editBtnItem = siteData.customButtons && siteData.customButtons[Number(payload.itemIndex)];
        if (editBtnItem) openCustomBtnEditor(editBtnItem, Number(payload.itemIndex));
      }
      if (payload.action === "delete-custom-btn") {
        var delIdx = Number(payload.itemIndex);
        if (siteData.customButtons && siteData.customButtons[delIdx]) {
          siteData.customButtons.splice(delIdx, 1);
          refresh();
        }
      }
      if (payload.action === "move-custom-btn") {
        var moveIdx = Number(payload.itemIndex);
        if (!siteData.customButtons || !siteData.customButtons[moveIdx]) return;
        var movingBtn = siteData.customButtons[moveIdx];
        var targetZone = payload.zone || movingBtn.zone;
        var toIndex = Number(payload.toIndex);
        siteData.customButtons.splice(moveIdx, 1);
        movingBtn.zone = targetZone;
        var zoneList = siteData.customButtons.filter(function (b) {
          return b.zone === targetZone;
        });
        if (Number.isNaN(toIndex) || toIndex < 0 || toIndex > zoneList.length) {
          toIndex = zoneList.length;
        }
        zoneList.splice(toIndex, 0, movingBtn);
        zoneList.forEach(function (b, i) {
          b.sortOrder = i;
        });
        siteData.customButtons.push(movingBtn);
        var settingsHost = document.querySelector("#set-custom-buttons-list");
        if (settingsHost) renderCustomButtonsList(settingsHost);
        refresh();
      }
    }
  };
})();
