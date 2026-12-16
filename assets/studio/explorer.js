(async () => {
  const root = document.querySelector("#aq"),
    form = document.querySelector("#aq-filters");
  const status = document.querySelector("#aq-status");
  function element(tag, text, cls) {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  }
  try {
    const load = async (name) => {
      const res = await fetch("/astraquote/" + name + ".json");
      if (!res.ok) throw Error();
      return res.json();
    };
    const [leads, stats] = await Promise.all([load("leads"), load("stats")]);
    let filtered = leads,
      page = 0;
    const limit = 25;
    for (const [key, value] of [
      ["Discovered", stats.total_leads],
      ["Dossiers", leads.length],
      ["Qualified", stats.icp_qualified_leads],
      ["Average fit", stats.avg_fit_score],
    ]) {
      const tile = element("div", null, "stat");
      tile.append(element("small", key), element("strong", value));
      document.querySelector("#aq-stats").append(tile);
    }
    for (const [title, key] of [
      ["Canton distribution", "canton_distribution"],
      ["Trade mix", "niche_distribution"],
      ["Company sizes", "size_distribution"],
      ["Fit scores", "fit_distribution"],
    ]) {
      const panel = element("article", null, "bars");
      panel.append(element("h3", title));
      const rows = Object.entries(stats[key]).sort((a, b) => b[1] - a[1]),
        max = rows[0]?.[1] || 1;
      for (const [name, value] of rows) {
        const row = element("div");
        const bar = element("i");
        bar.style.width = (100 * value) / max + "%";
        row.append(bar, element("span", name), element("strong", value));
        panel.append(row);
      }
      document.querySelector("#distributions").append(panel);
    }
    function showTab(tab) {
      for (const el of root.querySelectorAll("[data-tab]"))
        el.setAttribute("aria-pressed", String(el.dataset.tab === tab));
      for (const el of root.querySelectorAll(".app-panel"))
        el.hidden = el.id !== tab;
    }
    root
      .querySelectorAll("[data-tab]")
      .forEach((b) => (b.onclick = () => showTab(b.dataset.tab)));
    if (["leads", "export"].includes(location.hash.slice(1)))
      showTab(location.hash.slice(1));
    for (const [key, field] of [
      ["canton", "canton"],
      ["size", "size_band"],
    ]) {
      const values = [
        ...new Set(leads.map((l) => l[field]).filter(Boolean)),
      ].sort();
      for (const value of values)
        form.elements[key].add(new Option(value, value));
    }
    const dossier = document.querySelector("#dossier");
    function inspect(lead) {
      dossier.querySelector("h2").textContent = lead.company_name;
      const dl = element("dl");
      for (const key of [
        "business_description",
        "canton",
        "city",
        "address",
        "phone",
        "email",
        "website",
        "decision_maker",
        "decision_title",
        "fit_score",
        "fit_score_breakdown",
        "digital_maturity",
        "pain_points",
        "custom_opening_line",
        "pitch_strategy",
        "estimated_quotes",
        "size_band",
        "google_review_summary",
        "zefix_uid",
      ]) {
        if (lead[key] == null || lead[key] === "") continue;
        const value =
          typeof lead[key] === "object" ? JSON.stringify(lead[key]) : lead[key];
        dl.append(
          element("dt", key.replaceAll("_", " ")),
          element("dd", value),
        );
      }
      const body = dossier.querySelector("#dossier-body");
      body.replaceChildren(dl);
      if (lead.phone) {
        const a = element("a", "Call officer ↗", "button");
        a.href = "tel:" + String(lead.phone).replace(/[^+\d]/g, "");
        body.append(a);
      }
      dossier.showModal();
    }
    function render() {
      const tbody = document.querySelector("#aq-rows");
      tbody.replaceChildren();
      for (const l of filtered.slice(page * limit, (page + 1) * limit)) {
        const tr = element("tr");
        for (const v of [
          l.company_name,
          l.canton,
          l.niche,
          l.decision_maker || l.decision_maker_name,
          l.fit_score,
        ])
          tr.append(element("td", v ?? "—"));
        const td = element("td"),
          b = element("button", "View dossier");
        b.onclick = () => inspect(l);
        td.append(b);
        tr.append(td);
        tbody.append(tr);
      }
      document.querySelector("#aq-count").textContent =
        filtered.length + " of " + leads.length + " dossiers";
      document.querySelector("#aq-page").textContent = filtered.length
        ? "Page " + (page + 1) + " of " + Math.ceil(filtered.length / limit)
        : "No matches";
      document.querySelector("#prev").disabled = page === 0;
      document.querySelector("#next").disabled =
        (page + 1) * limit >= filtered.length;
    }
    function filter() {
      const values = Object.fromEntries(new FormData(form));
      const term = values.search.trim().toLowerCase();
      filtered = leads.filter((l) => {
        const score = Number(l.fit_score || 0);
        return (
          (!term ||
            [
              l.company_name,
              l.decision_maker,
              l.decision_maker_name,
              l.city,
              l.phone,
              l.email,
            ]
              .join(" ")
              .toLowerCase()
              .includes(term)) &&
          (!values.canton || l.canton === values.canton) &&
          (!values.size || l.size_band === values.size) &&
          (values.fit === "" ||
            (values.fit === "75"
              ? score >= 75
              : values.fit === "50"
                ? score >= 50 && score < 75
                : score < 50))
        );
      });
      page = 0;
      render();
    }
    form.oninput = filter;
    form.onreset = () => requestAnimationFrame(filter);
    form.onsubmit = (e) => e.preventDefault();
    document.querySelector("#prev").onclick = () => {
      if (page > 0) page--;
      render();
    };
    document.querySelector("#next").onclick = () => {
      if ((page + 1) * limit < filtered.length) page++;
      render();
    };
    for (const b of root.querySelectorAll("[data-export]"))
      b.onclick = () => {
        const type = b.dataset.export;
        const keys = [
          "id",
          "company_name",
          "canton",
          "city",
          "niche",
          "phone",
          "email",
          "decision_maker",
          "decision_title",
          "fit_score",
          "website",
        ];
        const cell = (v) => {
          let s = String(v ?? "");
          if (/^[=+@\-\t\r]/.test(s)) s = "'" + s;
          return '"' + s.replaceAll('"', '""') + '"';
        };
        const contents =
          type === "json"
            ? JSON.stringify(filtered, null, 2)
            : [
                keys.join(","),
                ...filtered.map((row) =>
                  keys.map((k) => cell(row[k])).join(","),
                ),
              ].join("\r\n");
        const file = URL.createObjectURL(
          new Blob([contents], {
            type:
              type === "json" ? "application/json" : "text/csv;charset=utf-8",
          }),
        );
        const a = element("a");
        a.href = file;
        a.download = "astraquote_leads." + type;
        a.click();
        setTimeout(() => URL.revokeObjectURL(file), 1000);
      };
    render();
    root.hidden = false;
    status.textContent = "";
  } catch {
    status.textContent = "Could not open the lead database. ";
    const retry = element("button", "Retry", "text-link");
    retry.onclick = () => location.reload();
    status.append(retry);
  }
})();
