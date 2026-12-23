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

  async function submitForm(endpoint, data) {
    if (/(^|\.)github\.io$/.test(window.location.hostname) && !window.HAI_API_BASE) {
      throw new Error("This form is not connected yet. Open the site with ?api=YOUR_TUNNEL_URL while your XAMPP server is running.");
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

  /* ---------------- link confirmation ---------------- */

  function extractEmailInfo(url) {
    var value = String(url || "").trim();
    var match = /^mailto:([^?#]+)/i.exec(value);
    var source = match && match[1] ? decodeURIComponent(match[1]) : "";
    var query = value.indexOf("?") >= 0 ? value.slice(value.indexOf("?") + 1) : "";
    var params = new URLSearchParams(query);
    if (!source && /mail\.google\.com\/mail/i.test(value)) {
      source = params.get("to") || "";
    }
    var address = String(source || "").split(",")[0].trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) address = "";
    return {
      address: address,
      subject: params.get("su") || params.get("subject") || "",
      body: params.get("body") || ""
    };
  }

  function describeApp(url) {
    var value = String(url || "").trim();
    if (/^mailto:/i.test(value)) return "Your email app (Gmail, Outlook, Apple Mail…)";
    if (/mail\.google\.com\/mail/i.test(value)) return "Gmail in your browser";
    if (/^tel:/i.test(value)) return "Phone app";
    if (/^#/.test(value)) return "This page";
    if (/^(https?:)?\/\//i.test(value) || value.charAt(0) === "/") return "Your browser";
    return "Default app";
  }

  function gmailComposeUrl(info) {
    return (
      "https://mail.google.com/mail/?view=cm&fs=1" +
      (info.address ? "&to=" + encodeURIComponent(info.address) : "") +
      (info.subject ? "&su=" + encodeURIComponent(info.subject) : "") +
      (info.body ? "&body=" + encodeURIComponent(info.body) : "")
    );
  }

  function ensureLinkModal() {
    var modal = document.querySelector("#link-confirm-modal");
    if (modal) return modal;
    modal = document.createElement("div");
    modal.id = "link-confirm-modal";
    modal.className = "link-modal";
    modal.innerHTML =
      '<div class="link-modal-card" role="dialog" aria-modal="true" aria-labelledby="link-modal-title">' +
        '<div class="link-modal-head">' +
          '<h3 id="link-modal-title">Open link</h3>' +
          '<button type="button" class="link-modal-close" aria-label="Close">×</button>' +
        '</div>' +
        '<p class="link-modal-text" data-link-modal-text></p>' +
        '<div class="link-modal-meta">' +
          '<div class="link-modal-row" data-link-modal-gmail-row style="display:none"><span class="link-modal-label">Email address</span><span class="link-modal-value" data-link-modal-gmail></span></div>' +
          '<div class="link-modal-row"><span class="link-modal-label">Opens with</span><span class="link-modal-value" data-link-modal-app></span></div>' +
          '<div class="link-modal-row"><span class="link-modal-label">Link</span><a class="link-modal-value link-modal-url" data-link-modal-url href="#" target="_blank" rel="noopener noreferrer"></a></div>' +
        '</div>' +
        '<div class="link-modal-actions">' +
          '<button type="button" class="btn-soft" data-link-modal-cancel>Cancel</button>' +
          '<button type="button" class="btn-soft" data-link-modal-mail-app style="display:none">Open mail app</button>' +
          '<button type="button" class="btn-soft" data-link-modal-gmail-open style="display:none">Open Gmail</button>' +
          '<button type="button" class="btn-primary" data-link-modal-open>Open</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(modal);
    modal.addEventListener("click", function (event) {
      if (event.target === modal || event.target.closest(".link-modal-close") || event.target.closest("[data-link-modal-cancel]")) {
        modal.classList.remove("show");
      }
    });
    return modal;
  }

  function logLinkClick(url, label) {
    try {
      var payload = JSON.stringify({ url: url, label: label || "" });
      if (navigator.sendBeacon) {
        navigator.sendBeacon(apiUrl("/api/link-click"), new Blob([payload], { type: "application/json" }));
        return;
      }
      fetch(apiUrl("/api/link-click"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        keepalive: true
      }).catch(function () {});
    } catch (e) {}
  }

  function openLink(url) {
    var value = String(url || "");
    if (!value) return;
    if (/^(mailto|tel):/i.test(value)) {
      window.location.href = value;
      return;
    }
    window.open(value, "_blank", "noopener,noreferrer");
  }

  function initLinkConfirmation() {
    var modal = ensureLinkModal();
    var textEl = modal.querySelector("[data-link-modal-text]");
    var gmailRow = modal.querySelector("[data-link-modal-gmail-row]");
    var gmailEl = modal.querySelector("[data-link-modal-gmail]");
    var appEl = modal.querySelector("[data-link-modal-app]");
    var urlEl = modal.querySelector("[data-link-modal-url]");
    var openBtn = modal.querySelector("[data-link-modal-open]");
    var mailAppBtn = modal.querySelector("[data-link-modal-mail-app]");
    var gmailBtn = modal.querySelector("[data-link-modal-gmail-open]");
    var pending = null;

    function showConfirm(url, label) {
      var href = String(url || "").trim();
      if (!href) return;
      var info = extractEmailInfo(href);
      var isMailto = /^mailto:/i.test(href);
      var isGmail = /mail\.google\.com\/mail/i.test(href);
      var isEmail = isMailto || isGmail || Boolean(info.address);

      pending = {
        url: href,
        label: (label || "").trim().slice(0, 120),
        gmailUrl: info.address || info.subject || info.body ? gmailComposeUrl(info) : ""
      };

      textEl.textContent = isEmail
        ? "This link opens an email to contact the address below."
        : "You are about to open this link.";
      if (info.address) {
        gmailRow.style.display = "";
        gmailEl.textContent = info.address;
      } else {
        gmailRow.style.display = "none";
        gmailEl.textContent = "";
      }
      appEl.textContent = describeApp(href);
      urlEl.textContent = href;
      urlEl.setAttribute("href", href);

      mailAppBtn.style.display = isMailto ? "" : "none";
      gmailBtn.style.display = !isGmail && pending.gmailUrl ? "" : "none";
      openBtn.textContent = isGmail ? "Open Gmail" : "Open";
      modal.classList.add("show");
    }

    function finish(url, label) {
      logLinkClick(url, label);
      openLink(url);
      modal.classList.remove("show");
      pending = null;
    }

    openBtn.addEventListener("click", function () {
      if (!pending) return;
      finish(pending.url, pending.label);
    });
    mailAppBtn.addEventListener("click", function () {
      if (!pending) return;
      finish(pending.url, pending.label);
    });
    gmailBtn.addEventListener("click", function () {
      if (!pending) return;
      finish(pending.gmailUrl, pending.label);
    });

    window.HaiLinkUI = {
      confirmOpen: showConfirm,
      extractEmail: function (url) { return extractEmailInfo(url).address; }
    };

    document.addEventListener("click", function (event) {
      var a = event.target.closest("a[href]");
      if (!a) return;
      if (a.closest("[data-admin-link]")) return;
      var href = a.getAttribute("href") || "";
      if (!href || href === "#" || href.charAt(0) === "#") return;
      if (a.hasAttribute("download")) return;
      var isMail = /^mailto:/i.test(href) || /mail\.google\.com\/mail/i.test(href);
      var isExternal = /^(https?:)?\/\//i.test(href) || /^tel:/i.test(href) || isMail;
      if (!isExternal) return;
      event.preventDefault();
      event.stopPropagation();
      showConfirm(href, (a.textContent || "").trim().replace(/\s+/g, " ").slice(0, 120));
    }, true);
  }

  document.addEventListener("DOMContentLoaded", function () {
    initContactForm();
    initNewsletter();
    initBackToTop();
    initMobileMenu();
    initSectionSearch();
    initReveal();
    initLinkConfirmation();
  });
})();
