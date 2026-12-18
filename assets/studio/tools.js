(() => {
  const priceForm = document.querySelector("#estimate-form");
  const inr = (n) => "₹" + Math.round(n).toLocaleString("en-IN");
  if (priceForm) {
    const ranges = {
      site: [14000, 24500],
      saas: [42000, 105000],
      ecom: [31500, 56000],
      seo: [10500, 21000],
    };
    const scopeFactors = {
      mvp: [1, 1],
      growth: [1.5, 1.5],
      enterprise: [2.5, 3],
    };
    const priorityFactor = 1.3;
    const highestEstimate =
      Math.max(...Object.values(ranges).map(([, high]) => high)) *
      scopeFactors.enterprise[1] *
      priorityFactor;
    const requestForm = document.querySelector("#estimate-request form");
    const scopeMeter = document.querySelector(".estimate-scope-meter");
    const selectedType = new URLSearchParams(location.search).get("type");
    if (
      Object.hasOwn(ranges, selectedType) ||
      ["ai", "app"].includes(selectedType)
    )
      priceForm.elements.service.value = selectedType;
    function estimate() {
      const { service, scale, time } = priceForm.elements;
      const range = ranges[service.value];
      let value = "Custom quote";
      if (scopeMeter)
        scopeMeter.style.visibility = range ? "visible" : "hidden";
      if (range) {
        const [low, high] = range;
        const rush = time.value === "asap" ? priorityFactor : 1;
        const [a, b] = scopeFactors[scale.value];
        const minimum = low * a * rush;
        const maximum = high * b * rush;
        value = inr(minimum) + " – " + inr(maximum);
        scopeMeter?.style.setProperty(
          "--range-start",
          (minimum / highestEstimate) * 100 + "%",
        );
        scopeMeter?.style.setProperty(
          "--range-width",
          ((maximum - minimum) / highestEstimate) * 100 + "%",
        );
      }
      document.querySelector("#estimate").textContent = value;
      const unit =
        service.value === "seo" ? "Monthly retainer" : "One-time project";
      const choices = [service, scale, time]
        .map((el) => el.selectedOptions[0].textContent)
        .join(" · ");
      if (requestForm) {
        for (const [field, current] of Object.entries({
          project_type: service.selectedOptions[0].textContent,
          project_scale: scale.selectedOptions[0].textContent,
          timeline: time.selectedOptions[0].textContent,
          estimate: value,
          billing: unit,
        })) {
          requestForm.elements[field].defaultValue = current;
        }
        document.querySelector("#request-range").textContent = value;
        document.querySelector("#request-summary").textContent =
          choices + " · " + unit;
      }
      document.querySelector("#estimate-note").textContent = range
        ? unit + " · Final scope confirmed with the studio."
        : "Pricing depends on integrations, platforms, and delivery scope. Discuss your brief with the studio.";
      document.querySelector("#brief-link").href =
        "/contact.html?" +
        new URLSearchParams({
          brief: choices + "\nPlanning estimate: " + value + " (" + unit + ").",
        });
    }
    priceForm.addEventListener("change", estimate);
    estimate();
    const input = document.querySelector("#deal-value");
    const revenueChart = document.querySelector(".revenue-sheet");
    function annual() {
      const valid = input.value !== "" && input.validity.valid;
      revenueChart?.style.setProperty(
        "--chart-fill",
        valid && input.valueAsNumber > 0 ? "1" : "0",
      );
      document.querySelector("#annual-revenue").textContent = valid
        ? new Intl.NumberFormat("en-US", {
            style: "currency",
            currency: "USD",
            maximumFractionDigits: 2,
          }).format(input.valueAsNumber * 12)
        : "Enter a deal value of $0 or more";
    }
    input.oninput = annual;
    annual();
  }
  let pdfLib;
  async function pdf(title, sections, name) {
    if (!pdfLib)
      pdfLib = new Promise((resolve, reject) => {
        const s = document.createElement("script");
        s.src = "/assets/studio/vendor/jspdf.umd.min.js";
        s.onload = resolve;
        s.onerror = reject;
        document.head.append(s);
      }).catch((err) => {
        pdfLib = null;
        throw err;
      });
    await pdfLib;
    const doc = new window.jspdf.jsPDF();
    let y = 27;
    function newPage() {
      doc.addPage();
      y = 27;
    }
    doc.setTextColor(43, 62, 49);
    doc.setFontSize(11);
    doc.text("EVOLNEX  /  STUDIO RESOURCES", 18, y);
    y += 18;
    doc.setFontSize(24);
    doc.text(title, 18, y);
    y += 17;
    for (const [heading, body] of sections) {
      doc.setFontSize(11);
      const lines = doc.splitTextToSize(body, 165);
      if (y + 20 + lines.length * 5 > 276) newPage();
      doc.setFont("helvetica", "bold");
      doc.setFontSize(15);
      doc.text(heading, 18, y);
      y += 9;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(11);
      doc.text(lines, 18, y);
      y += lines.length * 5 + 14;
    }
    doc.save(name + ".pdf");
  }
  const audit = document.querySelector("#audit-app");
  if (audit) {
    const questions = [
      [
        "Business type",
        ["SaaS / Tech", "Agency / B2B", "E-commerce", "Local business"],
      ],
      ["Monthly revenue", ["Under $10k", "$10k–$50k", "$50k+"]],
      [
        "Primary bottleneck",
        ["Traffic & leads", "Conversion & UX", "Systems & operations"],
      ],
      [
        "Six-month goal",
        ["Grow revenue", "Automate & scale", "Build brand authority"],
      ],
    ];
    const plans = [
      [
        "Acquisition & search",
        "Identify your highest-intent search queries, build an entry page for each customer need, and track qualified enquiries.",
      ],
      [
        "Conversion & experience",
        "Trace the journey from the first visit to purchase. Test a clearer offer and simplify the step with the most abandonment.",
      ],
      [
        "Workflow automation",
        "Map one recurring manual task, define its inputs and exceptions, then automate a pilot with human review.",
      ],
    ];
    const metrics = [
      "qualified enquiries and closed revenue",
      "hours saved per completed task",
      "qualified branded enquiries",
    ];
    const advice = [
      "Start with activation and trial-to-paid conversion.",
      "Map the journey from enquiry to signed brief.",
      "Review product discovery, checkout completion, and repeat orders.",
      "Measure local searches, calls, and booked visits.",
    ];
    const scopes = [
      "Start with a single measurable pilot.",
      "Run a focused experiment on your highest-volume workflow.",
      "Assign an owner and compare results across segments before expanding.",
    ];
    let step = 0,
      answers = [],
      contact = {};
    function back() {
      const el = document.createElement("button");
      el.className = "audit-back";
      el.textContent = "← Back";
      el.onclick = () => {
        step--;
        render();
      };
      audit.append(el);
    }
    function render() {
      audit.replaceChildren();
      const count = document.createElement("p");
      count.className = "stepcount";
      count.textContent = "GROWTH AUDIT  /  " + (step + 1) + " OF 5";
      audit.append(count);
      const h = document.createElement("h2");
      audit.append(h);
      if (step < questions.length) {
        h.textContent = questions[step][0];
        questions[step][1].forEach((choice, i) => {
          const b = document.createElement("button");
          b.className = "choice";
          b.textContent = choice;
          b.setAttribute("aria-pressed", String(answers[step] === i));
          b.onclick = () => {
            answers[step] = i;
            step++;
            render();
          };
          audit.append(b);
        });
      } else {
        h.textContent = "Prepare your report";
        const f = document.createElement("form");
        f.method = "post";
        f.innerHTML =
          '<div hidden aria-hidden="true"><input name="_honey" tabindex="-1" autocomplete="off"></div><label>Name or company<input name="name" autocomplete="name" maxlength="160" required></label><label>Work email<input type="email" name="email" autocomplete="email" required></label><label>Phone number<input type="tel" name="phone" autocomplete="tel" maxlength="45" required></label><p class="hint">Your answers and contact details will be shared with the studio.</p><button class="button" type="submit">Generate report ↗</button>';
        for (const [key, val] of Object.entries(contact))
          f.elements[key].value = val;
        f.oninput = () => {
          contact = Object.fromEntries(new FormData(f));
        };
        f.onsubmit = (e) => {
          e.preventDefault();
          contact = Object.fromEntries(new FormData(f));
          if (contact._honey) return;
          delete contact._honey;
          report();
        };
        audit.append(f);
      }
      if (step > 0) back();
      if (step > 0) {
        h.tabIndex = -1;
        h.focus({ preventScroll: true });
      }
    }
    function report() {
      const [type, rev, issue, goal] = answers;
      const profile = questions
        .map(([q, opts], i) => q + ": " + opts[answers[i]])
        .join(". ");
      const sections = [
        ["Business profile", profile],
        plans[issue],
        ["First experiment", advice[type] + " " + scopes[rev]],
        [
          "Measure progress",
          "Track " + metrics[goal] + " weekly against a baseline.",
        ],
      ];
      audit.replaceChildren();
      const text = document.createElement("div");
      text.className = "report-copy";
      audit.append(text);
      for (const [title, body] of sections) {
        const h = document.createElement("h3"),
          p = document.createElement("p");
        h.textContent = title;
        p.textContent = body;
        text.append(h, p);
      }
      const download = document.createElement("button");
      download.className = "button";
      download.textContent = "Download report (PDF)";
      audit.append(download);
      download.onclick = () =>
        pdf("Growth strategy report", sections, "Evolnex_Growth_Report").catch(
          () => alert("Could not load the PDF generator. Please retry."),
        );
      const restart = document.createElement("button");
      restart.className = "audit-back";
      restart.textContent = "Start again";
      restart.onclick = () => {
        step = 0;
        answers = [];
        contact = {};
        render();
      };
      audit.append(restart);
      const status = document.createElement("p");
      status.className = "form-status";
      status.setAttribute("role", "status");
      audit.append(status);
      const payload = {
        ...contact,
        business_type: questions[0][1][type],
        revenue: questions[1][1][rev],
        bottleneck: questions[2][1][issue],
        goal: questions[3][1][goal],
      };
      let crmDone = false,
        mailDone = false;
      const retry = document.createElement("button");
      retry.textContent = "Retry delivery";
      retry.hidden = true;
      retry.className = "text-link";
      audit.append(retry);
      async function deliver() {
        if (retry.disabled) return;
        retry.disabled = true;
        restart.disabled = true;
        retry.hidden = true;
        status.textContent = "Sending your answers to the studio…";
        const crm = async () => {
          const res = await fetch(window.Evolnex.api + "/leads", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
            signal: AbortSignal.timeout(18000),
          });
          if (!res.ok) throw Error();
          crmDone = true;
        };
        await Promise.allSettled([
          crmDone ? null : crm(),
          mailDone
            ? null
            : window.Evolnex.sendMail({
                ...payload,
                _subject: "Enterprise growth audit",
              }).then(() => {
                mailDone = true;
              }),
        ]);
        status.textContent =
          mailDone && crmDone
            ? "Your answers have been sent to the studio."
            : "Your report is ready. Studio delivery is incomplete.";
        retry.hidden = mailDone && crmDone;
        retry.disabled = false;
        restart.disabled = false;
      }
      retry.onclick = deliver;
      deliver();
    }
    render();
  }
  const playbook = document.querySelector("#playbook-form");
  if (playbook) {
    const button = playbook.querySelector('[type="submit"]');
    const status = playbook.querySelector("[role=status]");
    const retry = document.querySelector("#retry-playbook-request");
    let pendingEmail = "";
    const notified = new Set();
    const sections = [
      [
        "1 / Establish a baseline",
        "Choose one customer journey. Record the number of people who enter it, complete it, and return. Identify the point where the most people leave.",
      ],
      [
        "2 / Make the offer clear",
        "State who the product serves, the problem it solves, and the action a visitor should take. Validate the wording with actual customer questions.",
      ],
      [
        "3 / Improve the experience",
        "Test the key journey on a phone and with a keyboard. Reduce loading delays, unnecessary form fields, and ambiguity at the point of purchase.",
      ],
      [
        "4 / Automate a repeatable task",
        "Choose a manual task with stable inputs. Build a small pilot, keep a human review step, and measure the time saved against the baseline.",
      ],
      [
        "5 / Review results",
        "Compare qualified leads, activation, revenue, or time saved each week. Expand improvements with measurable results and record the next experiment.",
      ],
    ];
    async function notify(email) {
      if (notified.has(email)) return;
      await window.Evolnex.sendMail({
        email,
        _subject: "Growth playbook request",
      });
      notified.add(email);
    }
    playbook.onsubmit = async (event) => {
      event.preventDefault();
      if (button.disabled || retry.disabled) return;
      const email = playbook.elements.email.value.trim();
      if (playbook.elements._honey.value) return;
      button.disabled = true;
      retry.hidden = true;
      status.dataset.state = "pending";
      status.textContent = "Preparing your PDF…";
      const [download, delivery] = await Promise.allSettled([
        pdf("Digital growth playbook", sections, "Evolnex_Growth_Playbook"),
        notify(email),
      ]);
      const downloaded = download.status === "fulfilled";
      const delivered = delivery.status === "fulfilled";
      pendingEmail = delivered ? "" : email;
      if (downloaded) {
        status.textContent = delivered
          ? "Playbook downloaded."
          : "Playbook downloaded. The studio notification could not be delivered.";
      } else {
        status.textContent = delivered
          ? "Your request was received. Try downloading the PDF again."
          : "The PDF and studio notification could not finish. Please try again.";
      }
      status.dataset.state = downloaded && delivered ? "success" : "error";
      retry.hidden = delivered;
      button.disabled = false;
    };
    retry.onclick = async () => {
      if (!pendingEmail || retry.disabled || button.disabled) return;
      retry.disabled = true;
      status.dataset.state = "pending";
      status.textContent = "Retrying studio delivery…";
      try {
        await notify(pendingEmail);
        pendingEmail = "";
        retry.hidden = true;
        status.dataset.state = "success";
        status.textContent = "The studio received your playbook request.";
      } catch {
        status.dataset.state = "error";
        status.textContent =
          "The studio notification could not be delivered. Please retry.";
      } finally {
        retry.disabled = false;
      }
    };
  }
})();
