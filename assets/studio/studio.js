(() => {
  const pages = [
    ["Home", "/"],
    ["Services & capabilities", "/services.html"],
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
  for (const slider of document.querySelectorAll("[data-compare]")) {
    const frame = slider.closest(".comparison");
    slider.addEventListener("input", () =>
      frame.style.setProperty("--reveal", slider.value + "%"),
    );
  }
  const params = new URLSearchParams(location.search);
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
  if (brief && params.get("service"))
    brief.value =
      "I would like to discuss " +
      params.get("service").replace(/-/g, " ") +
      ".";
  const endpoint = "https://formsubmit.co/ajax/evolvixtechnology@gmail.com";
  async function sendMail(payload) {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ ...payload, _captcha: "false" }),
      signal: AbortSignal.timeout(18000),
    });
    if (!response.ok) throw Error("Delivery failed");
    const result = await response.json();
    if (String(result.success) !== "true") throw Error("Delivery failed");
  }
  const api = "https://evolnex-backend-nysg.onrender.com/api";
  window.Evolnex = { sendMail, api };
  for (const form of document.querySelectorAll("[data-send]")) {
    form.onsubmit = async (e) => {
      e.preventDefault();
      const btn = form.querySelector("[type=submit]"),
        status = form.querySelector("[role=status]");
      btn.disabled = true;
      status.textContent = "Sending…";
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
      } catch {
        status.textContent =
          "Delivery failed. Try again or email contact@evolnex.digital.";
      } finally {
        btn.disabled = false;
      }
    };
  }
})();
