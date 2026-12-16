(() => {
  const auth = document.querySelector("#auth");
  const workspace = document.querySelector("#workspace");
  const role = workspace.dataset.kind;
  const isAdmin = role === "admin";
  const storageKey = isAdmin ? "ev_adm_tok" : "ev_cli_tok";
  const status = document.querySelector("#app-status");
  let token = sessionStorage.getItem(storageKey);
  let user;
  let client;
  let clients = [];
  let active = isAdmin ? "clients" : "overview";
  let poll;
  let messageVersion = 0;
  const phases = [...document.querySelectorAll(".roadmap li")];
  const money = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  });
  const get = (id) => document.getElementById(id);

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function action(text, handler) {
    const button = element("button", text, "text-link");
    button.type = "button";
    button.onclick = async () => {
      button.disabled = true;
      status.textContent = "";
      try {
        await handler();
      } catch (error) {
        status.textContent = error.message;
      } finally {
        button.disabled = false;
      }
    };
    return button;
  }

  function signOut() {
    clearInterval(poll);
    sessionStorage.removeItem(storageKey);
    token = null;
    user = null;
    client = null;
    workspace.hidden = true;
    auth.hidden = false;
  }

  async function request(path, { method = "GET", body, blob = false } = {}) {
    const headers = {};
    if (token && path !== "/login") headers.Authorization = "Bearer " + token;
    if (body && !(body instanceof FormData)) {
      headers["Content-Type"] = "application/json";
      body = JSON.stringify(body);
    }
    let response;
    try {
      response = await fetch(window.Evolnex.api + path, {
        method,
        headers,
        body,
        signal: AbortSignal.timeout(25000),
      });
    } catch {
      throw new Error(
        "The workspace could not reach the server. Please try again.",
      );
    }
    if (!response.ok) {
      if (path !== "/login" && [401, 403].includes(response.status)) {
        signOut();
        get("login").querySelector("[role=status]").textContent =
          "Sign in to continue.";
      }
      const data = await response.json().catch(() => ({}));
      throw new Error(
        data.error || "The server could not complete this request.",
      );
    }
    return blob ? response.blob() : response.json();
  }

  function setupForm(id, submit, success = "") {
    const form = get(id);
    form.onsubmit = async (event) => {
      event.preventDefault();
      const button = form.querySelector(
        "button[type=submit],button:not([type])",
      );
      const feedback = form.querySelector("[role=status]");
      button.disabled = true;
      feedback.textContent = "Working…";
      try {
        await submit(new FormData(form), form);
        feedback.textContent = success;
      } catch (error) {
        feedback.textContent = error.message;
      } finally {
        button.disabled = false;
      }
    };
  }

  function queryPath(path, forClient = client) {
    return isAdmin
      ? path + "?" + new URLSearchParams({ client_id: forClient.id })
      : path;
  }

  function showStats() {
    const summary = get("project-summary");
    summary.replaceChildren();
    for (const [label, value] of [
      ["Project phase", user.project_status || "Onboarding"],
      ["Billing", user.billing_status || "Pending"],
      ["Agreement", user.contract_status || "Pending"],
    ]) {
      const tile = element("div", undefined, "stat");
      tile.append(element("small", label), element("strong", value));
      summary.append(tile);
    }
    const current = Number(user.project_status?.match(/^Phase (\d)/)?.[1]);
    phases.forEach((phase, i) => {
      phase.removeAttribute("aria-current");
      if (i + 1 === current) phase.setAttribute("aria-current", "step");
    });
    const score = Number(user.performance_score);
    const hasScore =
      user.performance_score != null &&
      Number.isFinite(score) &&
      score >= 0 &&
      score <= 100;
    get("score").textContent = hasScore ? score + " / 100" : "Target pending";
    get("score-meter").hidden = !hasScore;
    if (hasScore) get("score-meter").value = score;
  }

  function download(blob, name) {
    const url = URL.createObjectURL(blob);
    const link = element("a");
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  let pdfReady;
  async function downloadDocument(title, entries, name) {
    if (!pdfReady) {
      pdfReady = new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "/assets/studio/vendor/jspdf.umd.min.js";
        script.onload = resolve;
        script.onerror = () =>
          reject(new Error("Could not load the PDF generator. Please retry."));
        document.head.append(script);
      }).catch((error) => {
        pdfReady = null;
        throw error;
      });
    }
    await pdfReady;
    const pdf = new window.jspdf.jsPDF();
    let y = 23;
    pdf.setFontSize(11);
    pdf.text("EVOLNEX TECHNOLOGIES", 18, y);
    pdf.setFontSize(27);
    pdf.text(title, 18, 39);
    y = 53;
    for (const [label, value] of entries) {
      pdf.setFontSize(11);
      const lines = pdf.splitTextToSize(label + ": " + (value ?? "—"), 173);
      for (const line of lines) {
        if (y > 275) {
          pdf.addPage();
          y = 23;
        }
        pdf.text(line, 18, y);
        y += 5;
      }
      y += 4;
    }
    pdf.save(name);
  }

  function invoiceEntries(invoice) {
    let breakdown = {};
    try {
      breakdown = JSON.parse(invoice.breakdown_json || "{}") || {};
    } catch {}
    const lines = Object.entries(breakdown)
      .filter(([, value]) => Number.isFinite(Number(value)))
      .map(([name, value]) => [name, money.format(Number(value))]);
    return [
      ["Invoice", invoice.id],
      ["Business", invoice.business_name],
      ["Service", invoice.service_name],
      ["Issued", invoice.date_issued],
      ...lines,
      ["Total", money.format(Number(invoice.total_amount))],
    ];
  }

  async function loadDocuments() {
    const [invoices, agreements] = await Promise.all([
      request("/invoices"),
      request("/contracts"),
    ]);
    const list = get("docs-list");
    list.replaceChildren();
    if (!invoices.length && !agreements.length)
      list.append(element("p", "No documents have been issued yet."));
    for (const invoice of invoices) {
      const row = element("article", undefined, "doc-row");
      row.append(
        element("h3", invoice.service_name || "Invoice"),
        element("p", "Invoice · " + money.format(Number(invoice.total_amount))),
        action("Download invoice ↓", () =>
          downloadDocument(
            "Invoice",
            invoiceEntries(invoice),
            "Evolnex-Invoice-" + invoice.id + ".pdf",
          ),
        ),
      );
      list.append(row);
    }
    for (const agreement of agreements) {
      const row = element("article", undefined, "doc-row");
      const terms = element("details");
      terms.append(
        element("summary", "Read agreement terms"),
        element(
          "p",
          agreement.terms_json || "No terms recorded.",
          "agreement-terms",
        ),
      );
      const label = Number(agreement.is_signed)
        ? "Signed"
        : "Awaiting signature";
      row.append(
        element("h3", agreement.service_name || "Agreement"),
        element("p", label),
        terms,
      );
      row.append(
        action("Download agreement ↓", () =>
          downloadDocument(
            "Service agreement",
            [
              ["Agreement", agreement.id],
              ["Business", agreement.business_name],
              ["Service", agreement.service_name],
              ["Issued", agreement.date_issued],
              ["Status", label],
              ["Terms", agreement.terms_json],
            ],
            "Evolnex-Agreement-" + agreement.id + ".pdf",
          ),
        ),
      );
      if (!Number(agreement.is_signed))
        row.append(
          action("Sign agreement", async () => {
            if (!confirm("Sign this service agreement?")) return;
            await request(
              "/contracts/" + encodeURIComponent(agreement.id) + "/sign",
              { method: "POST" },
            );
            await loadDocuments();
            user = await request("/me");
            showStats();
          }),
        );
      list.append(row);
    }
  }

  async function loadFiles(forClient = client) {
    const files = await request(queryPath("/files", forClient));
    if (isAdmin && forClient !== client) return;
    const list = get("file-list");
    list.replaceChildren();
    if (!files.length)
      list.append(element("p", "No files have been uploaded yet."));
    for (const file of files) {
      const row = element("article", undefined, "doc-row");
      row.append(
        element("h3", file.original_name),
        element("p", Math.ceil(file.size / 1024) + " KB"),
      );
      row.append(
        action("Download file ↓", async () => {
          const blob = await request(
            "/files/download/" + encodeURIComponent(file.id),
            { blob: true },
          );
          download(blob, file.original_name);
        }),
      );
      list.append(row);
    }
  }

  async function loadMessages(forClient = client) {
    const version = ++messageVersion;
    const messages = await request(queryPath("/messages", forClient));
    if (version !== messageVersion || (isAdmin && forClient !== client)) return;
    const list = get("message-list");
    const atEnd = list.scrollHeight - list.scrollTop <= list.clientHeight + 25;
    list.replaceChildren();
    if (!messages.length) list.append(element("p", "No messages yet."));
    for (const message of messages) {
      const own = String(message.sender_id) === String(user.id);
      const item = element("p", undefined, own ? "user" : "");
      item.append(
        element("strong", own ? "You" : isAdmin ? forClient.name : "Evolnex"),
        element("br"),
        message.message,
      );
      list.append(item);
    }
    if (atEnd) list.scrollTop = list.scrollHeight;
  }

  async function loadClients() {
    clients = await request("/admin/clients");
    const picker = get("client-picker");
    picker.replaceChildren(new Option("Choose a client", ""));
    for (const entry of clients)
      picker.add(new Option(entry.name + " · " + entry.email, entry.id));
    if (client) picker.value = client.id;
  }

  function selectClient() {
    clearInterval(poll);
    client = clients.find(
      (entry) => String(entry.id) === get("client-picker").value,
    );
    get("client-editor").hidden = !client;
    get("file-list").replaceChildren();
    get("message-list").replaceChildren();
    if (!client) return;
    const fields = get("phase-form").elements;
    const options = [...fields.project_status.options];
    if (!options.some((option) => option.value === client.project_status)) {
      const pending = client.project_status || "Onboarding";
      if (!options.some((option) => option.value === pending))
        fields.project_status.add(new Option(pending, pending));
    }
    fields.project_status.value = client.project_status || "Onboarding";
    fields.performance_score.value = client.performance_score ?? "";
    return Promise.all([loadFiles(client), startMessages()]);
  }

  async function startMessages() {
    clearInterval(poll);
    await loadMessages();
    if (
      (!isAdmin && active === "messages") ||
      (isAdmin && active === "clients" && client)
    ) {
      poll = setInterval(() => loadMessages().catch(() => {}), 6000);
    }
  }

  async function loadLeads() {
    const leads = await request("/admin/leads");
    const list = get("crm-list");
    list.replaceChildren();
    if (!leads.length) {
      list.append(element("p", "No growth audit leads yet."));
      return;
    }
    const columns = [
      ["created_at", "Date"],
      ["name", "Name"],
      ["email", "Email"],
      ["phone", "Phone"],
      ["business_type", "Business"],
      ["revenue", "Revenue"],
      ["bottleneck", "Bottleneck"],
    ];
    const table = element("table");
    const header = table.createTHead().insertRow();
    header.append(...columns.map(([, label]) => element("th", label)));
    const body = table.createTBody();
    for (const lead of leads)
      body
        .insertRow()
        .append(...columns.map(([key]) => element("td", lead[key] ?? "")));
    list.append(table);
  }

  async function openTab(id) {
    active = id;
    clearInterval(poll);
    status.textContent = "";
    for (const button of workspace.querySelectorAll("[data-tab]")) {
      button.setAttribute("aria-pressed", String(button.dataset.tab === id));
    }
    for (const panel of workspace.querySelectorAll(".app-panel"))
      panel.hidden = panel.id !== id;
    if (id === "documents") await loadDocuments();
    if (id === "vault") await loadFiles();
    if (id === "messages") await startMessages();
    if (id === "clients") {
      await loadClients();
      await selectClient();
    }
    if (id === "crm") await loadLeads();
  }

  async function loadWorkspace() {
    user = await request("/me");
    if (user.role !== role) {
      signOut();
      throw new Error("Use a " + role + " account for this workspace.");
    }
    get("viewer").textContent = user.name || user.email;
    auth.hidden = true;
    workspace.hidden = false;
    if (!isAdmin) showStats();
    try {
      await openTab(active);
    } catch (error) {
      status.textContent = error.message;
    }
  }

  setupForm("login", async (details, form) => {
    const data = await request("/login", {
      method: "POST",
      body: Object.fromEntries(details),
    });
    if (!data.token || data.role !== role)
      throw new Error("Use a " + role + " account for this workspace.");
    token = data.token;
    sessionStorage.setItem(storageKey, token);
    form.reset();
    await loadWorkspace();
  });
  get("logout").onclick = signOut;
  for (const button of workspace.querySelectorAll("[data-tab]")) {
    button.onclick = () =>
      openTab(button.dataset.tab).catch((error) => {
        status.textContent = error.message;
      });
  }

  setupForm(
    "message-form",
    async (details, form) => {
      if (isAdmin && !client) throw new Error("Choose a client first.");
      const message = String(details.get("message")).trim();
      if (!message) throw new Error("Enter a message.");
      await request("/messages", {
        method: "POST",
        body: { receiver_id: isAdmin ? client.id : "admin", message },
      });
      form.reset();
      await loadMessages().catch(() => {});
    },
    "Message sent.",
  );

  if (isAdmin) {
    get("client-picker").onchange = () =>
      Promise.resolve(selectClient()).catch((error) => {
        status.textContent = error.message;
      });
    const performance = get("phase-form").elements.performance_score;
    performance.min = 0;
    performance.max = 100;
    const amount = get("invoice-form").elements.total_amount;
    amount.min = 0.01;
    amount.step = ".01";
    setupForm(
      "new-client-form",
      async (details, form) => {
        await request("/admin/clients", {
          method: "POST",
          body: Object.fromEntries(details),
        });
        form.reset();
      },
      "Client account created.",
    );
    setupForm(
      "phase-form",
      async (details) => {
        const selected = client;
        const updates = Object.fromEntries(details);
        await request("/admin/clients/" + encodeURIComponent(selected.id), {
          method: "PUT",
          body: {
            billing_status: selected.billing_status,
            contract_status: selected.contract_status,
            ...updates,
          },
        });
        Object.assign(selected, updates);
      },
      "Project status saved.",
    );
    setupForm(
      "invoice-form",
      async (details, form) => {
        const total = Number(details.get("total_amount"));
        const cents = Math.round(total * 100);
        const planning = Math.round(cents * 0.25);
        const engineering = Math.round(cents * 0.5);
        const breakdown = {
          "Architecture & strategy": planning / 100,
          "Core engineering": engineering / 100,
          "QA & deployment": (cents - planning - engineering) / 100,
        };
        await request("/admin/invoices", {
          method: "POST",
          body: {
            ...Object.fromEntries(details),
            client_id: client.id,
            total_amount: total,
            breakdown_json: JSON.stringify(breakdown),
          },
        });
        form.reset();
      },
      "Invoice issued.",
    );
    setupForm(
      "contract-form",
      async (details, form) => {
        await request("/admin/contracts", {
          method: "POST",
          body: { ...Object.fromEntries(details), client_id: client.id },
        });
        form.reset();
      },
      "Agreement issued.",
    );
    setupForm(
      "upload-form",
      async (details, form) => {
        const selected = client;
        details.set("client_id", selected.id);
        await request("/files/upload", { method: "POST", body: details });
        form.reset();
        await loadFiles(selected).catch(() => {});
      },
      "File uploaded.",
    );
    get("export-leads").onclick = async () => {
      try {
        download(
          await request("/admin/leads/export", { blob: true }),
          "evolnex-leads.csv",
        );
      } catch (error) {
        status.textContent = error.message;
      }
    };
  } else {
    setupForm(
      "priority-form",
      async (details, form) => {
        await request("/messages", {
          method: "POST",
          body: {
            receiver_id: "admin",
            message: "[Priority incident] " + details.get("message").trim(),
          },
        });
        form.reset();
      },
      "Priority ticket sent to the studio.",
    );
  }
  if (token)
    loadWorkspace().catch((error) => {
      get("login").querySelector("[role=status]").textContent = error.message;
    });
})();
