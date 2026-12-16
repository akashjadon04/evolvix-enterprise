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
    function estimate() {
      const { service, scale, time } = priceForm.elements;
      const [low, high] = ranges[service.value],
        rush = time.value === "asap" ? 1.3 : 1;
      const [a, b] = { mvp: [1, 1], growth: [1.5, 1.5], enterprise: [2.5, 3] }[
        scale.value
      ];
      const value = inr(low * a * rush) + " – " + inr(high * b * rush);
      document.querySelector("#estimate").textContent = value;
      const unit =
        service.value === "seo" ? "Monthly retainer" : "One-time project";
      const choices = [service, scale, time]
        .map((el) => el.selectedOptions[0].textContent)
        .join(" · ");
      document.querySelector("#estimate-note").textContent =
        unit + " · Final scope confirmed with the studio.";
      document.querySelector("#brief-link").href =
        "/contact.html?" +
        new URLSearchParams({
          brief: choices + "\nPlanning estimate: " + value + " (" + unit + ").",
        });
    }
    priceForm.addEventListener("change", estimate);
    estimate();
    const input = document.querySelector("#deal-value");
    function annual() {
      const valid = input.value !== "" && input.validity.valid;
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
        f.innerHTML =
          '<label>Name or company<input name="name" autocomplete="name" required></label><label>Work email<input type="email" name="email" autocomplete="email" required></label><label>Phone number<input type="tel" name="phone" autocomplete="tel" required></label><p class="hint">Your answers and contact details will be shared with the studio.</p><button class="button" type="submit">Generate report ↗</button>';
        for (const [key, val] of Object.entries(contact))
          f.elements[key].value = val;
        f.oninput = () => {
          contact = Object.fromEntries(new FormData(f));
        };
        f.onsubmit = (e) => {
          e.preventDefault();
          contact = Object.fromEntries(new FormData(f));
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
      }
      retry.onclick = deliver;
      deliver();
    }
    render();
  }
  const playbook = document.querySelector("#playbook-form");
  if (playbook)
    playbook.onsubmit = async (e) => {
      e.preventDefault();
      const button = playbook.querySelector("button"),
        status = playbook.querySelector("[role=status]");
      button.disabled = true;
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
      try {
        await pdf(
          "Digital growth playbook",
          sections,
          "Evolnex_Growth_Playbook",
        );
        status.textContent = "Playbook downloaded.";
        await window.Evolnex.sendMail({
          email: playbook.elements.email.value,
          _subject: "Growth playbook request",
        });
      } catch {
        status.textContent =
          "The download or studio delivery could not finish. Please try again.";
      } finally {
        button.disabled = false;
      }
    };
})();
