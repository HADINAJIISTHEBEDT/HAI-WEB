(function () {
  "use strict";

  var dataApi = window.HaiSiteData;
  var currentLanguage = "en";
  var currentSectionId = "";
  var latestSiteData = null;
  var sectionScrollFrame = 0;
  var sectionScrollSpyWired = false;
  var isAdminPreview =
    new URLSearchParams(window.location.search).get("admin") === "1" &&
    localStorage.getItem("hai_admin_unlocked") === "1";
  var dragState = null;
  var pendingCardFocus = null;

  var AI_IMAGE_FALLBACKS = [
    "https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=900&q=84",
    "https://images.unsplash.com/photo-1485827404703-89b55fcc595e?auto=format&fit=crop&w=900&q=84",
    "https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=900&q=84",
    "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=900&q=84",
    "https://images.unsplash.com/photo-1563013544-824ae1b704d3?auto=format&fit=crop&w=900&q=84"
  ];
  var SECTION_COVER_IMAGES = {
    about: "cover-about.svg",
    services: "cover-services.svg",
    solutions: "cover-solutions.svg",
    links: "cover-links.svg",
    process: "cover-process.svg",
    "tech-stack": "cover-tech-stack.svg",
    faq: "cover-faq.svg",
    team: "cover-team.svg",
    portfolio: "cover-portfolio.svg",
    pricing: "cover-pricing.svg",
    contact: "cover-contact.svg",
    why: "cover-why.svg",
    videos: "cover-videos.svg"
  };
  var CARD_IMAGES = {
    about: {
      mission: "about-our-mission.svg",
      vision: "about-our-vision.svg",
      "core values": "about-core-values.svg"
    },
    services: {
      "web development": "image-kit/web-development.svg",
      "ai integration": "image-kit/ai-solutions.svg",
      "ai video": "image-kit/ai-solutions.svg",
      "system optimization": "services-system-optimization.svg",
      "cloud & devops": "image-kit/cloud-built-to-scale.svg",
      "security engineering": "image-kit/secure-by-design.svg",
      "custom software": "image-kit/custom-software.svg"
    },
    solutions: {
      "enterprise operations": "solutions-enterprise-operations.svg",
      "education & training": "solutions-education-training.svg",
      "e-commerce & retail": "solutions-e-commerce-retail.svg",
      "professional services": "solutions-professional-services.svg"
    },
    links: {
      "official website": "links-official-website.svg",
      "contact email": "links-contact-email.svg",
      "schedule a meeting": "links-schedule-a-meeting.svg"
    },
    process: {
      discovery: "process-1-discovery.svg",
      "planning & design": "process-2-planning-design.svg",
      development: "services-web-development.svg",
      "launch & support": "process-4-launch-support.svg"
    },
    "tech-stack": {
      frontend: "tech-stack-frontend.svg",
      backend: "tech-stack-backend.svg",
      "data & ai": "tech-stack-data-ai.svg",
      "cloud & hosting": "tech-stack-cloud-hosting.svg"
    },
    team: {
      "hadi naji": "team-hadi-naji-founder-ceo.svg",
      "fayez naji": "team-fayez-naji-co-founder.svg"
    },
    portfolio: {
      "enterprise management portal": "portfolio-enterprise-management-portal.svg",
      "smart operations dashboard": "portfolio-smart-operations-dashboard.svg",
      "digital service platform": "portfolio-digital-service-platform.svg"
    },
    pricing: {
      "starter plan": "pricing-starter-plan.svg",
      "business plan": "pricing-business-plan.svg",
      "enterprise plan": "pricing-enterprise-plan.svg"
    },
    contact: {
      "business inquiries": "contact-business-inquiries.svg",
      "technical support": "contact-technical-support.svg"
    },
    why: {
      "clear, honest pricing": "why-clear-honest-pricing.svg",
      "fast delivery": "why-fast-delivery.svg",
      "ai where it pays off": "why-ai-where-it-pays-off.svg",
      "security first": "why-security-first.svg"
    }
  };
  var DISTINCT_CARD_IMAGES = {
    services: [
      "https://images.unsplash.com/photo-1461749280684-dccba630e2f6?auto=format&fit=crop&w=900&q=84",
      "https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=900&q=84",
      "https://images.unsplash.com/photo-1485827404703-89b55fcc595e?auto=format&fit=crop&w=900&q=84",
      "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=900&q=84",
      "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=900&q=84",
      "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=900&q=84"
    ],
    links: [
      "https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=900&q=84",
      "https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=900&q=84",
      "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=900&q=84"
    ]
  };
  var HERO_IMAGE_FALLBACK =
    "https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=1600&q=88";

  function getLocalCardImage(item, section) {
    var sectionImages = CARD_IMAGES[section.id];
    if (!sectionImages) return "";
    var title = (item.title || "").toLowerCase();
    var matches = Object.keys(sectionImages);
    for (var i = 0; i < matches.length; i += 1) {
      if (title.indexOf(matches[i]) >= 0) {
        return "./assets/" + sectionImages[matches[i]];
      }
    }
    return "";
  }

  function getCardImage(item, section, itemIndex) {
    if (item.imageUrl) return item.imageUrl;
    var localCardImage = getLocalCardImage(item, section);
    if (localCardImage) return localCardImage;
    var sectionImages = DISTINCT_CARD_IMAGES[section.id];
    if (sectionImages && sectionImages[itemIndex]) return sectionImages[itemIndex];
    var text = ((section.id || "") + " " + (item.title || "")).toLowerCase();
    if (text.includes("security") || text.includes("cyber")) return AI_IMAGE_FALLBACKS[4];
    if (text.includes("cloud") || text.includes("hosting") || text.includes("enterprise")) return AI_IMAGE_FALLBACKS[3];
    if (text.includes("ai") || text.includes("data") || text.includes("innovation")) return AI_IMAGE_FALLBACKS[0];
    if (text.includes("team") || text.includes("leadership") || text.includes("project")) return AI_IMAGE_FALLBACKS[1];
    if (text.includes("web") || text.includes("development") || text.includes("frontend") || text.includes("backend")) return AI_IMAGE_FALLBACKS[2];
    return AI_IMAGE_FALLBACKS[Math.abs(itemIndex) % AI_IMAGE_FALLBACKS.length];
  }

  function sendAdminAction(payload) {
    if (!isAdminPreview) return;
    if (window.HaiAdminLive && typeof window.HaiAdminLive.handleAction === "function") {
      window.HaiAdminLive.handleAction(payload);
      return;
    }
    if (window.parent && window.parent !== window) {
      window.parent.postMessage(
        Object.assign({ source: "hai-admin-preview" }, payload),
        "*"
      );
    }
  }

  function createHoverToolbar(buttons, extraClass) {
    var bar = document.createElement("div");
    bar.className = "hover-toolbar" + (extraClass ? " " + extraClass : "");
    buttons.forEach(function (btnDef) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "hover-btn " + (btnDef.className || "");
      btn.textContent = localizeCopy(btnDef.label, currentLanguage);
      btn.addEventListener("click", function (event) {
        event.preventDefault();
        event.stopPropagation();
        btnDef.onClick();
      });
      bar.appendChild(btn);
    });
    return bar;
  }

  function focusCardInView(sectionId, cardIndex) {
    var selector =
      '[data-card-ref="' + sectionId + "/" + cardIndex + '"], #card-' + sectionId + "-" + cardIndex;
    var card = document.querySelector(selector);
    if (!card) return false;
    card.classList.add("card-deep-link-focus");
    scrollElementIntoView(card, "center");
    window.setTimeout(function () {
      card.classList.remove("card-deep-link-focus");
    }, 2600);
    var action = card.querySelector(".card-action");
    if (action && typeof action.click === "function") {
      window.setTimeout(function () {
        try {
          action.click();
        } catch (error) {}
      }, 400);
    }
    return true;
  }

  function scrollElementIntoView(element, block) {
    if (!element) return;
    var reduceMotion =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var behavior = reduceMotion ? "auto" : "smooth";
    if (block === "center") {
      element.scrollIntoView({ behavior: behavior, block: "center" });
      return;
    }

    var topOffset = 16;
    [".site-header", "#admin-live-bar"].forEach(function (selector) {
      var stickyElement = document.querySelector(selector);
      if (!stickyElement) return;
      var position = window.getComputedStyle(stickyElement).position;
      var rect = stickyElement.getBoundingClientRect();
      if ((position === "sticky" || position === "fixed") && rect.bottom > 0) {
        topOffset = Math.max(topOffset, rect.bottom + 12);
      }
    });
    var top = window.scrollY + element.getBoundingClientRect().top - topOffset;
    window.scrollTo({ top: Math.max(0, top), behavior: behavior });
  }

  function setActiveSectionLink(sectionId) {
    document.querySelectorAll("[data-nav] a[data-section-hash]").forEach(function (link) {
      link.classList.toggle("active", link.getAttribute("href") === "#" + sectionId);
    });
  }

  function updateActiveSectionFromScroll() {
    var sections = Array.prototype.slice.call(
      document.querySelectorAll("[data-sections] > .section[id]")
    );
    if (!sections.length) return;

    var activationLine = Math.max(100, Math.min(240, window.innerHeight * 0.32));
    var activeSection = sections[0];
    sections.forEach(function (section) {
      if (section.getBoundingClientRect().top <= activationLine) {
        activeSection = section;
      }
    });
    if (
      window.innerHeight + window.scrollY >=
      document.documentElement.scrollHeight - 4
    ) {
      activeSection = sections[sections.length - 1];
    }

    currentSectionId = activeSection.id;
    setActiveSectionLink(currentSectionId);
  }

  function wireSectionScrollSpy() {
    if (!sectionScrollSpyWired) {
      sectionScrollSpyWired = true;
      function scheduleUpdate() {
        if (sectionScrollFrame) return;
        sectionScrollFrame = window.requestAnimationFrame(function () {
          sectionScrollFrame = 0;
          updateActiveSectionFromScroll();
        });
      }
      window.addEventListener("scroll", scheduleUpdate, { passive: true });
      window.addEventListener("resize", scheduleUpdate);
    }
    updateActiveSectionFromScroll();
  }

  function navigateToHash(hash) {
    var id = String(hash || "")
      .replace(/^#/, "")
      .trim();
    if (!id || !latestSiteData) return false;

    var cardMatch = id.match(/^([^/]+)\/card\/(\d+)$/i);
    if (cardMatch) {
      var sectionId = cardMatch[1];
      var cardIndex = Number(cardMatch[2]);
      var section = (latestSiteData.sections || []).find(function (item) {
        return item.id === sectionId && item.enabled !== false;
      });
      if (!section) return false;
      pendingCardFocus = { sectionId: sectionId, cardIndex: cardIndex };
      currentSectionId = sectionId;
      renderPage(latestSiteData);
      return true;
    }

    var plainSection = (latestSiteData.sections || []).find(function (item) {
      return item.id === id && item.enabled !== false;
    });
    if (plainSection) {
      currentSectionId = plainSection.id;
      renderPage(latestSiteData);
      scrollElementIntoView(document.getElementById(plainSection.id));
      return true;
    }

    var el = document.getElementById(id);
    if (el) {
      scrollElementIntoView(el);
      return true;
    }
    return false;
  }

  function wireSiteHashLinks() {
    document.addEventListener("click", function (event) {
      if (document.body.classList.contains("admin-inline-mode")) return;
      var link = event.target.closest(
        "a.hero-cta, a.section-cta, .footer-link-item a, a[data-section-hash]"
      );
      if (!link) return;
      var href = link.getAttribute("href") || "";
      if (href.charAt(0) !== "#") return;
      if (navigateToHash(href)) {
        event.preventDefault();
      }
    });
  }

  function clearDragMarks() {
    document.querySelectorAll(".drag-over, .drag-insert-before, .drag-insert-after, .drag-ghost, .drop-slot-active").forEach(function (node) {
      node.classList.remove(
        "drag-over",
        "drag-insert-before",
        "drag-insert-after",
        "drag-ghost",
        "drop-slot-active"
      );
    });
    document.querySelectorAll(".drop-slot").forEach(function (node) {
      node.remove();
    });
    var line = document.querySelector("#drag-drop-line");
    if (line) line.remove();
  }

  function isHorizontalGroup(group) {
    return (
      group === "badges" ||
      group === "ctas" ||
      group === "footer" ||
      group === "social" ||
      group === "footer-cols" ||
      group === "section-btns"
    );
  }

  function getGroupItems(group, sectionId) {
    var nodes = Array.prototype.slice.call(
      document.querySelectorAll('.is-draggable[data-drag-group="' + group + '"]')
    );
    if (group === "items" || group === "section-btns") {
      nodes = nodes.filter(function (node) {
        return (node.getAttribute("data-drag-section") || "") === (sectionId || "");
      });
    }
    nodes.sort(function (a, b) {
      return Number(a.getAttribute("data-drag-index")) - Number(b.getAttribute("data-drag-index"));
    });
    return nodes;
  }

  // Build empty drop slots between items (paste targets, not swap targets)
  function buildEmptySlots(group, sectionId, fromEl, fromIndex) {
    clearDragMarks();
    fromEl.classList.add("drag-source-empty");
    var items = getGroupItems(group, sectionId);
    var parent = fromEl.parentElement;
    if (!parent) return;

    var horizontal = isHorizontalGroup(group);
    var total = items.length;

    function makeSlot(pasteIndex) {
      var slot = document.createElement("div");
      slot.className = "drop-slot" + (horizontal ? " drop-slot-h" : " drop-slot-v");
      slot.setAttribute("data-paste-index", String(pasteIndex));
      slot.setAttribute("data-drag-group", group);
      if (sectionId) slot.setAttribute("data-drag-section", sectionId);
      slot.innerHTML = "<span>Empty — drop here</span>";
      return slot;
    }

    // Slot before each item (except useless neighbor slots of the dragged item)
    items.forEach(function (item) {
      var idx = Number(item.getAttribute("data-drag-index"));
      if (idx === fromIndex) return;
      var slot = makeSlot(idx);
      parent.insertBefore(slot, item);
    });

    // Slot at the very end
    var endSlot = makeSlot(total);
    parent.appendChild(endSlot);
  }

  function findSlotUnderPointer(clientX, clientY) {
    var under = document.elementFromPoint(clientX, clientY);
    if (!under) return null;
    return under.closest(".drop-slot");
  }

  function enableDragReorder(el, group, index, sectionId) {
    if (!isAdminPreview || !el) return;
    el.classList.add("is-draggable");
    el.setAttribute("data-drag-group", group);
    el.setAttribute("data-drag-index", String(index));
    if (sectionId) el.setAttribute("data-drag-section", sectionId);
    else el.removeAttribute("data-drag-section");
    el.draggable = false;

    var handle = el.querySelector(".drag-handle");
    if (!handle) {
      handle = document.createElement("span");
      handle.className = "drag-handle";
      handle.textContent = "⋮⋮";
      el.insertBefore(handle, el.firstChild);
    }
    handle.title = localizeCopy("Drag to an empty drop place", currentLanguage);

    if (el.dataset.dragWired === "1") return;
    el.dataset.dragWired = "1";

    function onPointerDown(event) {
      if (event.button != null && event.button !== 0) return;
      if (event.target.closest(".hover-btn, .hover-toolbar, input, textarea, select, button")) return;
      if (
        event.target.closest("[contenteditable='true']") &&
        document.activeElement === event.target.closest("[contenteditable='true']")
      ) {
        return;
      }

      event.preventDefault();
      try {
        el.setPointerCapture(event.pointerId);
      } catch (error) {}

      var startX = event.clientX;
      var startY = event.clientY;
      var moved = false;
      var fromIndex = Number(el.getAttribute("data-drag-index"));
      var sec = el.getAttribute("data-drag-section") || "";
      var slotsReady = false;

      dragState = {
        group: group,
        fromIndex: fromIndex,
        sectionId: sec,
        el: el,
        insertAt: null
      };

      function onMove(ev) {
        if (Math.abs(ev.clientX - startX) + Math.abs(ev.clientY - startY) > 4) moved = true;
        if (!moved || !dragState) return;

        if (!slotsReady) {
          buildEmptySlots(group, sec, el, fromIndex);
          el.classList.add("is-dragging");
          document.body.classList.add("is-drag-active");
          slotsReady = true;
        }

        document.querySelectorAll(".drop-slot-active").forEach(function (node) {
          node.classList.remove("drop-slot-active");
        });

        var slot = findSlotUnderPointer(ev.clientX, ev.clientY);
        if (slot) {
          slot.classList.add("drop-slot-active");
          dragState.insertAt = Number(slot.getAttribute("data-paste-index"));
        } else {
          dragState.insertAt = null;
        }
      }

      function onUp() {
        document.removeEventListener("pointermove", onMove);
        document.removeEventListener("pointerup", onUp);
        document.removeEventListener("pointercancel", onUp);
        try {
          el.releasePointerCapture(event.pointerId);
        } catch (error) {}

        var state = dragState;
        var pasteAt = state ? state.insertAt : null;

        el.classList.remove("is-dragging", "drag-source-empty");
        document.body.classList.remove("is-drag-active");
        clearDragMarks();
        dragState = null;

        if (!state || !moved || pasteAt == null || Number.isNaN(pasteAt)) return;
        // No-op if dropping into the hole left by itself
        if (pasteAt === state.fromIndex || pasteAt === state.fromIndex + 1) return;

        sendAdminAction({
          action: "reorder",
          group: state.group,
          sectionId: state.sectionId,
          fromIndex: state.fromIndex,
          toIndex: pasteAt,
          mode: "insert"
        });
      }

      document.addEventListener("pointermove", onMove);
      document.addEventListener("pointerup", onUp);
      document.addEventListener("pointercancel", onUp);
    }

    handle.addEventListener("pointerdown", onPointerDown);
    el.addEventListener("pointerdown", function (event) {
      if (event.target.closest(".drag-handle")) return;
      onPointerDown(event);
    });
  }

  var SECTION_I18N = {
    ar: {
      about: {
        title: "من نحن",
        description:
          "شركة HAI للبرمجيات الذكية متخصصة في تطوير منصات الويب الذكية، وأتمتة الأعمال، وبناء الأنظمة الموثوقة. ونساعد المؤسسات على تحويل أفكارها إلى حلول عملية جاهزة للإطلاق، بالاستفادة من الذكاء الاصطناعي والالتزام بأعلى المعايير الهندسية."
      },
      services: {
        title: "خدماتنا",
        description: "نقدّم خدمات برمجية متكاملة من التخطيط والتصميم إلى الإطلاق والتطوير المستمر."
      },
      solutions: {
        title: "القطاعات والحلول",
        description: "نطوّر حلولاً رقمية مخصصة لقطاعات ونماذج عمل مختلفة."
      },
      links: {
        title: "روابط مهمة",
        description: "روابط رسمية وموارد مفيدة وقنوات تواصل مباشرة."
      },
      process: {
        title: "طريقة عملنا",
        description: "منهج عمل منظم يركز على السرعة والجودة والشفافية في كل مرحلة."
      },
      "tech-stack": {
        title: "التقنيات المستخدمة",
        description: "نعتمد تقنيات حديثة وموثوقة للواجهات والخوادم والبيانات والحوسبة السحابية."
      },
      faq: {
        title: "الأسئلة الشائعة",
        description: "إجابات واضحة عن أكثر الأسئلة شيوعاً حول خدماتنا وآلية التعاون والجداول الزمنية."
      },
      team: {
        title: "فريقنا",
        description: "فريق قيادة شركة HAI للبرمجيات الذكية."
      },
      portfolio: {
        title: "الأعمال والمشاريع",
        description: "نماذج مختارة من المشاريع والحلول البرمجية التي أنجزناها."
      },
      pricing: {
        title: "الباقات والأسعار",
        description: "نماذج تعاون مرنة للشركات الناشئة والشركات المتوسطة والمؤسسات."
      },
      contact: {
        title: "التواصل",
        description:
          "البريد: contact@haisoftware.com | الهاتف: +961 00 000 000 | العنوان: لبنان"
      }
    }
  };

  var ARABIC_COPY = {
    "HAI SOFTWARE INTELLIGENCE": "هاي للبرمجيات الذكية",
    "AI Engineering · Secure Systems · Digital Products": "هندسة الذكاء الاصطناعي · أنظمة آمنة · منتجات رقمية",
    AI: "الذكاء الاصطناعي",
    Cloud: "السحابة",
    Secure: "الأمان",
    Code: "برمجة",
    Develop: "تطوير",
    Solve: "حلول",
    Innovate: "ابتكار",
    Grow: "نمو",
    "Ready solutions": "حلول جاهزة",
    "Built to scale": "مصممة للتوسع",
    "By design": "منذ مرحلة التصميم",
    "Secure by design": "الأمان منذ التصميم",
    "AI, cloud, and secure technology": "تقنيات الذكاء الاصطناعي والحوسبة السحابية والأمن",
    Menu: "القائمة",
    Name: "الاسم",
    Email: "البريد الإلكتروني",
    Message: "الرسالة",
    "Send a Message": "أرسل رسالة",
    "Tell us about your project and we will get back to you.": "أخبرنا عن مشروعك، وسنتواصل معك في أقرب وقت.",
    "Send Message": "إرسال الرسالة",
    "Stay Updated": "ابقَ على اطلاع",
    "Get product updates and software insights from HAI.": "تعرّف على أحدث منتجات HAI ورؤاها في مجال البرمجيات.",
    Subscribe: "اشترك",
    "your@email.com": "بريدك الإلكتروني",
    "Search sections...": "ابحث في الأقسام...",
    "All rights reserved.": "جميع الحقوق محفوظة.",
    "Sections": "الأقسام",
    "Admin Panel": "لوحة الإدارة",
    "Back to top": "العودة إلى الأعلى",
    "Preview": "معاينة",
    Image: "صورة",
    Video: "فيديو",
    "Card image": "صورة البطاقة",
    "Video URL:": "رابط الفيديو:",
    "Button": "زر",
    "Open Link": "فتح الرابط",
    "Open": "فتح",
    "Visit website": "زيارة الموقع",
    "Email HAI": "مراسلة HAI",
    "Request a meeting": "طلب اجتماع",
    "Contact Us": "تواصل معنا",
    "About Us": "من نحن",
    Services: "الخدمات",
    "Official Website": "الموقع الرسمي",
    "Visit the HAI SOFTWARE INTELLIGENCE website.": "تصفّح الموقع الرسمي لشركة HAI للبرمجيات الذكية.",
    "Contact Email": "البريد الإلكتروني للتواصل",
    "Reach HAI SOFTWARE INTELLIGENCE directly.": "تواصل مباشرةً مع شركة HAI للبرمجيات الذكية.",
    "Schedule a Meeting": "حدّد موعد اجتماع",
    "Email our team to arrange a project discovery meeting.": "راسل فريقنا لتنسيق اجتماع أولي لمناقشة مشروعك.",
    "Our Mission": "رسالتنا",
    "Deliver powerful and easy-to-use software solutions that improve productivity and create measurable business value.": "تقديم حلول برمجية قوية وسهلة الاستخدام، تعزز الإنتاجية وتحقق قيمة ملموسة للأعمال.",
    "Our Vision": "رؤيتنا",
    "Become a trusted global partner for intelligent software transformation and innovation.": "أن نصبح شريكاً عالمياً موثوقاً في التحول الرقمي الذكي والابتكار.",
    "Core Values": "قيمنا الجوهرية",
    "Quality, security, speed, transparency, and long-term partnership.": "الجودة، والأمان، والسرعة، والشفافية، والشراكة طويلة الأمد.",
    "Web Development": "تطوير الويب",
    "Custom responsive websites, dashboards, portals, and full-stack web applications.": "تصميم وتطوير مواقع متجاوبة ولوحات تحكم وبوابات وتطبيقات ويب متكاملة.",
    "Custom Software": "برمجيات مخصصة",
    "Purpose-built applications designed around your workflows, users, and business goals.": "تطبيقات مصممة خصيصاً لتلائم آليات عملك ومستخدميك وأهدافك التجارية.",
    "AI Integration": "دمج الذكاء الاصطناعي",
    "Integrate machine intelligence into operations, support systems, and business analytics.": "دمج تقنيات الذكاء الاصطناعي في العمليات وأنظمة الدعم وتحليلات الأعمال.",
    "System Optimization": "تحسين الأنظمة",
    "Performance tuning, scaling architecture, and reliability improvements for existing systems.": "تحسين الأداء، وتوسيع البنية التقنية، ورفع موثوقية الأنظمة القائمة.",
    "Cloud & DevOps": "الحوسبة السحابية وعمليات التطوير",
    "Cloud deployment pipelines, monitoring, CI/CD, and infrastructure best practices.": "خطوط نشر سحابية، ومراقبة مستمرة، وتكامل ونشر متواصلان، وأفضل ممارسات البنية التحتية.",
    "Security Engineering": "هندسة الأمن السيبراني",
    "Secure coding, access controls, and architecture hardening for business-critical apps.": "برمجة آمنة، وضبط للصلاحيات، وتعزيز للبنية التقنية للتطبيقات الحيوية للأعمال.",
    "Industries & Solutions": "القطاعات والحلول",
    "We build tailored software products for different sectors and operating models.": "نطوّر منتجات برمجية مصممة لتلبية احتياجات قطاعات ونماذج تشغيل متنوعة.",
    "Enterprise Operations": "عمليات المؤسسات",
    "Internal systems for workflow management, approvals, task automation, and reporting.": "أنظمة داخلية لإدارة سير العمل والموافقات وأتمتة المهام وإعداد التقارير.",
    "Education & Training": "التعليم والتدريب",
    "Learning portals, progress dashboards, content systems, and communication tools.": "بوابات تعليمية ولوحات لمتابعة التقدم وأنظمة لإدارة المحتوى وأدوات للتواصل.",
    "E-commerce & Retail": "التجارة الإلكترونية والتجزئة",
    "Smart storefronts, product management systems, and customer engagement features.": "متاجر إلكترونية ذكية وأنظمة لإدارة المنتجات وأدوات لتعزيز تفاعل العملاء.",
    "Professional Services": "الخدمات المهنية",
    "Service portals, booking systems, service tracking, and digital business workflows.": "بوابات للخدمات وأنظمة للحجز ومتابعة الطلبات وإدارة إجراءات الأعمال رقمياً.",
    "Useful Links": "روابط مفيدة",
    "Official links, resources, and communication channels.": "روابط رسمية وموارد مفيدة وقنوات للتواصل.",
    "How We Work": "منهجية عملنا",
    "Our delivery process is structured for speed, quality, and transparency.": "نتبع منهجية تنفيذ منظمة تضمن السرعة والجودة والشفافية في جميع المراحل.",
    "1. Discovery": "١. الاستكشاف",
    "Understand goals, users, technical requirements, and business priorities.": "نحدّد الأهداف والمستخدمين والمتطلبات التقنية وأولويات العمل.",
    "2. Planning & Design": "٢. التخطيط والتصميم",
    "Define architecture, milestones, UX direction, and implementation roadmap.": "نضع البنية التقنية والمراحل الرئيسية وتوجه تجربة المستخدم وخطة التنفيذ.",
    "3. Development": "٣. التطوير",
    "Build iteratively with continuous testing, reviews, and communication.": "نطوّر الحل على مراحل، مع الاختبار والمراجعة والتواصل المستمر.",
    "4. Launch & Support": "٤. الإطلاق والدعم",
    "Deploy, monitor, optimize, and support your platform after release.": "نطلق منصتك ونراقبها ونحسّنها، ونواصل دعمها بعد النشر.",
    "Technology Stack": "التقنيات المستخدمة",
    "We use reliable modern technologies for front-end, back-end, data, and cloud.": "نستخدم تقنيات حديثة وموثوقة للواجهات الأمامية والخلفية والبيانات والحوسبة السحابية.",
    Frontend: "الواجهة الأمامية",
    "HTML, CSS, JavaScript, TypeScript, React, and modern UI frameworks.": "HTML وCSS وJavaScript وTypeScript وReact وأطر العمل الحديثة لبناء واجهات المستخدم.",
    Backend: "الواجهة الخلفية",
    "Node.js, Python, REST APIs, authentication systems, and scalable services.": "Node.js وPython وواجهات REST وأنظمة المصادقة والخدمات القابلة للتوسع.",
    "Data & AI": "البيانات والذكاء الاصطناعي",
    "SQL databases, analytics pipelines, and AI model integrations.": "قواعد بيانات SQL وخطوط معالجة التحليلات ودمج نماذج الذكاء الاصطناعي.",
    "Cloud & Hosting": "الحوسبة السحابية والاستضافة",
    "Cloud hosting, CDN delivery, and secure deployment workflows.": "استضافة سحابية وتوزيع عبر شبكات توصيل المحتوى (CDN) وإجراءات نشر آمنة.",
    "Frequently Asked Questions": "الأسئلة الشائعة",
    "Answers to common questions about our services, timelines, and collaboration.": "إجابات عن الأسئلة الشائعة حول خدماتنا ومدد التنفيذ وآلية التعاون.",
    "How long does a project take?": "كم يستغرق تنفيذ المشروع؟",
    "Project timelines depend on complexity; small websites can launch in weeks, larger platforms in phases.": "تختلف مدة التنفيذ بحسب تعقيد المشروع؛ فقد يُنجز الموقع البسيط خلال أسابيع، بينما تُطوّر المنصات الأكبر على مراحل.",
    "Do you provide maintenance after launch?": "هل تقدمون خدمات الصيانة بعد الإطلاق؟",
    "Yes. We provide support, updates, monitoring, and feature expansion plans.": "نعم. نقدّم الدعم والتحديثات والمراقبة وخططاً لتوسيع الخصائص.",
    "Can we request custom features later?": "هل يمكننا طلب خصائص مخصصة لاحقاً؟",
    "Absolutely. The platform is built to evolve, and your admin workflow already supports content expansion.": "بالتأكيد. صُممت المنصة لتتطور مع احتياجاتك، كما تتيح لوحة الإدارة إضافة المزيد من المحتوى.",
    "Hadi Naji - Founder & CEO": "هادي ناجي — المؤسس والرئيس التنفيذي",
    "Leads company strategy, product direction, and innovation initiatives.": "يقود استراتيجية الشركة وتوجه المنتجات ومبادرات الابتكار.",
    "Fayez Naji - Co-Founder": "فايز ناجي — الشريك المؤسس",
    "Co-leads the company and supports product and business direction.": "يشارك في قيادة الشركة ودعم توجهاتها في المنتجات والأعمال.",
    "Portfolio / Projects": "معرض الأعمال والمشاريع",
    "Selected software projects and business solutions.": "نماذج مختارة من المشاريع البرمجية والحلول المخصصة للأعمال.",
    "Enterprise Management Portal": "بوابة إدارة المؤسسات",
    "Centralized workflow, approvals, and reporting platform for internal operations.": "منصة موحّدة لإدارة سير العمل والموافقات والتقارير والعمليات الداخلية.",
    "Smart Operations Dashboard": "لوحة ذكية لإدارة العمليات",
    "Real-time analytics and performance dashboard for service businesses.": "لوحة لمتابعة الأداء وتحليل البيانات لحظياً في شركات الخدمات.",
    "Digital Service Platform": "منصة الخدمات الرقمية",
    "Online booking, account management, and communication suite.": "منظومة متكاملة للحجز الإلكتروني وإدارة الحسابات والتواصل.",
    "Pricing / Plans": "الأسعار والباقات",
    "Flexible engagement models for startups, SMEs, and enterprises.": "نماذج تعاون مرنة تناسب الشركات الناشئة والصغيرة والمتوسطة والمؤسسات.",
    "Starter Plan": "الباقة التأسيسية",
    "Landing pages, small business websites, and essential integrations. Ideal for early-stage teams.": "صفحات هبوط ومواقع للشركات الصغيرة وعمليات تكامل أساسية؛ خيار مثالي للفرق في بداياتها.",
    "Business Plan": "باقة الأعمال",
    "Full web applications, admin systems, and structured support for growing companies.": "تطبيقات ويب متكاملة وأنظمة إدارية ودعم منظم للشركات النامية.",
    "Enterprise Plan": "باقة المؤسسات",
    "Custom architecture, advanced security, automation, and dedicated long-term partnership.": "بنية تقنية مخصصة وأمن متقدم وأتمتة وشراكة طويلة الأمد.",
    "Contact": "التواصل",
    "Business Inquiries": "استفسارات الأعمال",
    "For new projects, partnerships, and proposals.": "للاستفسار عن المشاريع الجديدة والشراكات والمقترحات.",
    "Technical Support": "الدعم التقني",
    "For product support, issue reporting, and maintenance requests.": "للحصول على دعم المنتجات والإبلاغ عن المشكلات وطلب الصيانة.",
    YouTube: "يوتيوب",
    Instagram: "إنستغرام",
    Facebook: "فيسبوك",
    "No cards yet. Hover this section and click + Add Card.": "لا توجد بطاقات بعد. مرّر المؤشر فوق هذا القسم، ثم اختر «إضافة بطاقة».",
    "Company highlights": "أبرز مزايانا",
    "+ Add": "+ إضافة",
    Img: "صورة",
    "+ Btn": "+ زر",
    Link: "رابط",
    Dup: "نسخ",
    Up: "أعلى",
    Down: "أسفل",
    Delete: "حذف",
    Del: "حذف",
    "+ Section": "+ قسم",
    "+ Card": "+ بطاقة",
    Edit: "تعديل",
    "+ Badge": "+ شارة",
    "+ Link": "+ رابط",
    "+ Social": "+ حساب",
    Hide: "إخفاء",
    Show: "إظهار",
    "Add button next to Contact Us": "إضافة زر بجوار «تواصل معنا»",
    "Drag to an empty drop place": "اسحب إلى موضع فارغ",
    "Remove button": "إزالة الزر"
  };

  function localizeCopy(value, lang) {
    if (lang !== "ar" || !value) return value;
    return ARABIC_COPY[value] || value;
  }

  function getLocalizedBlockText(block, field, fallback, lang) {
    var localized = block && block.i18n && block.i18n[lang] && block.i18n[lang][field];
    return localized || localizeCopy((block && block[field]) || fallback, lang);
  }

  function applyStaticTranslations() {
    document.querySelectorAll("[data-copy-key]").forEach(function (el) {
      var key = el.getAttribute("data-copy-key");
      var value = {
        menu: "Menu",
        "hero-eyebrow": "AI Engineering · Secure Systems · Digital Products",
        "proof-ai": "AI",
        "proof-cloud": "Cloud",
        "proof-secure": "Secure",
        "proof-ai-desc": "Ready solutions",
        "proof-cloud-desc": "Built to scale",
        "proof-secure-desc": "By design",
        "secure-by-design": "Secure by design",
        "contact-name": "Name",
        "contact-email": "Email",
        "contact-message": "Message"
      }[key];
      if (value) el.textContent = localizeCopy(value, currentLanguage);
    });

    document.querySelectorAll("[data-copy-placeholder]").forEach(function (el) {
      var key = el.getAttribute("data-copy-placeholder");
      var value = key === "search-placeholder" ? "Search sections..." : "your@email.com";
      el.placeholder = localizeCopy(value, currentLanguage);
    });

    document.querySelectorAll("[data-copy-aria]").forEach(function (el) {
      var key = el.getAttribute("data-copy-aria");
      if (key === "banner-label") {
        el.setAttribute("aria-label", localizeCopy("AI, cloud, and secure technology", currentLanguage));
      }
      if (key === "proof-label") {
        el.setAttribute("aria-label", localizeCopy("Company highlights", currentLanguage));
      }
    });

    var backToTop = document.querySelector("#back-to-top");
    if (backToTop) {
      backToTop.setAttribute(
        "aria-label",
        localizeCopy("Back to top", currentLanguage)
      );
    }

    var menuButton = document.querySelector("#mobile-menu-btn");
    if (menuButton) {
      menuButton.setAttribute("aria-label", localizeCopy("Menu", currentLanguage));
    }
  }

  function setThemeColor(color) {
    var valid = /^#[\da-fA-F]{6}$/.test(color) ? color : "#1e72ff";
    document.documentElement.style.setProperty("--primary", valid);
  }

  function applyFooterColumnOrder(data) {
    var grid = document.querySelector("[data-footer-grid]");
    if (!grid) return;
    var order =
      Array.isArray(data.footerOrder) && data.footerOrder.length
        ? data.footerOrder.slice()
        : ["brand", "links", "social"];
    order.forEach(function (key, index) {
      var col = grid.querySelector('[data-footer-col="' + key + '"]');
      if (!col) return;
      grid.appendChild(col);
      if (isAdminPreview) {
        col.classList.add("editable-block", "footer-col-draggable");
        enableDragReorder(col, "footer-cols", index);
      }
    });
  }

  function applyFreeTextOverrides(data) {
    var map = currentLanguage === "en"
      ? data && data.textOverrides
      : data && data.textOverridesByLanguage && data.textOverridesByLanguage[currentLanguage];
    if (!map) return;
    Object.keys(map).forEach(function (key) {
      if (key.indexOf("placeholder:") === 0) {
        var targetName = key.slice("placeholder:".length);
        var field =
          document.getElementById(targetName) ||
          document.querySelector('[name="' + targetName + '"]');
        if (field && "placeholder" in field) field.setAttribute("placeholder", map[key]);
        return;
      }
      var el = document.querySelector('[data-free-text="' + key + '"]');
      if (!el && key.indexOf("id:") === 0) {
        el = document.getElementById(key.slice(3));
      }
      if (!el && key.indexOf("copy:") === 0) {
        el = document.querySelector('[data-copy-key="' + key.slice(5) + '"]');
      }
      if (el) el.textContent = map[key];
    });
  }

  function applyImageOverrides(data) {
    var map = data && data.imageOverrides ? data.imageOverrides : null;
    if (!map) return;
    document.querySelectorAll("[data-image-edit]").forEach(function (image) {
      var key = image.getAttribute("data-image-edit");
      if (map[key]) image.src = map[key];
    });
  }

  function createSafeText(value) {
    return (value || "").toString();
  }

  function getLanguageData(data, lang) {
    if (!data || !data.translations) return {};
    return data.translations[lang] || {};
  }

  function localizeSection(section, lang) {
    var table = SECTION_I18N[lang] || {};
    var match = table[section.id] || {};
    var localized = section.i18n && section.i18n[lang] ? section.i18n[lang] : {};
    return {
      title: localized.title || match.title || localizeCopy(section.title, lang),
      description: localized.description || match.description || localizeCopy(section.description, lang)
    };
  }

  function getLocalizedItemText(item, lang, field) {
    if (item && item.i18n && item.i18n[lang] && item.i18n[lang][field]) {
      return item.i18n[lang][field];
    }
    return item && item[field] ? localizeCopy(item[field], lang) : "";
  }

  function getYouTubeEmbed(url) {
    if (!url) return "";
    var value = url.trim();
    var direct = value.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&?/]+)/i);
    if (direct && direct[1]) {
      return "https://www.youtube.com/embed/" + direct[1];
    }
    if (value.indexOf("youtube.com/embed/") > -1) {
      return value;
    }
    return "";
  }

  function openMediaModal(title, contentNode) {
    var existing = document.querySelector(".media-modal");
    if (existing) existing.remove();

    var modal = document.createElement("div");
    modal.className = "media-modal";
    modal.innerHTML =
      '<div class="media-modal-backdrop"></div><div class="media-modal-card"><button class="media-modal-close">x</button><h3></h3><div class="media-modal-body"></div></div>';
    modal.querySelector("h3").textContent = title || "Preview";
    modal.querySelector(".media-modal-body").appendChild(contentNode);
    modal.querySelector(".media-modal-backdrop").addEventListener("click", function () {
      modal.remove();
    });
    modal.querySelector(".media-modal-close").addEventListener("click", function () {
      modal.remove();
    });
    document.body.appendChild(modal);
  }

  function createActionButton(item, uiLabels, sectionId, itemIndex) {
    var actionType = item.actionType || "";
    var buttonLabel =
      getLocalizedItemText(item, currentLanguage, "actionLabel") ||
      item.actionLabel ||
      uiLabels.openLink ||
      "Open";
    if (!actionType || actionType === "none") return null;
    var wrap = document.createElement("div");
    wrap.className = "card-actions card-action-wrap";
    var btn = document.createElement("a");
    btn.href = item.url || "#";
    btn.className =
      "card-action " + (item.actionStyle === "soft" ? "btn-soft" : "btn-primary");
    if (actionType === "link" && item.url && item.url.charAt(0) !== "#") {
      btn.target = "_blank";
      btn.rel = "noopener noreferrer";
    }
    btn.textContent = buttonLabel;
    if (isAdminPreview) {
      btn.setAttribute("data-inline-edit", "item-action-label");
      btn.setAttribute("data-section-id", sectionId || "");
      btn.setAttribute("data-item-index", String(itemIndex));
    }
    btn.addEventListener("click", function (event) {
      event.preventDefault();
      if (isAdminPreview) return;
      if (actionType === "link" && item.url) {
        if (String(item.url).charAt(0) === "#") {
          navigateToHash(item.url);
          return;
        }
        window.open(item.url, "_blank", "noopener,noreferrer");
        return;
      }
      if (actionType === "section" || actionType === "card") {
        navigateToHash(item.url || "#");
        return;
      }
      if (actionType === "video") {
        var embedUrl = getYouTubeEmbed(item.videoUrl || item.url);
        if (embedUrl) {
          var iframe = document.createElement("iframe");
          iframe.src = embedUrl;
          iframe.allow =
            "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
          iframe.referrerPolicy = "strict-origin-when-cross-origin";
          iframe.allowFullscreen = true;
          iframe.style.width = "100%";
          iframe.style.height = "360px";
          iframe.style.border = "0";
          openMediaModal(getLocalizedItemText(item, currentLanguage, "title") || localizeCopy("Video", currentLanguage), iframe);
        } else if (item.videoUrl) {
          window.open(item.videoUrl, "_blank", "noopener,noreferrer");
        }
        return;
      }
      if (actionType === "image" && item.imageUrl) {
        var img = document.createElement("img");
        img.src = item.imageUrl;
        img.alt = getLocalizedItemText(item, currentLanguage, "title") || localizeCopy("Image", currentLanguage);
        img.style.width = "100%";
        openMediaModal(getLocalizedItemText(item, currentLanguage, "title") || localizeCopy("Image", currentLanguage), img);
      }
    });
    wrap.appendChild(btn);
    if (isAdminPreview) {
      var del = document.createElement("button");
      del.type = "button";
      del.className = "card-action-del";
      del.textContent = "×";
      del.title = localizeCopy("Remove button", currentLanguage);
      del.addEventListener("click", function (event) {
        event.preventDefault();
        event.stopPropagation();
        sendAdminAction({
          action: "remove-card-btn",
          sectionId: sectionId,
          itemIndex: itemIndex
        });
      });
      wrap.appendChild(del);
    }
    return wrap;
  }

  function appendCardActions(card, actionWrap) {
    if (!card || !actionWrap) return;
    var row = card.querySelector(".card-actions");
    if (!row) {
      row = document.createElement("div");
      row.className = "card-actions";
      card.appendChild(row);
    }
    while (actionWrap.firstChild) {
      row.appendChild(actionWrap.firstChild);
    }
  }

  function decorateCard(card, section, itemIndex) {
    card.setAttribute("data-card-ref", section.id + "/" + itemIndex);
    card.id = "card-" + section.id + "-" + itemIndex;
    if (!isAdminPreview) return card;
    card.classList.add("editable-block");
    card.appendChild(
      createHoverToolbar([
        {
          label: "+ Add",
          className: "hover-btn-add",
          onClick: function () {
            sendAdminAction({ action: "add-item", sectionId: section.id });
          }
        },
        {
          label: "Img",
          className: "hover-btn-link",
          onClick: function () {
            sendAdminAction({
              action: "set-card-image",
              sectionId: section.id,
              itemIndex: itemIndex
            });
          }
        },
        {
          label: "+ Btn",
          className: "hover-btn-add",
          onClick: function () {
            sendAdminAction({
              action: "add-card-btn",
              sectionId: section.id,
              itemIndex: itemIndex
            });
          }
        },
        {
          label: "Link",
          className: "hover-btn-link",
          onClick: function () {
            sendAdminAction({
              action: "edit-link",
              sectionId: section.id,
              itemIndex: itemIndex
            });
          }
        },
        {
          label: "Dup",
          className: "hover-btn-add",
          onClick: function () {
            sendAdminAction({
              action: "duplicate-item",
              sectionId: section.id,
              itemIndex: itemIndex
            });
          }
        },
        {
          label: "Up",
          className: "hover-btn-add",
          onClick: function () {
            sendAdminAction({
              action: "move-item-up",
              sectionId: section.id,
              itemIndex: itemIndex
            });
          }
        },
        {
          label: "Down",
          className: "hover-btn-add",
          onClick: function () {
            sendAdminAction({
              action: "move-item-down",
              sectionId: section.id,
              itemIndex: itemIndex
            });
          }
        },
        {
          label: "Delete",
          className: "hover-btn-delete",
          onClick: function () {
            sendAdminAction({
              action: "delete-item",
              sectionId: section.id,
              itemIndex: itemIndex
            });
          }
        }
      ])
    );
    enableDragReorder(card, "items", itemIndex, section.id);
    return card;
  }

  function renderSection(section, lang, uiLabels) {
    var wrapper = document.createElement("section");
    wrapper.className = "section reveal show section-view-transition";
    wrapper.id = section.id;
    if (isAdminPreview) {
      wrapper.classList.add("editable-block");
      wrapper.appendChild(
        createHoverToolbar([
          {
            label: "+ Section",
            className: "hover-btn-add",
            onClick: function () {
              sendAdminAction({ action: "add-section" });
            }
          },
          {
            label: "+ Card",
            className: "hover-btn-add",
            onClick: function () {
              sendAdminAction({ action: "add-item", sectionId: section.id });
            }
          },
          {
            label: "+ Btn",
            className: "hover-btn-add",
            onClick: function () {
              sendAdminAction({ action: "add-section-btn", sectionId: section.id });
            }
          },
          {
            label: "Img",
            className: "hover-btn-link",
            onClick: function () {
              sendAdminAction({ action: "set-section-image", sectionId: section.id });
            }
          },
          {
            label: "Dup",
            className: "hover-btn-add",
            onClick: function () {
              sendAdminAction({ action: "duplicate-section", sectionId: section.id });
            }
          },
          {
            label: "Up",
            className: "hover-btn-add",
            onClick: function () {
              sendAdminAction({ action: "move-section-up", sectionId: section.id });
            }
          },
          {
            label: "Down",
            className: "hover-btn-add",
            onClick: function () {
              sendAdminAction({ action: "move-section-down", sectionId: section.id });
            }
          },
          {
            label: "Delete",
            className: "hover-btn-delete",
            onClick: function () {
              sendAdminAction({ action: "delete-section", sectionId: section.id });
            }
          }
        ])
      );
    }

    var localizedSection = localizeSection(section, lang);

    var title = document.createElement("h2");
    title.textContent = createSafeText(localizedSection.title);
    if (isAdminPreview) {
      title.setAttribute("data-inline-edit", "section-title");
      title.setAttribute("data-section-id", section.id);
    }
    wrapper.appendChild(title);

    if (localizedSection.description || isAdminPreview) {
      var desc = document.createElement("p");
      desc.className = "section-description";
      desc.textContent = createSafeText(localizedSection.description || "");
      if (isAdminPreview) {
        desc.setAttribute("data-inline-edit", "section-description");
        desc.setAttribute("data-section-id", section.id);
      }
      wrapper.appendChild(desc);
    }

    var sectionCoverImage =
      section.imageUrl ||
      (SECTION_COVER_IMAGES[section.id]
        ? "./assets/" + SECTION_COVER_IMAGES[section.id]
        : "");
    if (sectionCoverImage) {
      var sectionImg = document.createElement("img");
      sectionImg.className = "section-cover-image";
      sectionImg.setAttribute("data-image-edit", "section-cover:" + section.id);
      sectionImg.loading = "lazy";
      sectionImg.decoding = "async";
      sectionImg.src = sectionCoverImage;
      sectionImg.alt = localizedSection.title || "Section";
      wrapper.appendChild(sectionImg);
    }

    var sectionBtns = Array.isArray(section.buttons) ? section.buttons : [];
    if (sectionBtns.length || isAdminPreview) {
      var btnsRow = document.createElement("div");
      btnsRow.className = "section-actions";
      sectionBtns.forEach(function (btnDef, btnIndex) {
        var wrap = document.createElement("div");
        wrap.className = "section-btn-item editable-block";
        var a = document.createElement("a");
        a.className = (btnDef.style === "soft" ? "btn-soft" : "btn-primary") + " section-cta";
        a.href = btnDef.href || "#";
        var label = document.createElement("span");
        label.textContent = getLocalizedItemText(btnDef, currentLanguage, "label") || localizeCopy("Button", currentLanguage);
        if (isAdminPreview) {
          label.setAttribute("data-inline-edit", "section-btn-label");
          label.setAttribute("data-section-id", section.id);
          label.setAttribute("data-item-index", String(btnIndex));
        }
        a.appendChild(label);
        wrap.appendChild(a);
        if (isAdminPreview) {
          wrap.appendChild(
            createHoverToolbar(
              [
                {
                  label: "Edit",
                  className: "hover-btn-link",
                  onClick: function () {
                    sendAdminAction({
                      action: "edit-section-btn",
                      sectionId: section.id,
                      itemIndex: btnIndex
                    });
                  }
                },
                {
                  label: "Del",
                  className: "hover-btn-delete",
                  onClick: function () {
                    sendAdminAction({
                      action: "delete-section-btn",
                      sectionId: section.id,
                      itemIndex: btnIndex
                    });
                  }
                }
              ],
              "hover-toolbar-compact"
            )
          );
          enableDragReorder(wrap, "section-btns", btnIndex, section.id);
          a.addEventListener("click", function (event) {
            event.preventDefault();
          });
        } else {
          a.addEventListener("click", function (event) {
            var href = a.getAttribute("href") || "";
            if (href.charAt(0) === "#" && navigateToHash(href)) event.preventDefault();
          });
        }
        btnsRow.appendChild(wrap);
      });
      wrapper.appendChild(btnsRow);
    }

    var items = Array.isArray(section.items) ? section.items : [];

    if (section.type === "videos") {
      var videoGrid = document.createElement("div");
      videoGrid.className = "video-grid";
      items.forEach(function (item, itemIndex) {
        var card = document.createElement("div");
        card.className = "card";

        var h3 = document.createElement("h3");
        h3.textContent = getLocalizedItemText(item, lang, "title") || "Video";
        if (isAdminPreview) {
          h3.setAttribute("data-inline-edit", "item-title");
          h3.setAttribute("data-section-id", section.id);
          h3.setAttribute("data-item-index", String(itemIndex));
        }
        card.appendChild(h3);

        var embed = getYouTubeEmbed(item.videoUrl || item.url);
        if (embed) {
          var frameWrap = document.createElement("div");
          frameWrap.className = "video-frame";
          var iframe = document.createElement("iframe");
          iframe.src = embed;
          iframe.title = item.title || "Embedded Video";
          iframe.allow =
            "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
          iframe.referrerPolicy = "strict-origin-when-cross-origin";
          iframe.allowFullscreen = true;
          frameWrap.appendChild(iframe);
          card.appendChild(frameWrap);
        } else if (item.videoUrl) {
          var p = document.createElement("p");
          p.textContent = (uiLabels.videoUrlLabel || "Video URL:") + " " + item.videoUrl;
          card.appendChild(p);
        }

        if (getLocalizedItemText(item, lang, "description") || isAdminPreview) {
          var d = document.createElement("p");
          d.textContent = getLocalizedItemText(item, lang, "description") || "";
          if (isAdminPreview) {
            d.setAttribute("data-inline-edit", "item-description");
            d.setAttribute("data-section-id", section.id);
            d.setAttribute("data-item-index", String(itemIndex));
          }
          card.appendChild(d);
        }

        videoGrid.appendChild(decorateCard(card, section, itemIndex));
      });
      wrapper.appendChild(videoGrid);
      return wrapper;
    }

    var grid = document.createElement("div");
    grid.className = "card-grid";

    items.forEach(function (item, itemIndex) {
      var card = document.createElement("article");
      card.className = "card";

      var titleEl = document.createElement("h3");
      titleEl.textContent = getLocalizedItemText(item, lang, "title") || "Item";
      if (isAdminPreview) {
        titleEl.setAttribute("data-inline-edit", "item-title");
        titleEl.setAttribute("data-section-id", section.id);
        titleEl.setAttribute("data-item-index", String(itemIndex));
      }
      card.appendChild(titleEl);

      var cardImageUrl = getCardImage(item, section, itemIndex);
      if (cardImageUrl) {
        var cardImg = document.createElement("img");
        cardImg.className = "card-image";
        cardImg.loading = "lazy";
        cardImg.decoding = "async";
        if (isAdminPreview) {
          cardImg.setAttribute("data-edit-card-image", "true");
          cardImg.setAttribute("data-section-id", section.id);
          cardImg.setAttribute("data-item-index", String(itemIndex));
        }
        cardImg.src = cardImageUrl;
        cardImg.alt = getLocalizedItemText(item, currentLanguage, "title") ||
          localizeCopy("Card image", currentLanguage);
        cardImg.loading = "lazy";
        card.appendChild(cardImg);
      }

      if (getLocalizedItemText(item, lang, "description") || isAdminPreview) {
        var p = document.createElement("p");
        p.textContent = getLocalizedItemText(item, lang, "description") || "";
        if (isAdminPreview) {
          p.setAttribute("data-inline-edit", "item-description");
          p.setAttribute("data-section-id", section.id);
          p.setAttribute("data-item-index", String(itemIndex));
        }
        card.appendChild(p);
      }

      if (item.url) {
        var actionBtn = createActionButton(item, uiLabels, section.id, itemIndex);
        if (actionBtn) {
          appendCardActions(card, actionBtn);
        } else {
          var plainWrap = document.createElement("div");
          plainWrap.className = "card-actions";
          var link = document.createElement("a");
          link.href = item.url;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          link.className = "card-action btn-soft";
          link.textContent =
            (item.actionLabel && item.actionLabel !== "Open"
              ? getLocalizedItemText(item, lang, "actionLabel") || item.actionLabel
              : "") ||
            uiLabels.openLink ||
            "Open Link";
          plainWrap.appendChild(link);
          appendCardActions(card, plainWrap);
        }
      } else {
        var button = createActionButton(item, uiLabels, section.id, itemIndex);
        if (button) appendCardActions(card, button);
      }

      grid.appendChild(decorateCard(card, section, itemIndex));
    });

    if (isAdminPreview && !items.length) {
      var empty = document.createElement("p");
      empty.className = "section-description";
      empty.textContent = localizeCopy("No cards yet. Hover this section and click + Add Card.", currentLanguage);
      wrapper.appendChild(empty);
    }

    wrapper.appendChild(grid);
    return wrapper;
  }

  function applyLanguageDirection(lang) {
    document.documentElement.lang = lang === "ar" ? "ar" : "en";
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }

  function renderLanguageSwitch(data) {
    var switcher = document.querySelector("#language-switch");
    if (!switcher) return;
    switcher.innerHTML = "";

    var options = [
      { code: "en", label: currentLanguage === "ar" ? "الإنجليزية" : "English" },
      { code: "ar", label: "العربية" }
    ];
    switcher.setAttribute("aria-label", currentLanguage === "ar" ? "اللغة" : "Language");

    options.forEach(function (opt) {
      var option = document.createElement("option");
      option.value = opt.code;
      option.textContent = opt.label;
      option.selected = currentLanguage === opt.code;
      switcher.appendChild(option);
    });

    if (!switcher.dataset.bound) {
      switcher.addEventListener("change", function () {
        currentLanguage = switcher.value;
        renderPage(data);
      });
      switcher.dataset.bound = "1";
    }
  }

  function renderPage(data) {
    latestSiteData = data;
    var langData = getLanguageData(data, currentLanguage);
    var uiLabels = langData.ui || {};
    var localizedCompany = localizeCopy(langData.companyName || data.companyName, currentLanguage);
    var localizedTagline = langData.tagline || data.tagline;

    applyLanguageDirection(currentLanguage);
    applyStaticTranslations();
    renderLanguageSwitch(data);
    if (window.HaiAdminLive && typeof window.HaiAdminLive.onLanguageChanged === "function") {
      window.HaiAdminLive.onLanguageChanged(currentLanguage);
    }
    document.title = localizedCompany;

    var companyNameEls = document.querySelectorAll("[data-company-name]");
    companyNameEls.forEach(function (el) {
      el.textContent = localizedCompany;
      if (isAdminPreview) {
        el.setAttribute("data-inline-edit", "company-name");
      }
    });

    var tagline = document.querySelector("[data-tagline]");
    if (tagline) {
      tagline.textContent = localizedTagline;
      if (isAdminPreview) {
        tagline.setAttribute("data-inline-edit", "tagline");
      }
    }

    var badgesRoot = document.querySelector("[data-badges]");
    if (badgesRoot) {
      badgesRoot.innerHTML = "";
      var badges = Array.isArray(data.badges) && data.badges.length
        ? data.badges
        : (Array.isArray(langData.badges) ? langData.badges.map(function (text, i) {
            return { id: "legacy-" + i, text: text };
          }) : []);
      badges.forEach(function (badge, badgeIndex) {
        var wrap = document.createElement("span");
        wrap.className = "badge-chip editable-block";
        var textEl = document.createElement("span");
        textEl.textContent = getLocalizedItemText(badge, currentLanguage, "text") ||
          localizeCopy(badge.text || badge, currentLanguage);
        if (isAdminPreview) {
          textEl.setAttribute("data-inline-edit", "badge-text");
          textEl.setAttribute("data-item-index", String(badgeIndex));
        }
        wrap.appendChild(textEl);
        if (isAdminPreview) {
          wrap.appendChild(
            createHoverToolbar(
              [
                {
                  label: "Del",
                  className: "hover-btn-delete",
                  onClick: function () {
                    sendAdminAction({ action: "delete-badge", itemIndex: badgeIndex });
                  }
                }
              ],
              "hover-toolbar-compact"
            )
          );
          enableDragReorder(wrap, "badges", badgeIndex);
        }
        badgesRoot.appendChild(wrap);
      });
      if (isAdminPreview) {
        var addBadgeBtn = document.createElement("button");
        addBadgeBtn.type = "button";
        addBadgeBtn.className = "hover-btn hover-btn-add add-inline-btn";
        addBadgeBtn.textContent = localizeCopy("+ Badge", currentLanguage);
        addBadgeBtn.addEventListener("click", function () {
          sendAdminAction({ action: "add-badge" });
        });
        badgesRoot.appendChild(addBadgeBtn);
      }
    }

    var ctasRoot = document.querySelector("[data-hero-ctas]");
    if (ctasRoot) {
      ctasRoot.innerHTML = "";
      (data.heroCtas || []).forEach(function (cta, ctaIndex) {
        var item = document.createElement("div");
        item.className = "cta-item editable-block";

        var link = document.createElement("a");
        link.className = (cta.style === "soft" ? "btn-soft" : "btn-primary") + " hero-cta";
        link.href = cta.href || "#";
        var label = document.createElement("span");
        label.textContent = getLocalizedItemText(cta, currentLanguage, "label") || localizeCopy("Button", currentLanguage);
        if (isAdminPreview) {
          label.setAttribute("data-inline-edit", "cta-label");
          label.setAttribute("data-item-index", String(ctaIndex));
        }
        link.appendChild(label);
        item.appendChild(link);

        if (isAdminPreview) {
          var linkHint = document.createElement("div");
          linkHint.className = "admin-link-hint";
          linkHint.textContent = cta.href || "#";
          item.appendChild(linkHint);
          item.appendChild(
            createHoverToolbar(
              [
                {
                  label: "Edit",
                  className: "hover-btn-link",
                  onClick: function () {
                    sendAdminAction({ action: "edit-cta", itemIndex: ctaIndex });
                  }
                },
                {
                  label: "Del",
                  className: "hover-btn-delete",
                  onClick: function () {
                    sendAdminAction({ action: "delete-cta", itemIndex: ctaIndex });
                  }
                }
              ],
              "hover-toolbar-compact"
            )
          );
          enableDragReorder(item, "ctas", ctaIndex);
          link.addEventListener("click", function (event) {
            event.preventDefault();
          });
        }
        ctasRoot.appendChild(item);
      });
      if (isAdminPreview) {
        var addCtaBtn = document.createElement("button");
        addCtaBtn.type = "button";
        addCtaBtn.className = "hover-btn hover-btn-add add-inline-btn hero-add-btn";
        addCtaBtn.textContent = localizeCopy("+ Btn", currentLanguage);
        addCtaBtn.title = localizeCopy("Add button next to Contact Us", currentLanguage);
        addCtaBtn.addEventListener("click", function () {
          sendAdminAction({ action: "add-cta" });
        });
        ctasRoot.appendChild(addCtaBtn);
      }
    }

    var contactBlock = data.contactBlock || {};
    var contactSection = document.querySelector("[data-contact-block]");
    if (contactSection) {
      contactSection.style.display = contactBlock.enabled === false ? "none" : "";
      var contactTitle = document.querySelector("[data-contact-title]");
      var contactDesc = document.querySelector("[data-contact-desc]");
      var contactBtn = document.querySelector("[data-contact-button]");
      if (contactTitle) {
        contactTitle.textContent = getLocalizedBlockText(contactBlock, "title", "Send a Message", currentLanguage);
        if (isAdminPreview) contactTitle.setAttribute("data-inline-edit", "contact-title");
      }
      if (contactDesc) {
        contactDesc.textContent = getLocalizedBlockText(contactBlock, "description", "", currentLanguage);
        if (isAdminPreview) contactDesc.setAttribute("data-inline-edit", "contact-description");
      }
      if (contactBtn) {
        contactBtn.textContent = getLocalizedBlockText(contactBlock, "buttonText", "Send Message", currentLanguage);
        if (isAdminPreview) contactBtn.setAttribute("data-inline-edit", "contact-button");
      }
      if (isAdminPreview) {
        contactSection.appendChild(
          createHoverToolbar(
            [
              {
                label: contactBlock.enabled === false ? "Show" : "Hide",
                className: "hover-btn-link",
                onClick: function () {
                  sendAdminAction({ action: "toggle-contact" });
                }
              },
              {
                label: "Del",
                className: "hover-btn-delete",
                onClick: function () {
                  sendAdminAction({ action: "delete-contact" });
                }
              }
            ],
            "hover-toolbar-section"
          )
        );
      }
    }

    var newsBlock = data.newsletterBlock || {};
    var newsSection = document.querySelector("[data-newsletter-block]");
    if (newsSection) {
      newsSection.style.display = newsBlock.enabled === false ? "none" : "";
      var newsTitle = document.querySelector("[data-news-title]");
      var newsDesc = document.querySelector("[data-news-desc]");
      var newsBtn = document.querySelector("[data-news-button]");
      var newsInput = document.querySelector("#newsletterEmail");
      if (newsTitle) {
        newsTitle.textContent = getLocalizedBlockText(newsBlock, "title", "Stay Updated", currentLanguage);
        if (isAdminPreview) newsTitle.setAttribute("data-inline-edit", "news-title");
      }
      if (newsDesc) {
        newsDesc.textContent = getLocalizedBlockText(newsBlock, "description", "", currentLanguage);
        if (isAdminPreview) newsDesc.setAttribute("data-inline-edit", "news-description");
      }
      if (newsBtn) {
        newsBtn.textContent = getLocalizedBlockText(newsBlock, "buttonText", "Subscribe", currentLanguage);
        if (isAdminPreview) newsBtn.setAttribute("data-inline-edit", "news-button");
      }
      if (newsInput) {
        newsInput.placeholder = getLocalizedBlockText(newsBlock, "placeholder", "your@email.com", currentLanguage);
      }
      if (isAdminPreview) {
        newsSection.appendChild(
          createHoverToolbar(
            [
              {
                label: newsBlock.enabled === false ? "Show" : "Hide",
                className: "hover-btn-link",
                onClick: function () {
                  sendAdminAction({ action: "toggle-newsletter" });
                }
              },
              {
                label: "Del",
                className: "hover-btn-delete",
                onClick: function () {
                  sendAdminAction({ action: "delete-newsletter" });
                }
              }
            ],
            "hover-toolbar-section"
          )
        );
      }
    }

    var footerRoot = document.querySelector("[data-footer-links]");
    if (footerRoot) {
      footerRoot.innerHTML = "";
      (data.footerLinks || []).forEach(function (item, index) {
        var wrap = document.createElement("div");
        wrap.className = "footer-link-item editable-block";

        var a = document.createElement("a");
        a.href = item.href || "#";
        var label = document.createElement("span");
        label.textContent = getLocalizedItemText(item, currentLanguage, "label") || localizeCopy("Link", currentLanguage);
        if (isAdminPreview) {
          label.setAttribute("data-inline-edit", "footer-label");
          label.setAttribute("data-item-index", String(index));
        }
        a.appendChild(label);
        wrap.appendChild(a);

        if (isAdminPreview) {
          var footerHint = document.createElement("div");
          footerHint.className = "admin-link-hint";
          footerHint.textContent = item.href || "#";
          wrap.appendChild(footerHint);
          wrap.appendChild(
            createHoverToolbar(
              [
                {
                  label: "Edit",
                  className: "hover-btn-link",
                  onClick: function () {
                    sendAdminAction({ action: "edit-footer-link", itemIndex: index });
                  }
                },
                {
                  label: "Del",
                  className: "hover-btn-delete",
                  onClick: function () {
                    sendAdminAction({ action: "delete-footer-link", itemIndex: index });
                  }
                }
              ],
              "hover-toolbar-compact"
            )
          );
          enableDragReorder(wrap, "footer", index);
          a.addEventListener("click", function (event) {
            event.preventDefault();
          });
        }
        footerRoot.appendChild(wrap);
      });
      if (isAdminPreview) {
        var addFooterBtn = document.createElement("button");
        addFooterBtn.type = "button";
        addFooterBtn.className = "hover-btn hover-btn-add add-inline-btn";
        addFooterBtn.textContent = localizeCopy("+ Link", currentLanguage);
        addFooterBtn.addEventListener("click", function () {
          sendAdminAction({ action: "add-footer-link" });
        });
        footerRoot.appendChild(addFooterBtn);
      }
    }

    var socialRoot = document.querySelector("[data-social-links]");
    if (socialRoot) {
      socialRoot.innerHTML = "";
      (data.socialLinks || []).forEach(function (social, index) {
        if (!isAdminPreview && social.enabled === false) return;
        var wrap = document.createElement("div");
        wrap.className = "social-item editable-block";

        var a = document.createElement("a");
        a.className =
          "social-icon social-" +
          (social.platform || "link") +
          (social.enabled === false ? " social-disabled" : "");
        a.href = social.url || "#";
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.title = social.label || social.platform;
        var platformLabel =
          social.platform === "youtube"
            ? "YouTube"
            : social.platform === "instagram"
              ? "Instagram"
              : social.platform === "facebook"
                ? "Facebook"
                : social.label || "Social";
        a.textContent =
          getLocalizedItemText(social, currentLanguage, "label") ||
          localizeCopy(platformLabel, currentLanguage);
        if (isAdminPreview) {
          a.textContent = getLocalizedItemText(social, currentLanguage, "label") ||
            localizeCopy(social.label || a.textContent, currentLanguage);
          a.setAttribute("data-inline-edit", "social-label");
          a.setAttribute("data-item-index", String(index));
        }
        wrap.appendChild(a);

        if (isAdminPreview) {
          wrap.appendChild(
            createHoverToolbar(
              [
                {
                  label: "Edit",
                  className: "hover-btn-link",
                  onClick: function () {
                    sendAdminAction({ action: "edit-social", itemIndex: index });
                  }
                },
                {
                  label: "Del",
                  className: "hover-btn-delete",
                  onClick: function () {
                    sendAdminAction({ action: "delete-social", itemIndex: index });
                  }
                }
              ],
              "hover-toolbar-compact"
            )
          );
          enableDragReorder(wrap, "social", index);
          a.addEventListener("click", function (event) {
            event.preventDefault();
          });
        }
        socialRoot.appendChild(wrap);
      });
      if (isAdminPreview) {
        var addSocialBtn = document.createElement("button");
        addSocialBtn.type = "button";
        addSocialBtn.className = "hover-btn hover-btn-add add-inline-btn";
        addSocialBtn.textContent = localizeCopy("+ Social", currentLanguage);
        addSocialBtn.addEventListener("click", function () {
          sendAdminAction({ action: "add-social" });
        });
        socialRoot.appendChild(addSocialBtn);
      }
    }

    applyFooterColumnOrder(data);

    var adminLink = document.querySelector("[data-admin-link]");
    if (adminLink) {
      adminLink.textContent = localizeCopy(uiLabels.adminPanel || "Admin Panel", currentLanguage);
      if (isAdminPreview) adminLink.setAttribute("data-inline-edit", "admin-link-text");
    }

    var rights = document.querySelector("[data-rights]");
    if (rights) {
      rights.textContent = localizeCopy(
        uiLabels.allRightsReserved || "All rights reserved.",
        currentLanguage
      );
      if (isAdminPreview) rights.setAttribute("data-inline-edit", "rights-text");
    }

    var sidebarTitle = document.querySelector("[data-sidebar-title]");
    if (sidebarTitle) {
      sidebarTitle.textContent = localizeCopy(uiLabels.sectionsMenu || "Sections", currentLanguage);
      if (isAdminPreview) sidebarTitle.setAttribute("data-inline-edit", "sidebar-title");
    }

    var logo = document.querySelector("[data-logo]");
    if (logo) {
      if (data.logoUrl) {
        logo.src = data.logoUrl;
      } else {
        var mark = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#86a9ff"/><stop offset="1" stop-color="#5b73d9"/></linearGradient></defs><rect width="64" height="64" rx="16" fill="#101a2e"/><path d="M18 16h10v32H18zm18 0h10v32H36zM28 29h8v7h-8z" fill="url(#g)"/><circle cx="50" cy="14" r="5" fill="#7cdbcf"/></svg>';
        logo.src = "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(mark);
      }
      logo.alt = currentLanguage === "ar"
        ? localizedCompany + " - الشعار"
        : localizedCompany + " logo";
    }

    var hero = document.querySelector("[data-hero-image]");
    if (hero) {
      hero.src = data.heroImageUrl || HERO_IMAGE_FALLBACK;
      hero.alt = currentLanguage === "ar"
        ? localizedCompany + " - الصورة الرئيسية"
        : localizedCompany + " visual";
    }

    setThemeColor(data.primaryColor);

    var heroAdsSection = document.querySelector("[data-hero-ads]");
    if (heroAdsSection) {
      if (heroAdsSection._heroAdsTimer) {
        window.clearInterval(heroAdsSection._heroAdsTimer);
        heroAdsSection._heroAdsTimer = null;
      }
      heroAdsSection
        .querySelectorAll(".hero-ad-nav, .hero-ad-dots, .hero-ads-admin-note")
        .forEach(function (el) { el.remove(); });
      var heroAdsData = data.heroAds || { enabled: false, slides: [] };
      var allSlides = Array.isArray(heroAdsData.slides) ? heroAdsData.slides : [];
      var visibleSlides = allSlides.filter(function (slide) {
        return slide.enabled !== false;
      });
      var showHeroAds =
        visibleSlides.length > 0 || (isAdminPreview && allSlides.length > 0);
      if (!showHeroAds) {
        heroAdsSection.style.display = "none";
      } else {
        heroAdsSection.style.display = "block";
        var slider = document.querySelector("[data-hero-ads-slider]");
        if (slider) {
          slider.innerHTML = "";
          slider.style.transform = "";
          // Keep the clipping window fixed and move an inner track instead,
          // otherwise translating the overflow:hidden container clips away slides 2+.
          var track = document.createElement("div");
          track.className = "hero-ads-track";
          slider.appendChild(track);
          function escText(value) {
            return String(value == null ? "" : value)
              .replace(/&/g, "&amp;")
              .replace(/</g, "&lt;")
              .replace(/>/g, "&gt;");
          }
          function escAttr(value) {
            return escText(value).replace(/"/g, "&quot;");
          }
          var slideEls = [];
          allSlides.forEach(function (slide, idx) {
            if (slide.enabled === false) return;
            var item = document.createElement("div");
            item.className = "hero-ad-slide";
            item.style.fontFamily = slide.fontFamily || "system-ui";
            item.style.color = slide.textColor || "#ffffff";
            item.style.backgroundColor = slide.bgColor || "rgba(0, 0, 0, 0.5)";
            item.style.fontSize = slide.fontSize || "1.15rem";
            var slidePhotos = [];
            if (Array.isArray(slide.images)) {
              slidePhotos = slide.images.filter(function (value) { return !!value; });
            }
            if (!slidePhotos.length && slide.imageUrl) slidePhotos = [slide.imageUrl];
            var inner = "";
            if (!slide.videoUrl && slidePhotos.length > 1) {
              inner += '<div class="hero-ad-gallery">';
              inner +=
                '<img src="' + escAttr(slidePhotos[0]) + '" class="hero-ad-main-img hero-ad-image" alt="' +
                escAttr(slide.title || "") + '" loading="lazy" decoding="async" onerror="this.style.display=\'none\'; this.parentNode.style.background=\'#1e293b\'"' +
                (isAdminPreview ? ' data-edit-hero-ad-image="' + idx + '"' : "") + ">";
              inner += '<div class="hero-ad-thumbs">';
              slidePhotos.forEach(function (photo, photoIndex) {
                inner +=
                  '<img class="hero-ad-photo-thumb' + (photoIndex === 0 ? " active" : "") +
                  '" src="' + escAttr(photo) + '" data-full="' + escAttr(photo) +
                  '" alt="" loading="lazy" decoding="async" onerror="this.style.opacity=\'0\'; this.parentNode.style.background=\'#1e293b\'">';
              });
              inner += "</div></div>";
            } else if (slide.imageUrl) {
              inner +=
                '<img src="' + escAttr(slide.imageUrl) + '" class="hero-ad-image" alt="' +
                escAttr(slide.title || "") + '" loading="lazy" decoding="async"' +
                (isAdminPreview ? ' data-edit-hero-ad-image="' + idx + '"' : "") + ">";
            }
            if (slide.videoUrl) {
              inner += '<div class="hero-ad-video-wrap">';
              if (slide.videoType === "youtube") {
                var ytId = slide.videoUrl.match(/(?:youtube\.com\/(?:[^\/\n\s]+\/\S+\/|(?:v|e(?:mbed)?)\/|\S*?[?&]v=)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
                if (ytId) {
                  inner += '<iframe class="hero-ad-video" src="https://www.youtube.com/embed/' + ytId[1] + '?rel=0" allowfullscreen></iframe>';
                } else {
                  inner += '<iframe class="hero-ad-video" src="' + escAttr(slide.videoUrl) + '" allowfullscreen></iframe>';
                }
              } else if (slide.videoType === "vimeo") {
                inner += '<iframe class="hero-ad-video" src="https://player.vimeo.com/video/' + escAttr(slide.videoUrl.replace(/^.*(?:vimeo\.com\/|\/v\/)/, "")) + '" allowfullscreen></iframe>';
              } else {
                inner += '<video class="hero-ad-video" controls poster="' + escAttr(slide.imageUrl || "") + '"><source src="' + escAttr(slide.videoUrl) + '" type="video/mp4">Your browser does not support the video tag.</video>';
              }
              inner += "</div>";
            }
            if (slide.title || slide.description || slide.buttonText) {
              inner += '<div class="hero-ad-content">';
              if (slide.title) {
                inner += '<h2 class="hero-ad-title"' + (isAdminPreview ? ' data-inline-edit="ha-title" data-item-index="' + idx + '"' : "") + ">" + escText(slide.title) + "</h2>";
              }
              if (slide.description) {
                inner += '<p class="hero-ad-desc"' + (isAdminPreview ? ' data-inline-edit="ha-desc" data-item-index="' + idx + '"' : "") + ">" + escText(slide.description) + "</p>";
              }
              if (slide.buttonText && slide.buttonUrl) {
                inner += '<a href="' + escAttr(slide.buttonUrl) + '" class="hero-ad-btn btn-primary"' + (isAdminPreview ? ' data-inline-edit="ha-btn-text" data-item-index="' + idx + '"' : "") + ">" + escText(slide.buttonText) + "</a>";
              }
              inner += "</div>";
            }
            item.innerHTML = inner;
            track.appendChild(item);
            if (slidePhotos.length > 1 && !slide.videoUrl) {
              var mainImgEl = item.querySelector(".hero-ad-main-img");
              item.querySelectorAll(".hero-ad-photo-thumb").forEach(function (thumb) {
                thumb.addEventListener("click", function () {
                  if (mainImgEl) {
                    mainImgEl.src = thumb.getAttribute("data-full") || thumb.src;
                  }
                  item.querySelectorAll(".hero-ad-photo-thumb").forEach(function (other) {
                    other.classList.toggle("active", other === thumb);
                  });
                });
              });
            }
            slideEls.push(item);
          });

          if (isAdminPreview && !heroAdsData.enabled) {
            var note = document.createElement("div");
            note.className = "hero-ads-admin-note";
            note.textContent = "Advertisement popup is OFF. The ad section stays visible on the page. Turn it on in Settings (gear icon).";
            heroAdsSection.appendChild(note);
          }

          if (!isAdminPreview && slideEls.length > 1) {
            var current = 0;
            var prevBtn = document.createElement("button");
            prevBtn.type = "button";
            prevBtn.className = "hero-ad-nav hero-ad-prev";
            prevBtn.setAttribute("aria-label", "Previous slide");
            prevBtn.textContent = "‹";
            var nextBtn = document.createElement("button");
            nextBtn.type = "button";
            nextBtn.className = "hero-ad-nav hero-ad-next";
            nextBtn.setAttribute("aria-label", "Next slide");
            nextBtn.textContent = "›";
            var dots = document.createElement("div");
            dots.className = "hero-ad-dots";
            slideEls.forEach(function (_slideEl, dotIndex) {
              var dot = document.createElement("button");
              dot.type = "button";
              dot.className = "hero-ad-dot" + (dotIndex === 0 ? " active" : "");
              dot.setAttribute("aria-label", "Go to slide " + (dotIndex + 1));
              dot.addEventListener("click", function () {
                goTo(dotIndex);
                restartAuto();
              });
              dots.appendChild(dot);
            });
            heroAdsSection.appendChild(prevBtn);
            heroAdsSection.appendChild(nextBtn);
            heroAdsSection.appendChild(dots);

            function goTo(index) {
              current = (index + slideEls.length) % slideEls.length;
              track.style.transform = "translateX(-" + current * 100 + "%)";
              var dotEls = dots.querySelectorAll(".hero-ad-dot");
              dotEls.forEach(function (dotEl, dotIndex) {
                dotEl.classList.toggle("active", dotIndex === current);
              });
            }
            function restartAuto() {
              if (heroAdsSection._heroAdsTimer) {
                window.clearInterval(heroAdsSection._heroAdsTimer);
              }
              heroAdsSection._heroAdsTimer = window.setInterval(function () {
                goTo(current + 1);
              }, 5000);
            }
            prevBtn.addEventListener("click", function () {
              goTo(current - 1);
              restartAuto();
            });
            nextBtn.addEventListener("click", function () {
              goTo(current + 1);
              restartAuto();
            });
            goTo(0);
            restartAuto();
          }
        }
        if (!isAdminPreview && visibleSlides.length > 0 && heroAdsData.enabled) {
          var adModal = document.getElementById("hero-ad-modal");
          var adBody = adModal ? adModal.querySelector(".hero-ad-modal-body") : null;
          if (adModal && adBody) {
            if (!adBody.contains(heroAdsSection)) adBody.appendChild(heroAdsSection);
            heroAdsSection.style.display = "block";
            var adSig = "";
            try {
              adSig = JSON.stringify(
                visibleSlides.map(function (slide) {
                  return [slide.id, slide.title, slide.imageUrl, slide.images, slide.videoUrl, slide.buttonText, slide.enabled];
                })
              );
            } catch (error) {}
            adModal._sig = adSig;
            // Keyboard navigation between photos within the current slide
            var currentPhotoIdx = 0;
            var slideImages = (visibleSlides[0] && visibleSlides[0].images) ? visibleSlides[0].images : [];
            document.addEventListener("keydown", function (event) {
              if (event.key === "ArrowRight") {
                event.preventDefault();
                currentPhotoIdx = (currentPhotoIdx + 1) % slideImages.length;
                var mainImg = heroAdsSection.querySelector(".hero-ad-main-img");
                if (mainImg && slideImages[currentPhotoIdx]) mainImg.src = slideImages[currentPhotoIdx];
              }
              if (event.key === "ArrowLeft") {
                event.preventDefault();
                currentPhotoIdx = (currentPhotoIdx - 1 + slideImages.length) % slideImages.length;
                var mainImg = heroAdsSection.querySelector(".hero-ad-main-img");
                if (mainImg && slideImages[currentPhotoIdx]) mainImg.src = slideImages[currentPhotoIdx];
              }
            });
            function restoreHeroAdsInline() {
              var bannerEl = document.querySelector(".image-kit-banner");
              if (bannerEl && bannerEl.parentNode) {
                bannerEl.parentNode.insertBefore(heroAdsSection, bannerEl);
              }
              heroAdsSection.style.display = "block";
            }
            var adSeen = false;
            try {
              adSeen = window.sessionStorage.getItem("hai_ad_sig") === adSig;
            } catch (error) {}
            if (!adModal._wired) {
              adModal._wired = true;
              var closeAd = function () {
                adModal.hidden = true;
                document.body.classList.remove("hero-ad-open");
                try {
                  window.sessionStorage.setItem("hai_ad_sig", adModal._sig || "");
                  window.sessionStorage.removeItem("hai_ad_seen");
                } catch (error) {}
                restoreHeroAdsInline();
              };
              adModal.querySelectorAll("[data-ad-close]").forEach(function (el) {
                el.addEventListener("click", closeAd);
              });
              document.addEventListener("keydown", function (event) {
                if (event.key === "Escape" && !adModal.hidden) closeAd();
              });
            }
            if (adSeen) {
              adModal.hidden = true;
              document.body.classList.remove("hero-ad-open");
              restoreHeroAdsInline();
            } else {
              window.setTimeout(function () {
                try {
                  if (window.sessionStorage.getItem("hai_ad_sig") === adModal._sig) return;
                } catch (error) {}
                adModal.hidden = false;
                document.body.classList.add("hero-ad-open");
              }, 600);
            }
          }
        } else {
          var banner = document.querySelector(".image-kit-banner");
          if (banner && banner.parentNode && !banner.parentNode.contains(heroAdsSection)) {
            banner.parentNode.insertBefore(heroAdsSection, banner);
          }
          heroAdsSection.style.display = "block";
          if (!isAdminPreview) {
            var offModal = document.getElementById("hero-ad-modal");
            if (offModal) offModal.hidden = true;
            document.body.classList.remove("hero-ad-open");
          }
        }
      }
    }

    var customButtons = Array.isArray(data.customButtons) ? data.customButtons : [];
    document.querySelectorAll("[data-custom-buttons-zone]").forEach(function (zoneEl) {
      var zone = zoneEl.getAttribute("data-custom-buttons-zone");
      zoneEl.innerHTML = "";
      var zoneButtons = customButtons
        .map(function (btn, idx) {
          return { btn: btn, idx: idx };
        })
        .filter(function (entry) {
          return entry.btn.zone === zone && (isAdminPreview || entry.btn.enabled !== false);
        })
        .sort(function (a, b) {
          return (a.btn.sortOrder || 0) - (b.btn.sortOrder || 0) || a.idx - b.idx;
        });
      zoneEl.style.display = zoneButtons.length || isAdminPreview ? "" : "none";
      zoneButtons.forEach(function (entry) {
        var btn = entry.btn;
        var btnIndex = entry.idx;
        var link = document.createElement("a");
        link.className =
          (btn.style === "soft" ? "btn-soft" : "btn-primary") + " custom-btn";
        link.href = btn.href || "#contact";
        if (btn.enabled === false) link.classList.add("custom-btn-off");
        var label = document.createElement("span");
        label.textContent = btn.label || "Button";
        if (isAdminPreview) {
          label.setAttribute("data-inline-edit", "custom-btn-label");
          label.setAttribute("data-item-index", String(btnIndex));
        }
        link.appendChild(label);
        if (isAdminPreview) {
          link.classList.add("editable-block");
          var handle = document.createElement("span");
          handle.className = "drag-handle custom-btn-handle";
          handle.textContent = "⋮⋮";
          handle.title = "Drag to move this button";
          handle.draggable = true;
          handle.addEventListener("dragstart", function (event) {
            event.stopPropagation();
            try {
              event.dataTransfer.effectAllowed = "move";
              event.dataTransfer.setData(
                "text/plain",
                JSON.stringify({ itemIndex: btnIndex })
              );
            } catch (error) {}
            link.classList.add("is-dragging");
          });
          handle.addEventListener("dragend", function () {
            link.classList.remove("is-dragging");
            document
              .querySelectorAll(".custom-buttons-zone.drop-target")
              .forEach(function (zoneNode) {
                zoneNode.classList.remove("drop-target");
              });
          });
          link.insertBefore(handle, link.firstChild);
          link.appendChild(
            createHoverToolbar([
              {
                label: "Edit",
                onClick: function () {
                  sendAdminAction({ action: "edit-custom-btn", itemIndex: btnIndex });
                }
              },
              {
                label: "Delete",
                className: "hover-btn-delete",
                onClick: function () {
                  if (window.confirm("Delete this button?")) {
                    sendAdminAction({ action: "delete-custom-btn", itemIndex: btnIndex });
                  }
                }
              }
            ])
          );
          link.addEventListener("click", function (event) {
            if (event.target.closest(".hover-toolbar, .drag-handle")) return;
            if (event.target.closest("[contenteditable='true']")) return;
            event.preventDefault();
          });
        }
        zoneEl.appendChild(link);
      });

      if (isAdminPreview && !zoneEl._dropWired) {
        zoneEl._dropWired = true;
        zoneEl.addEventListener("dragover", function (event) {
          event.preventDefault();
          zoneEl.classList.add("drop-target");
        });
        zoneEl.addEventListener("dragleave", function () {
          zoneEl.classList.remove("drop-target");
        });
        zoneEl.addEventListener("drop", function (event) {
          event.preventDefault();
          zoneEl.classList.remove("drop-target");
          var raw = "";
          try {
            raw = event.dataTransfer.getData("text/plain");
          } catch (error) {}
          var parsed = null;
          try {
            parsed = JSON.parse(raw);
          } catch (error) {}
          if (!parsed || typeof parsed.itemIndex !== "number") return;
          var buttonsInZone = zoneEl.querySelectorAll(".custom-btn");
          var toIndex = buttonsInZone.length;
          for (var i = 0; i < buttonsInZone.length; i += 1) {
            var rect = buttonsInZone[i].getBoundingClientRect();
            var before =
              rect.width >= rect.height
                ? event.clientX < rect.left + rect.width / 2
                : event.clientY < rect.top + rect.height / 2;
            if (before) {
              toIndex = i;
              break;
            }
          }
          sendAdminAction({
            action: "move-custom-btn",
            itemIndex: parsed.itemIndex,
            zone: zoneEl.getAttribute("data-custom-buttons-zone"),
            toIndex: toIndex
          });
        });
      }
    });

    var nav = document.querySelector("[data-nav]");
    var sectionsRoot = document.querySelector("[data-sections]");
    if (!nav || !sectionsRoot) return;

    nav.innerHTML = "";
    sectionsRoot.innerHTML = "";

    var visibleSections = data.sections.filter(function (section) {
      return section.enabled !== false;
    });
    if (!visibleSections.length) {
      return;
    }
    var hasCurrent = visibleSections.some(function (section) {
      return section.id === currentSectionId;
    });
    if (!hasCurrent) {
      currentSectionId = visibleSections[0].id;
    }

    visibleSections.forEach(function (section) {
        var link = document.createElement("a");
        link.href = "#" + section.id;
        link.setAttribute("data-section-hash", "1");
        var titleText = localizeSection(section, currentLanguage).title;
        if (isAdminPreview) {
          var titleSpan = document.createElement("span");
          titleSpan.textContent = titleText;
          titleSpan.setAttribute("data-inline-edit", "section-title");
          titleSpan.setAttribute("data-section-id", section.id);
          link.appendChild(titleSpan);
        } else {
          link.textContent = titleText;
        }
        if (section.id === currentSectionId) {
          link.classList.add("active");
        }
        if (isAdminPreview) {
          link.classList.add("editable-block");
          link.appendChild(
            createHoverToolbar([
              {
                label: "Delete",
                className: "hover-btn-delete",
                onClick: function () {
                  sendAdminAction({ action: "delete-section", sectionId: section.id });
                }
              }
            ])
          );
          var realIndex = data.sections.findIndex(function (item) {
            return item.id === section.id;
          });
          enableDragReorder(link, "sections", realIndex);
        }
        link.addEventListener("click", function (event) {
          if (event.target.closest(".hover-toolbar, .drag-handle")) return;
          if (event.target.closest("[contenteditable='true']")) {
            event.preventDefault();
            return;
          }
          if (!isAdminPreview) return;
          event.preventDefault();
          navigateToHash("#" + section.id);
        });
        nav.appendChild(link);
      });

    var selectedSection = visibleSections.find(function (section) {
      return section.id === currentSectionId;
    });
    sectionsRoot.appendChild(renderSection(selectedSection, currentLanguage, uiLabels));
    wireSectionScrollSpy();

    applyFreeTextOverrides(data);
    applyImageOverrides(data);

    if (window.HaiAdminLive && typeof window.HaiAdminLive.onRendered === "function") {
      window.HaiAdminLive.onRendered();
    }

    if (pendingCardFocus && pendingCardFocus.sectionId === currentSectionId) {
      var focusInfo = pendingCardFocus;
      pendingCardFocus = null;
      window.setTimeout(function () {
        focusCardInView(focusInfo.sectionId, focusInfo.cardIndex);
      }, 60);
    }
  }

  async function start() {
    var siteData = dataApi.clone(dataApi.DEFAULT_SITE_DATA);
    var contentFromJson = false;
    window.HaiSiteContentLoadFailed = false;

    async function fetchContentJson() {
      var repo = "HADINAJIISTHEBEDT/HAI-WEB";
      var ghToken = "";
      try {
        ghToken = window.localStorage.getItem("hai_github_token") || "";
      } catch (error) {}
      var apiHeaders = { Accept: "application/vnd.github.raw" };
      if (ghToken) apiHeaders.Authorization = "Bearer " + ghToken;
      var apiSource = {
        url: "https://api.github.com/repos/" + repo + "/contents/content/site-content.json?ref=main",
        headers: apiHeaders
      };
      var pagesSource = { url: "./content/site-content.json", headers: {} };
      var rawSource = {
        url: "https://raw.githubusercontent.com/" + repo + "/main/content/site-content.json",
        headers: {}
      };
      // Signed-in browsers may use the API first (fresh, no deploy lag).
      // Anonymous visitors use the deployed file first (no API rate limit).
      var sources = ghToken ? [apiSource, pagesSource, rawSource] : [pagesSource, apiSource, rawSource];
      for (var i = 0; i < sources.length; i += 1) {
        try {
          var url = sources[i].url;
          var response = await fetch(
            url + (url.indexOf("?") >= 0 ? "&" : "?") + "v=" + Date.now(),
            { cache: "no-store", headers: sources[i].headers }
          );
          if (!response.ok) continue;
          return dataApi.normalize(await response.json());
        } catch (error) {
          // Try the next source.
        }
      }
      return null;
    }

    async function fetchLiveStatus(useApi) {
      var repo = "HADINAJIISTHEBEDT/HAI-WEB";
      var sources = [];
      if (useApi) {
        sources.push({
          url: "https://api.github.com/repos/" + repo + "/contents/content/site-status.json?ref=main",
          headers: { Accept: "application/vnd.github.raw" }
        });
      }
      sources.push({ url: "https://raw.githubusercontent.com/" + repo + "/main/content/site-status.json", headers: {} });
      sources.push({ url: "./content/site-status.json", headers: {} });
      for (var i = 0; i < sources.length; i += 1) {
        try {
          var url = sources[i].url;
          var response = await fetch(
            url + (url.indexOf("?") >= 0 ? "&" : "?") + "v=" + Date.now(),
            { cache: "no-store", headers: sources[i].headers }
          );
          if (!response.ok) continue;
          var status = await response.json();
          return { paused: status.paused === true, message: status.message || "" };
        } catch (error) {
          // Try the next source.
        }
      }
      return { paused: false, message: "" };
    }

    function applyLivePause(status) {
      var overlay = document.querySelector("#site-paused-overlay");
      if (!status || !status.paused) {
        if (overlay) overlay.remove();
        return;
      }
      if (overlay) return;
      var canCommand = false;
      try {
        canCommand = Boolean(localStorage.getItem("hai_github_token"));
      } catch (error) {}
      overlay = document.createElement("div");
      overlay.id = "site-paused-overlay";
      overlay.className = "site-paused-overlay";
      overlay.innerHTML =
        '<div class="site-paused-card">' +
        '<img src="./assets/logo-mark.png" alt="HAI logo" />' +
        "<h1>HAI SOFTWARE INTELLIGENCE</h1>" +
        '<p id="paused-message"></p>' +
        (canCommand
          ? '<div class="paused-cmd">' +
            '<input id="paused-msg-input" placeholder="Write a message..." maxlength="300" />' +
            '<button id="paused-msg-go" class="btn-primary" type="button">Go</button>' +
            "</div>" +
            '<p id="paused-msg-out"></p>'
          : "<p>Please check back later.</p>") +
        "</div>";
      document.body.appendChild(overlay);
      var messageEl = overlay.querySelector("#paused-message");
      if (messageEl) {
        messageEl.textContent = status.message || "The website is paused by the admin.";
      }
      if (!canCommand) return;
      var input = overlay.querySelector("#paused-msg-input");
      var output = overlay.querySelector("#paused-msg-out");
      overlay.querySelector("#paused-msg-go").addEventListener("click", async function () {
        var message = (input.value || "").trim();
        if (!message) {
          output.textContent = "Write a message first.";
          return;
        }
        output.textContent = "Saving...";
        try {
          if (!window.HaiApi || typeof window.HaiApi.setLivePaused !== "function") {
            throw new Error("Command unavailable.");
          }
          await window.HaiApi.setLivePaused(true, message);
          if (messageEl) messageEl.textContent = message;
          input.value = "";
          output.textContent = "Message updated.";
        } catch (error) {
          output.textContent = "Failed: " + error.message;
        }
      });
    }

    async function loadCommittedJson() {
      var next = await fetchContentJson();
      if (!next) return false;
      siteData = next;
      contentFromJson = true;
      return true;
    }

    try {
      if (window.HaiApi && window.HaiApi.isConfigured()) {
        siteData = await window.HaiApi.loadContent(
          dataApi.DEFAULT_SITE_DATA,
          dataApi.normalize
        );
        contentFromJson = !!(
          window.HaiApi.isGithubMode && window.HaiApi.isGithubMode()
        );
      } else {
        await loadCommittedJson();
      }
    } catch (error) {
      // API unreachable: fall back to the content committed in the repository.
      if (await loadCommittedJson()) {
        window.HaiSiteContentLoadFailed = false;
      } else {
        window.HaiSiteContentLoadFailed = true;
        console.error("Failed to load site content:", error.message);
      }
    }

    if (window.HaiAdminLive && window.HaiAdminLive.isActive) {
      siteData = window.HaiAdminLive.getData
        ? window.HaiAdminLive.getData() || siteData
        : siteData;
    }

    currentLanguage = siteData.defaultLanguage || "en";

    function doRender(nextData) {
      if (nextData) siteData = nextData;
      renderPage(siteData);
    }

    if (window.HaiAdminLive && typeof window.HaiAdminLive.onReady === "function") {
      window.HaiAdminLive.onReady(siteData, doRender);
      siteData = window.HaiAdminLive.getData() || siteData;
    }

    wireSiteHashLinks();
    renderPage(siteData);

    var isAdminView =
      !!(window.HaiAdminLive && window.HaiAdminLive.isActive) ||
      new URLSearchParams(window.location.search).get("admin") === "1";
    if (!isAdminView) {
      applyLivePause(await fetchLiveStatus(true));
    }

    if (
      contentFromJson &&
      !(window.HaiAdminLive && window.HaiAdminLive.isActive)
    ) {
      window.setInterval(async function () {
        if (document.visibilityState === "hidden") return;
        var active = document.activeElement;
        if (active && (active.isContentEditable || /^(input|textarea|select)$/i.test(active.tagName))) {
          return;
        }
        var form = document.querySelector("#public-contact-form");
        if (form) {
          var fields = form.querySelectorAll("input, textarea");
          for (var i = 0; i < fields.length; i += 1) {
            if (fields[i].type !== "hidden" && String(fields[i].value || "").trim()) return;
          }
        }
        try {
          var next = await fetchContentJson();
          if (next && JSON.stringify(next) !== JSON.stringify(siteData)) {
            siteData = next;
            renderPage(siteData);
          }
        } catch (error) {
          // Offline or file not deployed yet; try again next time.
        }
        try {
          applyLivePause(await fetchLiveStatus(false));
        } catch (error) {
          // Status check failed; keep the current state.
        }
      }, 120000);
    }
  }

  window.HaiSiteApp = {
    openSection: navigateToHash,
    getCurrentLanguage: function () {
      return currentLanguage;
    },
    getCurrentSectionId: function () {
      return currentSectionId;
    }
  };

  start();
})();
