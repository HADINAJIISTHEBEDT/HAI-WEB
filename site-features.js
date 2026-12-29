(function () {
  "use strict";

  var ADMIN_EMAIL = "haisoftwareintellegence@gmail.com";

  function apiUrl(path) {
    return String(window.HAI_API_BASE || "").replace(/\/+$/, "") + path;
  }

  function showStatus(status, message, color, clearAfter) {
    if (!status) return;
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

  function mailOnlyMode() {
    return /(^|\.)github\.io$/.test(window.location.hostname) && !window.HAI_API_BASE;
  }

  function openGmail(to, subject, body) {
    var url =
      "https://mail.google.com/mail/?view=cm&fs=1" +
      "&to=" + encodeURIComponent(to || "") +
      "&su=" + encodeURIComponent(subject || "") +
      "&body=" + encodeURIComponent(body || "");
    window.open(url, "_blank", "noopener,noreferrer");
  }

  function supabaseFormRow(endpoint, data) {
    if (endpoint === "/api/contact") {
      return { table: "contact_messages", row: { name: data.name, email: data.email, message: data.message } };
    }
    if (endpoint === "/api/newsletter") {
      return { table: "newsletter_subscribers", row: { email: data.email } };
    }
    if (endpoint === "/api/link-click") {
      return {
        table: "link_click_events",
        row: {
          link_url: data.url,
          link_kind: data.kind || "other",
          gmail_address: data.gmailAddress || null,
          link_label: data.label || null
        }
      };
    }
    return null;
  }

  async function submitForm(endpoint, data) {
    var cfg = window.HaiApi && window.HaiApi.supabaseConfig && window.HaiApi.supabaseConfig();
    if (cfg && window.HaiApi.isSupabaseMode && window.HaiApi.isSupabaseMode()) {
      var target = supabaseFormRow(endpoint, data);
      if (target) {
        var supabaseResponse;
        try {
          supabaseResponse = await fetch(String(cfg.url).replace(/\/+$/, "") + "/rest/v1/" + target.table, {
            method: "POST",
            headers: {
              apikey: cfg.anonKey,
              Authorization: "Bearer " + cfg.anonKey,
              Accept: "application/json",
              "Content-Type": "application/json",
              Prefer: "resolution=ignore-duplicates"
            },
            body: JSON.stringify([target.row])
          });
        } catch (networkError) {
          throw new Error("Could not reach Supabase. Check your internet connection and try again.");
        }
        var supabaseResult = {};
        try {
          supabaseResult = await supabaseResponse.json();
        } catch (error) {
          supabaseResult = {};
        }
        if (!supabaseResponse.ok) {
          throw new Error(
            supabaseResult.error_description || supabaseResult.error || supabaseResult.message || "Form submission failed."
          );
        }
        return;
      }
    }
    if (/(^|\.)github\.io$/.test(window.location.hostname) && !window.HAI_API_BASE) {
      throw new Error("This form is not connected yet. Connect Supabase in admin.html or open the site with ?api=YOUR_API_URL.");
    }
    var response = await fetch(apiUrl(endpoint), {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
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
      return "Could not connect to the form service. Please try again.";
    }
    return error.message || fallback;
  }

  /* ---------------- shared confirmation modal ---------------- */

  function openConfirm(options) {
    return new Promise(function (resolve) {
      var modal = document.createElement("div");
      modal.className = "link-modal show";
      var rows = (options.rows || [])
        .map(function (row) {
          return (
            '<div class="link-modal-row"><span class="link-modal-label">' +
            row.label +
            '</span><span class="link-modal-value">' +
            row.value +
            "</span></div>"
          );
        })
        .join("");
      modal.innerHTML =
        '<div class="link-modal-card" role="dialog" aria-modal="true">' +
        '<div class="link-modal-head"><h3>' +
        (options.title || "Confirm") +
        '</h3><button type="button" class="link-modal-close" aria-label="Close">×</button></div>' +
        '<p class="link-modal-text">' +
        (options.text || "") +
        "</p>" +
        '<div class="link-modal-meta">' +
        rows +
        "</div>" +
        '<div class="link-modal-actions">' +
        '<button type="button" class="btn-soft" data-confirm-cancel>' +
        (options.cancel || "Cancel") +
        "</button>" +
        '<button type="button" class="btn-primary" data-confirm-ok>' +
        (options.ok || "OK") +
        "</button>" +
        "</div></div>";
      document.body.appendChild(modal);

      function done(value) {
        modal.remove();
        resolve(value);
      }
      modal.querySelector("[data-confirm-ok]").addEventListener("click", function () { done(true); });
      modal.querySelector("[data-confirm-cancel]").addEventListener("click", function () { done(false); });
      modal.querySelector(".link-modal-close").addEventListener("click", function () { done(false); });
      modal.addEventListener("click", function (event) {
        if (event.target === modal) done(false);
      });
    });
  }

  /* ---------------- contact + newsletter ---------------- */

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
        showStatus(status, "Please fill all fields.", "#ff8ea6");
        return;
      }

      var mailOnly = mailOnlyMode();
      var confirmed = await openConfirm({
        title: "Send message",
        text: "Your message will be delivered to HAI SOFTWARE INTELLIGENCE.",
        rows: [
          { label: "Recipient", value: ADMIN_EMAIL },
          { label: "Sent by", value: mailOnly ? "Gmail in your browser" : "HAI website (this browser)" },
          { label: "Delivery", value: mailOnly ? "Opens Gmail with your message" : "Saved to the HAI website inbox" }
        ],
        ok: "Send"
      });
      if (!confirmed) return;

      try {
        if (submitButton) submitButton.disabled = true;
        if (mailOnlyMode()) {
          openGmail(ADMIN_EMAIL, "Contact from " + name, message + "\n\nFrom: " + name + " <" + email + ">");
          form.reset();
          showStatus(status, "Opening Gmail to send your message...", "#7dffb2", 5000);
          return;
        }
        showStatus(status, "Sending message...");
        await submitForm("/api/contact", { name: name, email: email, message: message });
        form.reset();
        showStatus(status, "Message sent. Thank you!", "#7dffb2", 5000);
      } catch (error) {
        showStatus(status, getSubmissionError(error, "Could not send your message. Please try again."), "#ff8ea6");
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
        showStatus(status, "Please enter your email address.", "#ff8ea6");
        return;
      }

      try {
        if (submitButton) submitButton.disabled = true;
        if (mailOnlyMode()) {
          openGmail(ADMIN_EMAIL, "Newsletter subscription", "Please subscribe: " + email);
          form.reset();
          showStatus(status, "Opening Gmail to subscribe...", "#7dffb2", 5000);
          return;
        }
        showStatus(status, "Submitting subscription...");
        await submitForm("/api/newsletter", { email: email });
        form.reset();
        showStatus(status, "Subscribed successfully. Thank you!", "#7dffb2", 5000);
      } catch (error) {
        showStatus(status, getSubmissionError(error, "Could not submit your subscription. Please try again."), "#ff8ea6");
      } finally {
        if (submitButton) submitButton.disabled = false;
      }
    });
  }

  /* ---------------- back to top ---------------- */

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

  /* ---------------- mobile menu (right drawer) ---------------- */

  function initMobileMenu() {
    var btn = document.querySelector("#mobile-menu-btn");
    var sidebar = document.querySelector("#section-sidebar");
    if (!btn || !sidebar) return;

    var backdrop = document.querySelector(".menu-backdrop");
    if (!backdrop) {
      backdrop = document.createElement("div");
      backdrop.className = "menu-backdrop";
      document.body.appendChild(backdrop);
    }

    btn.setAttribute("aria-controls", sidebar.id);
    btn.setAttribute("aria-expanded", sidebar.classList.contains("open") ? "true" : "false");

    function setOpen(isOpen) {
      sidebar.classList.toggle("open", isOpen);
      backdrop.classList.toggle("show", isOpen);
      btn.setAttribute("aria-expanded", isOpen ? "true" : "false");
      document.body.classList.toggle("menu-open", isOpen);
    }
    function closeMenu(restoreFocus) {
      setOpen(false);
      if (restoreFocus) btn.focus();
    }

    btn.addEventListener("click", function () {
      setOpen(!sidebar.classList.contains("open"));
    });
    backdrop.addEventListener("click", function () { closeMenu(false); });
    sidebar.addEventListener("click", function (event) {
      if (event.target.closest("[data-nav] a")) closeMenu(false);
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && sidebar.classList.contains("open")) closeMenu(true);
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 960 && sidebar.classList.contains("open")) closeMenu(false);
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
      items.forEach(function (el) { el.classList.add("show"); });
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
    items.forEach(function (el) { observer.observe(el); });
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
