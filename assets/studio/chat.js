(() => {
  const panel = document.getElementById("assistant");
  const historyMenu = panel.querySelector("#astra-history");
  const form = panel.querySelector("#ask-form");
  const input = form.elements.question;
  const send = form.querySelector('button[type="submit"]');
  const conversation = panel.querySelector(".astra-conversation");
  const log = panel.querySelector("#astra-messages");
  const empty = panel.querySelector(".astra-empty");
  const status = panel.querySelector(".astra-save");
  const mode = panel.querySelector("#astra-mode");
  const transfer = panel.querySelector("#astra-transfer");
  const importFile = panel.querySelector("#astra-import-file");
  const storeKey = "evolnex-astra-conversations-v1";
  const activeKey = "evolnex-astra-active-v1";
  const pending = new Set();
  const maxThreads = 50;
  const maxMessages = 350;
  let database = { threads: [], migrated: [] };
  let active = "";
  let live = null;
  function storage(name) {
    try {
      return window[name];
    } catch {
      return null;
    }
  }
  const savedStorage = storage("localStorage");
  const tabStorage = storage("sessionStorage");

  function read(storage, key) {
    try {
      return JSON.parse(storage?.getItem(key) || "null");
    } catch {
      return null;
    }
  }

  function cleanMessages(messages) {
    if (!Array.isArray(messages)) return [];
    return messages
      .filter(
        (message) =>
          message &&
          ["user", "assistant"].includes(message.role) &&
          typeof message.content === "string" &&
          message.content.trim(),
      )
      .slice(-maxMessages)
      .map((message) => ({
        id: typeof message.id === "string" ? message.id : crypto.randomUUID(),
        role: message.role,
        content: message.content.slice(0, 10000),
        ...(message.guide ? { guide: true } : {}),
      }));
  }

  function cleanDatabase(data) {
    if (!data || !Array.isArray(data.threads))
      return { threads: [], migrated: [] };
    const threads = data.threads
      .filter((thread) => thread && typeof thread.id === "string")
      .slice(0, maxThreads)
      .map((thread) => ({
        id: thread.id,
        title:
          typeof thread.title === "string"
            ? thread.title.slice(0, 88)
            : "Saved conversation",
        updated: Number.isFinite(thread.updated) ? thread.updated : 0,
        messages: cleanMessages(thread.messages),
      }));
    return {
      threads,
      migrated: Array.isArray(data.migrated) ? data.migrated : [],
    };
  }

  function persist() {
    try {
      savedStorage.setItem(storeKey, JSON.stringify(database));
      tabStorage?.setItem(activeKey, JSON.stringify(active));
      status.textContent = "Chats are saved on this browser.";
    } catch {
      status.textContent =
        "This browser blocked chat storage. Export a copy to keep this conversation.";
    }
  }

  function mergeSaved() {
    const latest = cleanDatabase(read(savedStorage, storeKey));
    database.migrated = [
      ...new Set([...database.migrated, ...latest.migrated]),
    ];
    const known = new Map(
      database.threads.map((thread) => [thread.id, thread]),
    );
    for (const saved of latest.threads) {
      const current = known.get(saved.id);
      if (!current || saved.updated >= current.updated)
        known.set(saved.id, saved);
    }
    database.threads = [...known.values()]
      .sort((a, b) => b.updated - a.updated)
      .slice(0, maxThreads);
  }

  function openThread(title, messages = []) {
    const thread = {
      id: crypto.randomUUID(),
      title:
        title ||
        messages
          .find((message) => message.role === "user")
          ?.content.slice(0, 68) ||
        "New chat",
      updated: Date.now(),
      messages,
    };
    database.threads.unshift(thread);
    database.threads = database.threads.slice(0, maxThreads);
    return thread;
  }

  function migrate(storage, key, title) {
    if (database.migrated.includes(key)) return false;
    const messages = cleanMessages(read(storage, key));
    if (!messages.length) return false;
    openThread(title, messages);
    database.migrated.push(key);
    return true;
  }

  function addMessage(threadId, role, content, guide = false) {
    mergeSaved();
    const thread = database.threads.find((item) => item.id === threadId);
    if (!thread) return;
    thread.messages.push({ id: crypto.randomUUID(), role, content, guide });
    thread.messages = thread.messages.slice(-maxMessages);
    if (role === "user" && thread.title === "New chat")
      thread.title = content.slice(0, 68);
    thread.updated = Date.now();
    persist();
    return thread;
  }

  function addText(target, text) {
    const localLinks = /\[([^\]\n]+)\]\((\/(?!\/)[\w/#?.=%&-]+)\)/g;
    let offset = 0;
    for (const match of text.matchAll(localLinks)) {
      target.append(
        text.slice(offset, match.index).replace(/\*\*|^\s*#{1,4}\s+/gm, ""),
      );
      const anchor = document.createElement("a");
      anchor.href = match[2];
      anchor.textContent = match[1] + " ↗";
      target.append(anchor);
      offset = match.index + match[0].length;
    }
    target.append(text.slice(offset).replace(/\*\*|^\s*#{1,4}\s+/gm, ""));
  }

  function render() {
    const current = database.threads.find((thread) => thread.id === active);
    historyMenu.replaceChildren(new Option("New conversation", ""));
    for (const thread of database.threads) {
      historyMenu.add(new Option(thread.title, thread.id));
    }
    historyMenu.value = current?.id || "";
    const messages = current?.messages || [];
    empty.hidden = messages.length > 0;
    log.replaceChildren();
    for (const message of messages) {
      const article = document.createElement("article");
      article.className = "astra-message " + message.role;
      const name = document.createElement("span");
      name.textContent =
        message.role === "user"
          ? "You"
          : message.guide
            ? "Astra · Studio guide"
            : "Astra";
      const content = document.createElement("div");
      addText(content, message.content);
      article.append(name, content);
      log.append(article);
    }
    if (pending.has(active)) {
      const thinking = document.createElement("p");
      thinking.className = "astra-thinking";
      thinking.textContent = "Astra is thinking…";
      log.append(thinking);
    }
    send.disabled = pending.has(active);
    mode.textContent =
      live === false
        ? "Studio guide · AI temporarily unavailable"
        : "Evolnex studio assistant";
    requestAnimationFrame(() => {
      conversation.scrollTop = conversation.scrollHeight;
    });
  }

  function studioGuide(messages) {
    const question = messages.at(-1)?.content.toLowerCase() || "";
    const context = messages
      .filter((message) => message.role === "user")
      .slice(-4)
      .map((message) => message.content.toLowerCase())
      .join(" ");
    const followup =
      /\b(it|that|this|those|timing|timeline|how much|how long)\b/.test(
        question,
      );
    const scope = followup ? context : question;
    if (
      /\b(invoice|contract|agreement|log ?in|portal|password|client files)\b/.test(
        question,
      )
    ) {
      return "Open the [client workspace](/client-portal.html) to check agreements, invoices, project files and messages. If you need access restored, use your work email to [contact the studio](/contact.html).";
    }
    if (
      /\b(price|pricing|cost|quote|budget|estimate|how much|inr)\b/.test(
        question,
      )
    ) {
      if (/\b(ai|agentic|agents?|automation|automate|llm)\b/.test(scope)) {
        return "AI integrations and agents need a custom quote based on your tools, data and review requirements. Share your workflow in the [project brief](/contact.html?service=ai-automation#project-brief).";
      }
      const range = /\b(saas|mvp|dashboard|web app)\b/.test(scope)
        ? "For a SaaS project, the foundation range is ₹42,000–₹1,05,000."
        : /\b(ecommerce|e-commerce|shop|store|checkout)\b/.test(scope)
          ? "An e-commerce foundation starts at ₹31,500–₹56,000."
          : /\b(seo|growth retainer|search)\b/.test(scope)
            ? "A growth and SEO retainer starts at ₹10,500–₹21,000 a month."
            : "A website foundation starts at ₹14,000–₹24,500.";
      return (
        range +
        " Use the [project estimator](/pricing.html#estimator) to adjust scope and timing. Which features have to be ready for launch?"
      );
    }
    if (
      /\b(timeline|timing|how long|deadline|launch window)\b/.test(question)
    ) {
      return "The [project estimator](/pricing.html#estimator) models a standard window of 1–2 months, with priority and flexible options. The actual timeline depends on scope, content and integrations. What date are you working toward?";
    }
    if (
      /\b(lead intelligence|swiss|astraquote|dossiers|canton)\b/.test(question)
    ) {
      return "[AstraQuote](/astraquote/) is the Swiss trade lead explorer. You can search company records, filter by canton, fit score or company size, and export the matching records.";
    }
    if (
      /\b(automation|automate|artificial intelligence|ai|agentic|agents?|assistant|workflow)\b/.test(
        question,
      )
    ) {
      if (/\b(agentic|agents?)\b/.test(question)) {
        return "An AI agent can use approved tools to complete a workflow, with people reviewing sensitive decisions. Explore [agentic AI](/agentic-ai.html) or [describe your project](/contact.html?service=agentic-ai#project-brief). What task should the agent handle?";
      }
      return "Pick one recurring task with a clear input and output. Map the tools and where people review the result. Explore [AI automation](/ai-automation.html) or describe the task in a [project brief](/contact.html?service=ai-automation#project-brief).";
    }
    if (
      /\b(projects?|work|example|portfolio|built|shipped|case stud)/.test(
        question,
      )
    ) {
      return "Explore DevisBat for quotes and invoicing, ReachForever for the agency website, Evolnex Relay for support routing, Astra AI for the AI workspace, AstraQuote for lead intelligence, or Titan Rail for an interactive systems launch. The [project archive](/case-studies.html) links to their live sites and workspaces.";
    }
    if (
      /\b(audit|conversion|seo|traffic|growth|performance|improve)\b/.test(
        question,
      )
    ) {
      return "Start with the [growth audit](/#audit). It uses your business type, revenue, bottleneck and goal to suggest a first experiment. If you want someone to look at the actual website, you can request a free review on that page.";
    }
    if (/\b(job|career|hiring|apply|role)\b/.test(question)) {
      return "See available roles and the application form on [Careers](/careers.html#roles). Include a project you can discuss in detail.";
    }
    return "I can help scope a website, SaaS product, mobile app or AI workflow. Browse [services](/services.html), or tell me what you want to build and what is slowing you down today.";
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const question = input.value.trim();
    if (!question || pending.has(active)) return;
    mergeSaved();
    if (!active) active = openThread().id;
    const id = active;
    const thread = addMessage(id, "user", question);
    if (!thread) return;
    input.value = "";
    pending.add(id);
    render();
    const messages = thread.messages
      .slice(-10)
      .map(({ role, content }) => ({ role, content: content.slice(0, 2000) }));
    try {
      const production = ["evolnex.digital", "www.evolnex.digital"].includes(
        location.hostname,
      );
      const endpoint = production
        ? "https://evolnex-studio-api.vercel.app/api/studio-astra"
        : "/api/studio-astra";
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages }),
        signal: AbortSignal.timeout(18500),
      });
      if (!response.ok) throw new Error("Live answer unavailable.");
      const result = await response.json();
      if (typeof result.reply !== "string" || !result.reply.trim())
        throw new Error("Empty reply.");
      live = true;
      addMessage(id, "assistant", result.reply.trim());
    } catch {
      live = false;
      addMessage(id, "assistant", studioGuide(messages), true);
    } finally {
      pending.delete(id);
      render();
      if (active === id && panel.open) input.focus({ preventScroll: true });
    }
  });

  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      form.requestSubmit();
    }
  });
  panel.querySelectorAll("[data-ask]").forEach((button) =>
    button.addEventListener("click", () => {
      input.value = button.dataset.ask;
      form.requestSubmit();
    }),
  );
  panel.querySelector(".astra-new").addEventListener("click", () => {
    active = "";
    input.value = "";
    persist();
    render();
    input.focus();
  });
  historyMenu.addEventListener("change", () => {
    active = historyMenu.value;
    input.value = "";
    persist();
    render();
  });
  panel.querySelector(".astra-transfer").addEventListener("click", (event) => {
    transfer.hidden = !transfer.hidden;
    event.currentTarget.setAttribute("aria-expanded", String(!transfer.hidden));
  });
  panel.querySelector("#astra-export").addEventListener("click", () => {
    mergeSaved();
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(database, null, 2)], {
        type: "application/json",
      }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "Evolnex-Astra-chats.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  panel
    .querySelector("#astra-import")
    .addEventListener("click", () => importFile.click());
  importFile.addEventListener("change", async () => {
    const file = importFile.files[0];
    if (!file) return;
    try {
      if (file.size > 8_000_000) throw new Error();
      const raw = JSON.parse(await file.text());
      const incoming = Array.isArray(raw)
        ? [{ title: "Imported conversation", messages: cleanMessages(raw) }]
        : cleanDatabase(raw).threads;
      const valid = incoming.filter((thread) => thread.messages.length);
      if (!valid.length) throw new Error();
      mergeSaved();
      for (const thread of valid.reverse())
        active = openThread(thread.title, thread.messages).id;
      persist();
      render();
      status.textContent =
        valid.length === 1
          ? "Conversation imported."
          : "Conversations imported.";
    } catch {
      status.textContent = "This file doesn’t contain readable Astra chats.";
    } finally {
      importFile.value = "";
    }
  });

  database = cleanDatabase(read(savedStorage, storeKey));
  const importedOriginal = migrate(
    savedStorage,
    "astra_v8_memory",
    "Previous Evolnex chat",
  );
  const importedPreview = migrate(
    tabStorage,
    "studio-astra",
    "Previous preview chat",
  );
  const remembered = read(tabStorage, activeKey);
  active =
    typeof remembered === "string" &&
    (!remembered || database.threads.some((thread) => thread.id === remembered))
      ? remembered
      : database.threads[0]?.id || "";
  if ((importedOriginal || importedPreview) && !active)
    active = database.threads[0]?.id || "";
  if (importedOriginal || importedPreview) persist();
  addEventListener("storage", (event) => {
    if (event.key === storeKey) {
      mergeSaved();
      render();
    }
  });
  render();
})();
