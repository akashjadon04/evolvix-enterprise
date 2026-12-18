(() => {
  const pages = [
    ["Home", "/"],
    ["Services & capabilities", "/services.html"],
    ["AI automation & business integration", "/ai-automation.html"],
    ["Agentic AI & AI agents", "/agentic-ai.html"],
    ["Web development", "/web-development.html"],
    ["App development", "/app-development.html"],
    ["SaaS platforms", "/saas-platforms.html"],
    ["Technical & local SEO", "/technical-seo.html"],
    ["Digital marketing", "/digital-marketing.html"],
    ["Projects & case studies", "/case-studies.html"],
    ["Pricing & project estimator", "/pricing.html#estimator"],
    ["Annual revenue calculator", "/pricing.html#deal-value"],
    ["Studio / About", "/about.html"],
    ["Contact the studio", "/contact.html"],
    ["Careers", "/careers.html"],
    ["Enterprise growth audit", "/index.html#audit"],
    ["Growth playbook & resources", "/resources.html"],
    ["AstraQuote lead explorer", "/astraquote/"],
    ["Client portal", "/client-portal.html"],
    ["Privacy policy", "/privacy.html"],
    ["Terms of service", "/terms.html"],
  ];
  const menu = document.querySelector(".menubtn"),
    nav = document.querySelector("#nav");
  menu.addEventListener("click", () =>
    menu.setAttribute("aria-expanded", String(nav.classList.toggle("open"))),
  );
  function open(id) {
    const dialog = document.getElementById(id);
    for (const other of document.querySelectorAll("dialog[open]")) {
      if (other !== dialog) other.close();
    }
    if (!dialog.open) dialog.showModal();
    if (id === "assistant") {
      if (matchMedia("(pointer: fine)").matches)
        dialog.querySelector("textarea").focus();
    } else {
      dialog.querySelector("input")?.focus();
    }
  }
  document
    .querySelectorAll("[data-open]")
    .forEach((el) => el.addEventListener("click", () => open(el.dataset.open)));
  document.querySelectorAll("dialog").forEach((d) => {
    const heading = d.querySelector("h2");
    if (heading) {
      heading.id ||= d.id + "-heading";
      d.setAttribute("aria-labelledby", heading.id);
    }
    d.querySelector(".close").onclick = () => d.close();
    d.addEventListener("click", (e) => {
      if (
        e.target === d &&
        (e.clientX < d.getBoundingClientRect().left ||
          e.clientX > d.getBoundingClientRect().right ||
          e.clientY < d.getBoundingClientRect().top ||
          e.clientY > d.getBoundingClientRect().bottom)
      )
        d.close();
    });
  });
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      open("finder");
    }
    if (e.key === "Escape") {
      const dialog = document.querySelector("dialog[open]");
      if (dialog) {
        e.preventDefault();
        dialog.close();
      } else if (nav.classList.contains("open")) menu.click();
    }
  });
  const find = document.querySelector("#find-input"),
    list = document.querySelector("#find-list");
  function filterDirectory() {
    list.replaceChildren();
    for (const [label, href] of pages.filter(([s]) =>
      s.toLowerCase().includes(find.value.toLowerCase()),
    )) {
      const a = document.createElement("a");
      a.href = href;
      a.textContent = label;
      list.append(a);
    }
    if (!list.children.length) list.textContent = "No matching pages.";
  }
  find.addEventListener("input", filterDirectory);
  filterDirectory();
  const filterButtons = [...document.querySelectorAll("[data-filter]")];
  function applyFilter(value) {
    for (const el of filterButtons)
      el.setAttribute("aria-pressed", String(el.dataset.filter === value));
    for (const card of document.querySelectorAll("[data-category]"))
      card.hidden = value !== "All work" && card.dataset.category !== value;
  }
  const params = new URLSearchParams(location.search);
  if (params.get("review") === "1" && document.querySelector("#audit-request"))
    open("audit-request");
  for (const btn of filterButtons)
    btn.onclick = () => applyFilter(btn.dataset.filter);
  if (filterButtons.some((b) => b.dataset.filter === params.get("category")))
    applyFilter(params.get("category"));
  function expandAnchor() {
    const target = document.getElementById(location.hash.slice(1));
    if (target?.tagName === "DETAILS") target.open = true;
  }
  expandAnchor();
  addEventListener("hashchange", expandAnchor);
  const brief = document.querySelector('textarea[name="message"]');
  if (brief && params.get("brief"))
    brief.value = params.get("brief").slice(0, 1200);
  if (brief && params.get("service") && !params.get("brief")) {
    const serviceNames = {
      "ai-automation": "AI automation for my business",
      "agentic-ai": "an AI agent for my business",
      "svc-ai": "AI automation or agent integration",
      "web-dev": "web development",
    };
    const service = params.get("service");
    brief.value =
      "I would like to discuss " +
      (serviceNames[service] || service.replace(/-/g, " ")) +
      ".";
  }
  const endpoint = "https://formsubmit.co/ajax/evolvixtechnology@gmail.com";
  async function sendMail(payload) {
    const { _next, ...submission } = payload;
    if (submission._honey) throw new Error("Unexpected form field.");
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        _captcha: "false",
        _template: "table",
        ...submission,
      }),
      signal: AbortSignal.timeout(45000),
    });
    const result = await response.json().catch(() => null);
    if (!response.ok || String(result?.success) !== "true") {
      throw new Error("The delivery service has not accepted the submission.");
    }
  }
  const api = "https://evolnex-backend-nysg.onrender.com/api";
  window.Evolnex = { sendMail, api };
  for (const form of document.querySelectorAll("[data-send]")) {
    const btn = form.querySelector("[type=submit]");
    const status = form.querySelector("[role=status]");
    const nativeSubmit = document.createElement("button");
    nativeSubmit.type = "submit";
    nativeSubmit.className = "text-link form-native-submit";
    nativeSubmit.textContent = "Submit through FormSubmit ↗";
    nativeSubmit.hidden = true;
    form.append(nativeSubmit);
    form.onsubmit = async (e) => {
      if (e.submitter === nativeSubmit) return;
      e.preventDefault();
      if (btn.disabled) return;
      nativeSubmit.hidden = true;
      btn.disabled = true;
      status.textContent = "Sending…";
      status.dataset.state = "pending";
      const deliveryStatus = setTimeout(() => {
        status.textContent = "Waiting for delivery confirmation…";
      }, 9000);
      try {
        await sendMail({
          ...Object.fromEntries(new FormData(form)),
          _subject: form.dataset.send,
        });
        if (form.dataset.success === "redirect") {
          location.assign("/success.html");
          return;
        }
        form.reset();
        status.textContent =
          form.dataset.message || "Your application has been received.";
        status.dataset.state = "success";
      } catch (error) {
        status.textContent =
          error.name === "TimeoutError"
            ? "Delivery is unconfirmed. Your details are still in the form. Please check before sending again."
            : form.dataset.failure ||
              "Delivery could not be confirmed. Try again or email contact@evolnex.digital.";
        status.dataset.state = "error";
        nativeSubmit.hidden = false;
      } finally {
        clearTimeout(deliveryStatus);
        btn.disabled = false;
      }
    };
  }
})();
