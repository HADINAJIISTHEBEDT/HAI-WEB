(function () {
  "use strict";

  function copy(english, arabic) {
    return document.documentElement.lang === "ar" ? arabic : english;
  }

  function showStatus(status, message, color, clearAfter) {
    if (status.dismissTimer) window.clearTimeout(status.dismissTimer);
    status.textContent = message;
    status.style.color = color || "";
    status.dismissTimer = null;
    if (clearAfter) {
      status.dismissTimer = window.setTimeout(function () {
        status.textContent = "";
        status.dismissTimer = null;
      }, clearAfter);
    }
  }

  function apiUrl(path) {
    return String(window.HAI_API_BASE || "").replace(/\/+$/, "") + path;
  }

  async function submitForm(endpoint, data) {
    if (/(^|\.)github\.io$/.test(window.location.hostname) && !window.HAI_API_BASE) {
      throw new Error(copy(
        "This form is not connected yet. Open the site with ?api=YOUR_TUNNEL_URL while your XAMPP server is running.",
        "هذا النموذج غير متصل بعد. افتح الموقع مع ?api=YOUR_TUNNEL_URL أثناء تشغيل خادم XAMPP."
      ));
    }
    var response = await fetch(apiUrl(endpoint), {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json"
      },
      body: JSON.stringify(data)
    });
    var result = {};
    try {
      result = await response.json();
    } catch (error) {
      result = {};
    }
    if (!response.ok) {
      throw new Error(result.error || "Form submission failed.");
    }
  }

  function getSubmissionError(error, fallback) {
    if (error.message === "Failed to fetch") {
      return copy(
        "Could not connect to the form service. Please try again.",
        "تعذّر الاتصال بخدمة إرسال النماذج. يُرجى المحاولة مرة أخرى."
      );
    }
    if (document.documentElement.lang === "ar") {
      console.error("Form submission failed:", error);
      return "تعذّر إرسال النموذج. يُرجى المحاولة لاحقاً.";
    }
    return error.message || fallback;
  }

  function initContactForm() {
    var form = document.querySelector("#public-contact-form");
    var status = document.querySelector("#contact-status");
    var submitButton = document.querySelector("#contact-submit");
    if (!form) return;

    form.addEventListener("submit", async function (event) {
      event.preventDefault();
      var name = (document.querySelector("#contactName").value || "").trim();
      var email = (document.querySelector("#contactEmail").value || "").trim();
      var message = (document.querySelector("#contactMessage").value || "").trim();
      if (!name || !email || !message) {
        showStatus(status, copy("Please fill all fields.", "يُرجى تعبئة جميع الحقول."), "#ff8ea6");
        return;
      }

      try {
        if (submitButton) submitButton.disabled = true;
        showStatus(status, copy("Sending message...", "جارٍ إرسال الرسالة..."));
        await submitForm("/api/contact", {
          name: name,
          email: email,
          message: message
        });

        form.reset();
        showStatus(status, copy("Message sent. Thank you!", "تم إرسال رسالتك، شكراً لك."), "#7dffb2", 5000);
      } catch (error) {
        showStatus(
          status,
          getSubmissionError(
            error,
            copy("Could not send your message. Please try again.", "تعذّر إرسال رسالتك. يُرجى المحاولة مرة أخرى.")
          ),
          "#ff8ea6"
        );
      } finally {
        if (submitButton) submitButton.disabled = false;
      }
    });
  }

  function initNewsletter() {
    var form = document.querySelector("#newsletter-form");
    var status = document.querySelector("#newsletter-status");
    if (!form) return;

    var submitButton = form.querySelector('button[type="submit"]');
    form.addEventListener("submit", async function (event) {
      event.preventDefault();
      var email = (document.querySelector("#newsletterEmail").value || "").trim();
      if (!email) {
        showStatus(status, copy("Please enter your email address.", "يُرجى إدخال عنوان بريدك الإلكتروني."), "#ff8ea6");
        return;
      }

      try {
        if (submitButton) submitButton.disabled = true;
        showStatus(status, copy("Submitting subscription...", "جارٍ تسجيل اشتراكك..."));
        await submitForm("/api/newsletter", { email: email });

        form.reset();
        showStatus(status, copy("Subscribed successfully. Thank you!", "تم تسجيل اشتراكك بنجاح، شكراً لك."), "#7dffb2", 5000);
      } catch (error) {
        showStatus(
          status,
          getSubmissionError(
            error,
            copy("Could not submit your subscription. Please try again.", "تعذّر تسجيل اشتراكك. يُرجى المحاولة مرة أخرى.")
          ),
          "#ff8ea6"
        );
      } finally {
        if (submitButton) submitButton.disabled = false;
      }
    });
  }

  function initBackToTop() {
    var btn = document.querySelector("#back-to-top");
    if (!btn) return;
    window.addEventListener("scroll", function () {
      btn.classList.toggle("show", window.scrollY > 400);
    });
    btn.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  function initMobileMenu() {
    var btn = document.querySelector("#mobile-menu-btn");
    var sidebar = document.querySelector("#section-sidebar");
    if (!btn || !sidebar) return;
    btn.setAttribute("aria-controls", sidebar.id);
    btn.setAttribute("aria-expanded", sidebar.classList.contains("open") ? "true" : "false");

    function closeMenu(restoreFocus) {
      sidebar.classList.remove("open");
      btn.setAttribute("aria-expanded", "false");
      if (restoreFocus) btn.focus();
    }

    btn.addEventListener("click", function () {
      var isOpen = sidebar.classList.toggle("open");
      btn.setAttribute("aria-expanded", isOpen ? "true" : "false");
    });

    sidebar.addEventListener("click", function (event) {
      if (event.target.closest("[data-nav] a")) closeMenu(false);
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && sidebar.classList.contains("open")) {
        closeMenu(true);
      }
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 960 && sidebar.classList.contains("open")) {
        closeMenu(false);
      }
    });
  }

  function initSectionSearch() {
    var input = document.querySelector("#section-search");
    var nav = document.querySelector("[data-nav]");
    if (!input || !nav) return;

    input.addEventListener("input", function () {
      var q = (input.value || "").toLowerCase().trim();
      nav.querySelectorAll("a").forEach(function (link) {
        var text = (link.textContent || "").toLowerCase();
        link.style.display = !q || text.indexOf(q) > -1 ? "" : "none";
      });
    });
  }

  function initReveal() {
    var items = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) {
      items.forEach(function (el) {
        el.classList.add("show");
      });
      return;
    }
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) entry.target.classList.add("show");
        });
      },
      { threshold: 0.12 }
    );
    items.forEach(function (el) {
      observer.observe(el);
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    initContactForm();
    initNewsletter();
    initBackToTop();
    initMobileMenu();
    initSectionSearch();
    initReveal();
  });
})();
