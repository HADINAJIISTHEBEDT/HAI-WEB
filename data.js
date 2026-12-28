(function () {
  "use strict";

  var DEFAULT_SITE_DATA = {
    companyName: "HAI SOFTWARE INTELLIGENCE",
    tagline:
      "From your first idea to a fully launched digital product, we help turn business challenges into practical software.",
    logoUrl: "./assets/logo-mark.png",
    heroImageUrl: "./assets/image-kit/ai-solutions.svg",
    primaryColor: "#2563eb",
    defaultLanguage: "en",
    textOverrides: {},
    textOverridesByLanguage: {},
    imageOverrides: {},
    badges: [
      { id: "b1", text: "Code" },
      { id: "b2", text: "Develop" },
      { id: "b3", text: "Solve" },
      { id: "b4", text: "Innovate" },
      { id: "b5", text: "Secure" },
      { id: "b6", text: "Grow" }
    ],
    heroCtas: [
      { id: "cta1", label: "Start Your Project", href: "#contact", style: "primary" },
      { id: "cta2", label: "Explore Our Work", href: "#portfolio", style: "soft" }
    ],
    contactBlock: {
      enabled: true,
      title: "Send a Message",
      description: "Tell us about your project and we will get back to you.",
      buttonText: "Send Message"
    },
    newsletterBlock: {
      enabled: true,
      title: "Stay Updated",
      description: "Get product updates and software insights from HAI.",
      buttonText: "Subscribe",
      placeholder: "your@email.com"
    },
    heroAds: {
      enabled: false,
      slides: [
        {
          id: "ha1",
          title: "AI Solutions",
          description: "Transform your business with intelligent automation.",
          imageUrl: "./assets/image-kit/ai-solutions.svg",
          images: ["./assets/image-kit/ai-solutions.svg", "./assets/image-kit/stay-updated.svg"],
          videoUrl: "",
          videoType: "youtube",
          buttonText: "Learn More",
          buttonUrl: "#contact",
          fontFamily: "system-ui",
          fontSize: "1.15rem",
          textColor: "#ffffff",
          bgColor: "rgba(0, 0, 0, 0.5)",
          sortOrder: 0,
          enabled: true
        },
        {
          id: "ha2",
          title: "Built to Scale",
          description: "Cloud-ready software that grows with your business.",
          imageUrl: "./assets/image-kit/main-visual.svg",
          images: ["./assets/image-kit/main-visual.svg", "./assets/image-kit/cloud-built-to-scale.svg"],
          videoUrl: "",
          videoType: "youtube",
          buttonText: "Start Your Project",
          buttonUrl: "#contact",
          fontFamily: "system-ui",
          fontSize: "1.15rem",
          textColor: "#ffffff",
          bgColor: "rgba(10, 20, 40, 0.6)",
          sortOrder: 1,
          enabled: true
        }
      ]
    },
    customButtons: [],
    footerLinks: [
      { id: "f1", label: "About Us", href: "#about" },
      { id: "f2", label: "Services", href: "#services" },
      { id: "f3", label: "Contact Us", href: "#contact" }
    ],
    footerOrder: ["brand", "links", "social"],
    socialLinks: [
      { id: "s1", platform: "youtube", label: "YouTube", url: "https://youtube.com", enabled: true },
      { id: "s2", platform: "instagram", label: "Instagram", url: "https://instagram.com", enabled: true },
      { id: "s3", platform: "facebook", label: "Facebook", url: "https://facebook.com", enabled: true }
    ],
    translations: {
      en: {
        companyName: "HAI SOFTWARE INTELLIGENCE",
        tagline:
          "Engineering intelligent software, secure systems, and scalable digital products for modern businesses.",
        badges: ["Code", "Develop", "Solve", "Innovate", "Secure", "Grow"],
        ui: {
          openLink: "Open Link",
          adminPanel: "Admin Panel",
          allRightsReserved: "All rights reserved.",
          videoUrlLabel: "Video URL:",
          sectionsMenu: "Sections"
        }
      },
      ar: {
        companyName: "هاي للبرمجيات الذكية",
        tagline:
          "نطوّر برمجيات ذكية وأنظمة آمنة ومنتجات رقمية قابلة للتوسع للشركات الحديثة.",
        badges: ["برمجيات", "تطوير", "حلول", "ابتكار", "أمان", "نمو"],
        ui: {
          openLink: "فتح الرابط",
          adminPanel: "لوحة الإدارة",
          allRightsReserved: "جميع الحقوق محفوظة.",
          videoUrlLabel: "رابط الفيديو:",
          sectionsMenu: "الأقسام"
        }
      }
    },
    sections: [
      {
        id: "about",
        type: "about",
        title: "About Us",
        description:
          "HAI SOFTWARE INTELLIGENCE is a software company focused on intelligent web platforms, business automation, and reliable system architecture. We help organizations move from idea to production with practical AI and strong engineering standards.",
        enabled: true,
        items: [
          {
            title: "Our Mission",
            description:
              "Deliver powerful and easy-to-use software solutions that improve productivity and create measurable business value.",
            url: ""
          },
          {
            title: "Our Vision",
            description:
              "Become a trusted global partner for intelligent software transformation and innovation.",
            url: ""
          },
          {
            title: "Core Values",
            description:
              "Quality, security, speed, transparency, and long-term partnership.",
            url: ""
          }
        ]
      },
      {
        id: "services",
        type: "services",
        title: "Our Services",
        description:
          "From planning to deployment and growth, we provide complete software services.",
        enabled: true,
        items: [
          {
            title: "Web Development",
            description:
              "Custom responsive websites, dashboards, portals, and full-stack web applications.",
            url: ""
          },
          {
            title: "Custom Software",
            description:
              "Purpose-built applications designed around your workflows, users, and business goals.",
            url: ""
          },
          {
            title: "AI Integration",
            description:
              "Integrate machine intelligence into operations, support systems, and business analytics.",
            url: ""
          },
          {
            id: "ai-video-generation-service",
            title: "AI Video Generation",
            description:
              "Create polished product promos, social reels, and animated explainers with AI-assisted video production.",
            url: "#contact",
            actionType: "section",
            actionLabel: "Discuss AI video",
            i18n: {
              ar: {
                title: "إنشاء الفيديو بالذكاء الاصطناعي",
                description:
                  "أنشئ فيديوهات ترويجية للمنتجات ومقاطع للسوشيال ميديا وشروحات متحركة بمساعدة الذكاء الاصطناعي.",
                actionLabel: "ناقش فيديو الذكاء الاصطناعي"
              }
            }
          },
          {
            title: "System Optimization",
            description:
              "Performance tuning, scaling architecture, and reliability improvements for existing systems.",
            url: ""
          },
          {
            title: "Cloud & DevOps",
            description:
              "Cloud deployment pipelines, monitoring, CI/CD, and infrastructure best practices.",
            url: ""
          },
          {
            title: "Security Engineering",
            description:
              "Secure coding, access controls, and architecture hardening for business-critical apps.",
            url: ""
          }
        ]
      },
      {
        id: "solutions",
        type: "custom",
        title: "Industries & Solutions",
        description:
          "We build tailored software products for different sectors and operating models.",
        enabled: true,
        items: [
          {
            title: "Enterprise Operations",
            description:
              "Internal systems for workflow management, approvals, task automation, and reporting.",
            url: ""
          },
          {
            title: "Education & Training",
            description:
              "Learning portals, progress dashboards, content systems, and communication tools.",
            url: ""
          },
          {
            title: "E-commerce & Retail",
            description:
              "Smart storefronts, product management systems, and customer engagement features.",
            url: ""
          },
          {
            title: "Professional Services",
            description:
              "Service portals, booking systems, service tracking, and digital business workflows.",
            url: ""
          }
        ]
      },
      {
        id: "links",
        type: "links",
        title: "Useful Links",
        description: "Official links, resources, and communication channels.",
        enabled: true,
        items: [
          {
            title: "Official Website",
            description: "Visit the HAI SOFTWARE INTELLIGENCE website.",
            url: "/",
            actionType: "link",
            actionLabel: "Visit website"
          },
          {
            title: "Contact Email",
            description: "Reach HAI SOFTWARE INTELLIGENCE directly.",
            url: "mailto:contact@haisoftware.com",
            actionType: "link",
            actionLabel: "Email HAI"
          },
          {
            title: "Schedule a Meeting",
            description: "Email our team to arrange a project discovery meeting.",
            url: "mailto:business@haisoftware.com?subject=Request%20a%20meeting",
            actionType: "link",
            actionLabel: "Request a meeting"
          }
        ]
      },
      {
        id: "process",
        type: "custom",
        title: "How We Work",
        description:
          "Our delivery process is structured for speed, quality, and transparency.",
        enabled: true,
        items: [
          {
            title: "1. Discovery",
            description:
              "Understand goals, users, technical requirements, and business priorities.",
            url: ""
          },
          {
            title: "2. Planning & Design",
            description:
              "Define architecture, milestones, UX direction, and implementation roadmap.",
            url: ""
          },
          {
            title: "3. Development",
            description:
              "Build iteratively with continuous testing, reviews, and communication.",
            url: ""
          },
          {
            title: "4. Launch & Support",
            description:
              "Deploy, monitor, optimize, and support your platform after release.",
            url: ""
          }
        ]
      },
      {
        id: "tech-stack",
        type: "custom",
        title: "Technology Stack",
        description:
          "We use reliable modern technologies for front-end, back-end, data, and cloud.",
        enabled: true,
        items: [
          {
            title: "Frontend",
            description:
              "HTML, CSS, JavaScript, TypeScript, React, and modern UI frameworks.",
            url: ""
          },
          {
            title: "Backend",
            description:
              "Node.js, Python, REST APIs, authentication systems, and scalable services.",
            url: ""
          },
          {
            title: "Data & AI",
            description:
              "SQL databases, analytics pipelines, and AI model integrations.",
            url: ""
          },
          {
            title: "Cloud & Hosting",
            description:
              "Cloud hosting, CDN delivery, and secure deployment workflows.",
            url: ""
          }
        ]
      },
      {
        id: "faq",
        type: "custom",
        title: "Frequently Asked Questions",
        description:
          "Answers to common questions about our services, timelines, and collaboration.",
        enabled: true,
        items: [
          {
            title: "How long does a project take?",
            description:
              "Project timelines depend on complexity; small websites can launch in weeks, larger platforms in phases.",
            url: ""
          },
          {
            title: "Do you provide maintenance after launch?",
            description:
              "Yes. We provide support, updates, monitoring, and feature expansion plans.",
            url: ""
          },
          {
            title: "Can we request custom features later?",
            description:
              "Absolutely. The platform is built to evolve, and your admin workflow already supports content expansion.",
            url: ""
          }
        ]
      },
      {
        id: "team",
        type: "custom",
        title: "Our Team",
        description: "Leadership of HAI SOFTWARE INTELLIGENCE.",
        enabled: true,
        items: [
          {
            title: "Hadi Naji - Founder & CEO",
            description:
              "Leads company strategy, product direction, and innovation initiatives.",
            url: ""
          },
          {
            title: "Fayez Naji - Co-Founder",
            description:
              "Co-leads the company and supports product and business direction.",
            url: ""
          }
        ]
      },
      {
        id: "portfolio",
        type: "custom",
        title: "Portfolio / Projects",
        description:
          "Selected software projects and business solutions.",
        enabled: true,
        items: [
          {
            title: "Enterprise Management Portal",
            description:
              "Centralized workflow, approvals, and reporting platform for internal operations.",
            url: "#"
          },
          {
            title: "Smart Operations Dashboard",
            description:
              "Real-time analytics and performance dashboard for service businesses.",
            url: "#"
          },
          {
            title: "Digital Service Platform",
            description:
              "Online booking, account management, and communication suite.",
            url: "#"
          }
        ]
      },
      {
        id: "pricing",
        type: "custom",
        title: "Pricing / Plans",
        description:
          "Flexible engagement models for startups, SMEs, and enterprises.",
        enabled: true,
        items: [
          {
            title: "Starter Plan",
            description:
              "Landing pages, small business websites, and essential integrations. Ideal for early-stage teams.",
            url: "#"
          },
          {
            title: "Business Plan",
            description:
              "Full web applications, admin systems, and structured support for growing companies.",
            url: "#"
          },
          {
            title: "Enterprise Plan",
            description:
              "Custom architecture, advanced security, automation, and dedicated long-term partnership.",
            url: "#"
          }
        ]
      },
      {
        id: "contact",
        type: "contact",
        title: "Contact",
        description:
          "Email: contact@haisoftware.com | Phone: +961 00 000 000 | Address: Lebanon (Update in Admin)",
        enabled: true,
        items: [
          {
            title: "Business Inquiries",
            description:
              "For new projects, partnerships, and proposals.",
            url: "mailto:business@haisoftware.com"
          },
          {
            title: "Technical Support",
            description:
              "For product support, issue reporting, and maintenance requests.",
            url: "mailto:support@haisoftware.com"
          }
        ]
      }
    ]
  };

  // Research-based defaults: services, industries, homepage order.
  (function () {
    function sectionById(id) {
      return DEFAULT_SITE_DATA.sections.find(function (section) { return section.id === id; });
    }
    var services = sectionById("services");
    if (services) {
      services.description =
        "Website, mobile apps, AI, custom software and automation \u2014 complete services from idea to launch.";
      var keepVideo = services.items.find(function (item) { return item.id === "ai-video-generation-service"; });
      var keepSecurity = services.items.find(function (item) { return item.title === "Security Engineering"; });
      services.items = [
        { title: "Website Development", description: "Fast, responsive business websites that turn visitors into customers.", url: "" },
        { title: "Web Applications", description: "Dashboards, portals and full-stack web applications built around your workflows.", url: "" },
        { title: "Mobile Applications", description: "Android and iOS apps with clean design and reliable performance.", url: "" },
        { title: "Custom Software", description: "Purpose-built software designed around your business processes.", url: "" },
        { title: "E-commerce", description: "Online stores with product, order and payment management.", url: "" },
        { title: "AI Integration", description: "Add AI features to your products, support and internal tools.", url: "" },
        { title: "AI Chatbots", description: "Smart chatbots for support, sales and customer questions.", url: "" },
        { title: "AI Agents", description: "AI agents that automate repetitive tasks and workflows.", url: "" },
        { title: "Business Automation", description: "Automate approvals, reports and daily operations to save time.", url: "" },
        { title: "Data Analysis", description: "Dashboards and reports that turn data into decisions.", url: "" },
        keepVideo || { title: "AI Video Generation", description: "Create polished product promos, social reels, and animated explainers with AI-assisted video production.", url: "#contact", actionType: "section", actionLabel: "Discuss AI video" },
        { title: "UI/UX Design", description: "Research-based interfaces that are clear, modern and easy to use.", url: "" },
        { title: "Cloud Services", description: "Cloud deployment, hosting and scaling for reliable growth.", url: "" },
        { title: "API Integration", description: "Connect your systems with secure APIs and third-party services.", url: "" },
        { title: "Software Maintenance", description: "Updates, fixes and improvements so your software stays fast and secure.", url: "" },
        { title: "Technical Consulting", description: "Architecture and technology advice before you build.", url: "" },
        keepSecurity || { title: "Security Engineering", description: "Secure coding, access controls, and architecture hardening for business-critical apps.", url: "" }
      ];
    }
    var solutions = sectionById("solutions");
    if (solutions) {
      solutions.description = "Software organized by industry, built for how your sector actually works.";
      solutions.items = [
        { title: "Restaurants & Caf\u00e9s", description: "Digital menus, ordering systems, booking and QR menus.", url: "" },
        { title: "Retail", description: "E-commerce, inventory and online catalogs.", url: "" },
        { title: "Healthcare", description: "Appointment systems and patient portals.", url: "" },
        { title: "Education", description: "Learning platforms and grade calculators.", url: "" },
        { title: "Real Estate", description: "Property listings and virtual tours.", url: "" },
        { title: "Businesses", description: "CRM, dashboards and AI automation.", url: "" },
        { title: "Startups", description: "MVP development and SaaS platforms.", url: "" }
      ];
    }
    var order = ["services", "about", "solutions", "portfolio", "process", "tech-stack", "faq", "team", "pricing", "links", "contact"];
    DEFAULT_SITE_DATA.sections.sort(function (a, b) {
      var ai = order.indexOf(a.id);
      var bi = order.indexOf(b.id);
      return (ai < 0 ? 999 : ai) - (bi < 0 ? 999 : bi);
    });
  })();

  // Automation research defaults: AI category, card buttons, section CTAs.
  (function () {
    function sectionById(id) {
      return DEFAULT_SITE_DATA.sections.find(function (section) { return section.id === id; });
    }
    function findItem(section, title) {
      return section.items.find(function (item) { return item.title === title; });
    }
    var services = sectionById("services");
    if (services) {
      services.buttons = [
        { id: "sbtn-automation", label: "Explore Automation", href: "#ai-automation", style: "soft" }
      ];
      var ba = findItem(services, "Business Automation");
      if (ba) ba.description = "Reduce repetitive work: data entry, report generation, notifications and internal approvals.";
      var agents = findItem(services, "AI Agents");
      if (agents) agents.description = "AI agents process documents, connect to your business systems and complete tasks with human approval when needed.";
      var bots = findItem(services, "AI Chatbots");
      if (bots) bots.description = "Chatbots and virtual assistants that answer customer questions, provide support and help your team find information.";
      if (!findItem(services, "Sales & Marketing Automation")) {
        services.items.splice(9, 0, {
          title: "Sales & Marketing Automation",
          description: "Collect leads, organize clients, update your CRM and manage follow-up messages automatically.",
          url: ""
        });
      }
      if (!findItem(services, "Document & Data Automation")) {
        services.items.splice(12, 0, {
          title: "Document & Data Automation",
          description: "Extract information from invoices, summarize documents, organize records and generate reports.",
          url: ""
        });
      }
      services.items.forEach(function (item) {
        if (!item.actionType || item.actionType === "none") {
          item.actionType = "link";
          item.actionLabel = "Learn More";
          item.url = "#contact";
        }
      });
    }
    var about = sectionById("about");
    if (about) {
      about.buttons = [
        { id: "sbtn-about", label: "More About Us", href: "#team", style: "soft" }
      ];
    }
    var portfolio = sectionById("portfolio");
    if (portfolio) {
      portfolio.items.forEach(function (item) {
        if (!item.actionType || item.actionType === "none") {
          item.actionType = "link";
          item.actionLabel = "View Case Study";
          item.url = "#contact";
        }
      });
    }
    var contact = sectionById("contact");
    if (contact) {
      contact.buttons = [
        { id: "sbtn-consult", label: "Book a Consultation", href: "#contact-form-section", style: "primary" }
      ];
    }
    if (!sectionById("ai-automation")) {
      DEFAULT_SITE_DATA.sections.push({
        id: "ai-automation",
        type: "custom",
        title: "AI Automation",
        description: "Automate Your Business with AI. We connect chatbots, agents and integrations to your existing tools so your team spends less time on repetitive work and more time on growth.",
        enabled: true,
        items: [
          { title: "Business Process Automation", description: "Data entry, report generation, notifications and internal approvals \u2014 handled automatically.", url: "#contact", actionType: "link", actionLabel: "Learn More" },
          { title: "AI Chatbots & Assistants", description: "Answer customer questions, provide support and help employees find information instantly.", url: "#contact", actionType: "link", actionLabel: "Learn More" },
          { title: "AI Agents", description: "Process documents, interact with your systems and complete tasks with human approval when necessary.", url: "#contact", actionType: "link", actionLabel: "Learn More" },
          { title: "Sales & Marketing Automation", description: "Collect customer information, organize leads, update CRM systems and manage follow-up messages.", url: "#contact", actionType: "link", actionLabel: "Learn More" },
          { title: "Document & Data Automation", description: "Extract data from invoices, summarize documents, organize records and generate reports.", url: "#contact", actionType: "link", actionLabel: "Learn More" },
          { title: "Example Workflow", description: "A customer sends an inquiry, the AI categorizes it, saves the customer in your CRM, prepares a response and notifies the right employee.", url: "#contact", actionType: "link", actionLabel: "Learn More" }
        ],
        buttons: [
          { id: "sbtn-auto-consult", label: "Request an Automation Consultation", href: "#contact-form-section", style: "primary" }
        ],
        imageUrl: "",
        i18n: {}
      });
    }
    var order = ["services", "ai-automation", "about", "solutions", "portfolio", "process", "tech-stack", "faq", "team", "pricing", "links", "contact"];
    DEFAULT_SITE_DATA.sections.sort(function (a, b) {
      var ai = order.indexOf(a.id);
      var bi = order.indexOf(b.id);
      return (ai < 0 ? 999 : ai) - (bi < 0 ? 999 : bi);
    });
  })();

  function createId(prefix) {
    return (prefix || "section") + "-" + Math.random().toString(36).slice(2, 10);
  }

  function clone(data) {
    return JSON.parse(JSON.stringify(data));
  }

  function mergeItem(item) {
    var next = Object.assign({}, item || {});
    next.title = next.title || "Item";
    next.description = next.description || "";
    next.url = next.url || "";
    next.videoUrl = next.videoUrl || "";
    next.imageUrl = next.imageUrl || "";
    next.actionType = next.actionType || "none";
    next.actionLabel = next.actionLabel || "Open";
    next.i18n = next.i18n && typeof next.i18n === "object" ? next.i18n : {};
    return next;
  }

  function mergeSection(section) {
    var next = Object.assign({}, section || {});
    next.id = next.id || createId("section");
    next.type = next.type || "custom";
    next.title = next.title || "New Section";
    next.description = next.description || "";
    next.enabled = next.enabled !== false;
    next.items = Array.isArray(next.items) ? next.items.map(mergeItem) : [];
    next.buttons = Array.isArray(next.buttons) ? next.buttons.map(mergeCta) : [];
    next.imageUrl = (next && next.imageUrl) || "";
    next.i18n = next.i18n && typeof next.i18n === "object" ? next.i18n : {};
    return next;
  }

  function mergeBadge(item) {
    return {
      id: (item && item.id) || createId("badge"),
      text: (item && (item.text || item)) || "Badge",
      i18n: item && item.i18n && typeof item.i18n === "object" ? item.i18n : {}
    };
  }

  function mergeCta(item) {
    return {
      id: (item && item.id) || createId("cta"),
      label: (item && item.label) || "Button",
      href: (item && item.href) || "#",
      style: (item && item.style) || "primary",
      i18n: item && item.i18n && typeof item.i18n === "object" ? item.i18n : {}
    };
  }

  function mergeFooterLink(item) {
    return {
      id: (item && item.id) || createId("flink"),
      label: (item && item.label) || "Link",
      href: (item && item.href) || "#",
      i18n: item && item.i18n && typeof item.i18n === "object" ? item.i18n : {}
    };
  }

  function mergeSocial(item) {
    return {
      id: (item && item.id) || createId("social"),
      platform: (item && item.platform) || "youtube",
      label: (item && item.label) || "Social",
      url: (item && item.url) || "",
      i18n: item && item.i18n && typeof item.i18n === "object" ? item.i18n : {},
      enabled: !item || item.enabled !== false
    };
  }

  function mergeCustomButtons(data) {
    return Array.isArray(data) ? data.map(mergeCustomButton) : [];
  }

  function mergeCustomButton(item) {
    var zones = ["header", "hero", "sidebar", "footer"];
    var zone = item && item.zone ? String(item.zone) : "hero";
    return {
      id: (item && item.id) || createId("cbtn"),
      label: (item && item.label) || "Button",
      href: (item && item.href) || "#contact",
      style: item && item.style === "soft" ? "soft" : "primary",
      zone: zones.indexOf(zone) >= 0 ? zone : "hero",
      sortOrder: item && typeof item.sortOrder === "number" ? item.sortOrder : 0,
      enabled: item && item.enabled !== false
    };
  }

  function mergeHeroAds(data) {
    var ha = {
      enabled: false,
      slides: []
    };
    if (data && typeof data === "object") {
      ha.enabled = data.enabled === true;
      ha.slides = Array.isArray(data.slides) ? data.slides.map(mergeHeroAdSlide) : [];
      ha.slides.sort(function (a, b) {
        return (a.sortOrder || 0) - (b.sortOrder || 0);
      });
    }
    return ha;
  }

  function mergeHeroAdSlide(item) {
    var images = [];
    if (item && Array.isArray(item.images)) {
      images = item.images
        .filter(function (value) { return value !== null && value !== undefined && String(value).trim(); })
        .map(function (value) { return String(value).trim(); });
    }
    var primaryImage = (item && item.imageUrl) || images[0] || "";
    if (primaryImage && images.indexOf(primaryImage) < 0) {
      images.unshift(primaryImage);
    }
    return {
      id: (item && item.id) || createId("ha"),
      title: (item && item.title) || "Hero Slide",
      description: (item && item.description) || "",
      imageUrl: primaryImage,
      images: images,
      videoUrl: (item && item.videoUrl) || "",
      videoType: (item && item.videoType) || "youtube",
      buttonText: (item && item.buttonText) || "Learn More",
      buttonUrl: (item && item.buttonUrl) || "#",
      fontFamily: (item && item.fontFamily) || "system-ui",
      fontSize: (item && item.fontSize) || "1.15rem",
      textColor: (item && item.textColor) || "#ffffff",
      bgColor: (item && item.bgColor) || "rgba(0, 0, 0, 0.5)",
      sortOrder: item && typeof item.sortOrder === "number" ? item.sortOrder : 0,
      enabled: item && item.enabled !== false
    };
  }

  function isAllowedTeamMember(item) {
    var title = ((item && item.title) || "").toLowerCase();
    return title.indexOf("hadi naji") >= 0 || title.indexOf("fayez naji") >= 0;
  }

  function ensureTeamMembers(items) {
    var next = Array.isArray(items) ? items.filter(isAllowedTeamMember) : [];
    var hasHadi = next.some(function (item) {
      return (item.title || "").toLowerCase().indexOf("hadi naji") >= 0;
    });
    var hasFayez = next.some(function (item) {
      return (item.title || "").toLowerCase().indexOf("fayez naji") >= 0;
    });
    if (!hasHadi) {
      next.unshift({
        title: "Hadi Naji - Founder & CEO",
        description: "Leads company strategy, product direction, and innovation initiatives.",
        url: ""
      });
    }
    if (!hasFayez) {
      next.push({
        title: "Fayez Naji - Co-Founder",
        description: "Co-leads the company and supports product and business direction.",
        url: ""
      });
    }
    return next;
  }

  function publicAssetUrl(value) {
    var url = (value || "").toString();
    if (!url || url.indexOf("file:") === 0) return "";
    return url;
  }

  function sanitizePublicContent(data) {
    var next = data || {};
    next.logoUrl = publicAssetUrl(next.logoUrl);
    next.heroImageUrl = publicAssetUrl(next.heroImageUrl);
    if (Array.isArray(next.customButtons)) {
      next.customButtons = next.customButtons.map(function (btn) {
        var href = String(btn.href || "#");
        btn.href = href.indexOf("file:") === 0 ? "#" : href;
        return btn;
      });
    }
    if (next.heroAds && Array.isArray(next.heroAds.slides)) {
      next.heroAds.slides = next.heroAds.slides.map(function (slide) {
        slide.imageUrl = publicAssetUrl(slide.imageUrl);
        slide.videoUrl = publicAssetUrl(slide.videoUrl);
        if (Array.isArray(slide.images)) {
          slide.images = slide.images
            .map(function (value) { return publicAssetUrl(value); })
            .filter(function (value) { return !!value; });
          if (slide.images.length && !slide.imageUrl) slide.imageUrl = slide.images[0];
        }
        return slide;
      });
    }
    next.sections = Array.isArray(next.sections)
      ? next.sections
          .filter(function (section) {
            var id = (section.id || "").toLowerCase();
            var type = (section.type || "").toLowerCase();
            var title = (section.title || "").toLowerCase();
            if (id === "apps" || type === "apps") return false;
            if (title.indexOf("apps & products") >= 0) return false;
            if (id === "testimonials" || type === "testimonials") return false;
            if (title.indexOf("testimonial") >= 0) return false;
            return true;
          })
          .map(function (section) {
            var id = (section.id || "").toLowerCase();
            var type = (section.type || "").toLowerCase();
            if (id === "team" || type === "team") {
              section.items = ensureTeamMembers(section.items).map(mergeItem);
              section.description = "Leadership of HAI SOFTWARE INTELLIGENCE.";
            }
            if (id === "contact" || type === "contact") {
              section.items = section.items.filter(function (item) {
                return (item.title || "").toLowerCase() !== "working hours";
              });
            }
            if (id === "links" || type === "links") {
              section.items = section.items
                .filter(function (item) {
                  return (item.title || "").toLowerCase().indexOf("linkedin") < 0;
                })
                .map(function (item) {
                  if (item.url === "https://example.com") {
                    item.url = "/";
                    item.description = "Visit the HAI SOFTWARE INTELLIGENCE website.";
                  }
                  if (
                    item.title === "Schedule a Meeting" &&
                    (item.url === "https://calendly.com" ||
                      item.url === "https://calendly.com/")
                  ) {
                    item.url =
                      "mailto:business@haisoftware.com?subject=Request%20a%20meeting";
                    item.description =
                      "Email our team to arrange a project discovery meeting.";
                  }
                  if (item.title === "Official Website") {
                    item.actionLabel = "Visit website";
                    item.actionType = "link";
                  } else if (item.title === "Contact Email") {
                    item.actionLabel = "Email HAI";
                    item.actionType = "link";
                  } else if (item.title === "Schedule a Meeting") {
                    item.actionLabel = "Request a meeting";
                    item.actionType = "link";
                  }
                  return item;
                });
            }
            return section;
          })
      : [];
    var hadVideoSection = next.sections.some(function (section) {
      return (
        (section.id || "").toLowerCase() === "videos" ||
        (section.type || "").toLowerCase() === "videos"
      );
    });
    if (hadVideoSection) {
      next.sections = next.sections.filter(function (section) {
        return (
          (section.id || "").toLowerCase() !== "videos" &&
          (section.type || "").toLowerCase() !== "videos"
        );
      });
      var services = next.sections.find(function (section) {
        return section.id === "services" || section.type === "services";
      });
      var defaultServices = DEFAULT_SITE_DATA.sections.find(function (section) {
        return section.id === "services";
      });
      var aiVideoService = defaultServices.items.find(function (item) {
        return item.id === "ai-video-generation-service";
      });
      if (
        services &&
        aiVideoService &&
        !services.items.some(function (item) {
          return item.id === aiVideoService.id || item.title === aiVideoService.title;
        })
      ) {
        services.items.push(clone(aiVideoService));
      }
    }
    return next;
  }

  function normalizeData(data) {
    var base = clone(DEFAULT_SITE_DATA);
    if (!data || typeof data !== "object") {
      return sanitizePublicContent(base);
    }

    base.companyName = data.companyName || base.companyName;
    base.tagline = data.tagline || base.tagline;
    base.logoUrl = data.logoUrl || base.logoUrl;
    base.heroImageUrl =
      data.heroImageUrl ===
      "https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=1600&q=88"
        ? base.heroImageUrl
        : data.heroImageUrl || base.heroImageUrl;
    base.primaryColor = data.primaryColor || base.primaryColor;
    base.defaultLanguage =
      data.defaultLanguage === "ar" || data.defaultLanguage === "en"
        ? data.defaultLanguage
        : base.defaultLanguage;
    base.translations =
      data.translations && typeof data.translations === "object"
        ? {
            en: data.translations.en || base.translations.en,
            ar: data.translations.ar || base.translations.ar
          }
        : base.translations;
    base.sections = Array.isArray(data.sections)
      ? data.sections.map(mergeSection)
      : base.sections;
    base.badges = Array.isArray(data.badges) ? data.badges.map(mergeBadge) : base.badges;
    base.heroCtas = Array.isArray(data.heroCtas) ? data.heroCtas.map(mergeCta) : base.heroCtas;
    base.footerLinks = Array.isArray(data.footerLinks)
      ? data.footerLinks.map(mergeFooterLink)
      : base.footerLinks;
    base.footerOrder = Array.isArray(data.footerOrder) && data.footerOrder.length
      ? data.footerOrder.filter(function (key) {
          return key === "brand" || key === "links" || key === "social";
        })
      : ["brand", "links", "social"];
    if (base.footerOrder.indexOf("brand") < 0) base.footerOrder.unshift("brand");
    if (base.footerOrder.indexOf("links") < 0) base.footerOrder.push("links");
    if (base.footerOrder.indexOf("social") < 0) base.footerOrder.push("social");
    base.socialLinks = Array.isArray(data.socialLinks)
      ? data.socialLinks.map(mergeSocial)
      : base.socialLinks;
    base.textOverrides =
      data.textOverrides && typeof data.textOverrides === "object" ? data.textOverrides : {};
    base.textOverridesByLanguage =
      data.textOverridesByLanguage && typeof data.textOverridesByLanguage === "object"
        ? data.textOverridesByLanguage
        : {};
    base.imageOverrides =
      data.imageOverrides && typeof data.imageOverrides === "object" ? data.imageOverrides : {};
    base.contactBlock = Object.assign({}, base.contactBlock, data.contactBlock || {});
    base.newsletterBlock = Object.assign({}, base.newsletterBlock, data.newsletterBlock || {});
    base.heroAds = mergeHeroAds(data.heroAds || base.heroAds);
    base.customButtons = mergeCustomButtons(data.customButtons || base.customButtons);

    return sanitizePublicContent(base);
  }

  window.HaiSiteData = {
    DEFAULT_SITE_DATA: clone(DEFAULT_SITE_DATA),
    createId: createId,
    clone: clone,
    normalize: normalizeData
  };
})();
