(function () {
  "use strict";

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

  async function submitToFormspree(form) {
    var response = await fetch(form.action, {
      method: "POST",
      headers: { Accept: "application/json" },
      body: new FormData(form)
    });
    var result = {};
    try {
      result = await response.json();
    } catch (error) {
      result = {};
    }
    if (!response.ok) {
      var formError =
        result && result.errors && result.errors.length ? result.errors[0].message : "";
      throw new Error(formError || "Form submission failed.");
    }
  }

  function getSubmissionError(error, fallback) {
    if (error.message === "Failed to fetch") {
      return "Could not connect to the form service. Please try again.";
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
        showStatus(status, "Please fill all fields.", "#ff8ea6");
        return;
      }

      try {
        if (submitButton) submitButton.disabled = true;
        showStatus(status, "Sending message...");
        await submitToFormspree(form);

        form.reset();
        showStatus(status, "Message sent. Thank you!", "#7dffb2", 5000);
      } catch (error) {
        showStatus(
          status,
          getSubmissionError(error, "Could not send your message. Please try again."),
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
        showStatus(status, "Please enter your email address.", "#ff8ea6");
        return;
      }

      try {
        if (submitButton) submitButton.disabled = true;
        showStatus(status, "Submitting subscription...");
        await submitToFormspree(form);

        form.reset();
        showStatus(status, "Subscribed successfully. Thank you!", "#7dffb2", 5000);
      } catch (error) {
        showStatus(
          status,
          getSubmissionError(error, "Could not submit your subscription. Please try again."),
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
    btn.addEventListener("click", function () {
      sidebar.classList.toggle("open");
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
