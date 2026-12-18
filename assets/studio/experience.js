(() => {
  const motion = matchMedia(
    "(prefers-reduced-motion: reduce), (max-width: 760px)",
  );
  const systemButtons = [...document.querySelectorAll("[data-system]")];
  for (const button of systemButtons) {
    button.addEventListener("click", () => {
      for (const item of systemButtons) {
        const selected = item === button;
        item.setAttribute("aria-pressed", String(selected));
        document.getElementById(item.dataset.system).hidden = !selected;
      }
    });
  }

  const routingCases = [...document.querySelectorAll("[data-routing-case]")];
  for (const button of routingCases) {
    button.addEventListener("click", () => {
      for (const item of routingCases) {
        item.setAttribute("aria-pressed", String(item === button));
      }
      const { channel, message, decision, reason, routeType } = button.dataset;
      document.querySelector("#routing-channel").textContent = channel;
      document.querySelector("#routing-message").textContent = message;
      document.querySelector("#routing-decision").textContent = decision;
      document.querySelector("#routing-reason").textContent = reason;
      document.querySelector(".routing-receipt").dataset.routeType = routeType;
    });
  }

  for (const print of document.querySelectorAll(".project-print")) {
    const toggle = print.querySelector(".print-toggle");
    const front = print.querySelector(".print-front");
    const back = print.querySelector(".print-back");
    back.hidden = false;
    back.inert = true;
    back.setAttribute("aria-hidden", "true");
    print.classList.add("can-turn");
    toggle.addEventListener("click", () => {
      const turned = print.classList.toggle("is-turned");
      toggle.setAttribute("aria-expanded", String(turned));
      toggle.querySelector("span").textContent = turned
        ? "Show the cover"
        : "Flip the print";
      front.inert = turned;
      front.setAttribute("aria-hidden", String(turned));
      back.inert = !turned;
      back.setAttribute("aria-hidden", String(!turned));
    });
  }

  const sequence = document.querySelector(".folio-sequence");
  if (!sequence) return;
  const stage = sequence.querySelector(".folio-pin");
  const object = sequence.querySelector(".folio-object");
  const startSlot = sequence.querySelector(".folio-start");
  const dockingSlot = sequence.querySelector(".folio-dock");
  const cover = sequence.querySelector(".folio-desk");
  const openFolio = sequence.querySelectorAll("[data-folio-open]");
  const arrival = sequence.querySelector(".folio-arrival");
  const files = [...sequence.querySelectorAll("[data-folio-file]")];
  const mainImage = object.querySelector(".folio-shot");
  const fileStatus = document.querySelector("#folio-file-status");
  const selected = {
    kind: document.querySelector("#folio-project-kind"),
    title: document.querySelector("#folio-project-title"),
    description: document.querySelector("#folio-project-description"),
    link: document.querySelector("#folio-project-link"),
    name: document.querySelector("#folio-plate-name"),
    domain: object.querySelector(".folio-url"),
    caption: document.querySelector("#folio-plate-kind"),
  };
  let openingFile = 0;

  async function chooseFile(button) {
    const ticket = ++openingFile;
    const file = button.dataset;
    if (button.getAttribute("aria-pressed") === "true") return;
    const poster = new Image();
    poster.src = file.image;
    try {
      await poster.decode();
    } catch {
      if (ticket === openingFile)
        fileStatus.textContent =
          "The project preview could not load. Try again.";
      return;
    }
    if (ticket !== openingFile) return;
    for (const tab of files)
      tab.setAttribute("aria-pressed", String(tab === button));
    selected.kind.textContent = file.label;
    selected.title.textContent = file.name + ".";
    selected.description.textContent = file.tagline;
    selected.link.href = file.href;
    selected.link.firstElementChild.textContent = file.action;
    selected.name.textContent = file.name;
    selected.domain.textContent = file.domain;
    selected.caption.textContent = file.label;
    mainImage.src = file.image;
    sequence.style.setProperty("--project-ink", file.ink);
    sequence.style.setProperty("--project-light", file.light);
    sequence.style.setProperty("--project-stock", file.stock);
    if (motion.matches) {
      for (const link of openFolio) link.href = "#" + file.folioFile + "-print";
    }
    const mobileLabel = sequence.querySelector("[data-mobile-project-label]");
    if (mobileLabel) mobileLabel.textContent = "View " + file.name;
    fileStatus.textContent =
      file.name + " selected. Open the folio to see the project.";
    if (!motion.matches) {
      mainImage.getAnimations().forEach((animation) => animation.cancel());
      mainImage.animate(
        [
          { opacity: 0.28, clipPath: "inset(0 0 22% 0)" },
          { opacity: 1, clipPath: "inset(0)" },
        ],
        { duration: 340, easing: "cubic-bezier(.2,.65,.28,1)" },
      );
    }
  }

  for (const button of files)
    button.addEventListener("click", () => chooseFile(button));
  const process = document.querySelector(".process-spread");
  const sheets = [...process.querySelectorAll(".process-sheet")];
  const finePointer = matchMedia("(pointer: fine)");
  let frame = 0;
  let geometry;
  let pointerX = 0;
  let pointerY = 0;

  const clamp = (value) => Math.max(0, Math.min(value, 1));
  function smooth(value, start, end) {
    const t = clamp((value - start) / (end - start));
    return t * t * (3 - 2 * t);
  }
  function lerp(from, to, t) {
    return from + (to - from) * t;
  }
  function atCenter(slot, stageRect) {
    const rect = slot.getBoundingClientRect();
    return {
      x: rect.x - stageRect.x + rect.width / 2,
      y: rect.y - stageRect.y + rect.height / 2,
      width: rect.width,
    };
  }

  function measure() {
    if (motion.matches) return;
    const bounds = stage.getBoundingClientRect();
    geometry = {
      from: atCenter(startSlot, bounds),
      to: atCenter(dockingSlot, bounds),
      distance: Math.max(1, sequence.offsetHeight - stage.offsetHeight),
      stickyTop: parseFloat(getComputedStyle(stage).top) || 0,
    };
    schedule();
  }

  function show(element, visible) {
    if (element.inert === !visible) return;
    element.inert = !visible;
    element.setAttribute("aria-hidden", String(!visible));
  }

  function draw() {
    frame = 0;
    if (motion.matches || !geometry) return;
    const { from, to, distance, stickyTop } = geometry;
    const progress = clamp(
      (stickyTop - sequence.getBoundingClientRect().top) / distance,
    );
    const opening = smooth(progress, 0.045, 0.88);
    const lift = Math.sin(Math.PI * opening);
    const touch = 1 - smooth(progress, 0, 0.29);
    const coverOpacity = 1 - smooth(progress, 0.08, 0.43);
    const arrivalOpacity = smooth(progress, 0.61, 0.92);

    const x = lerp(from.x, to.x, opening) + pointerX * 9 * touch;
    const y =
      lerp(from.y, to.y, opening) -
      lift * Math.min(125, stage.clientHeight * 0.14) +
      pointerY * 8 * touch;
    const pitch = 13 * (1 - opening) - 21 * lift + pointerY * 3 * touch;
    const yaw = -12 * (1 - opening) + 25 * lift + pointerX * 4 * touch;
    const roll = -11 * (1 - opening) + 4 * lift;
    const scale = lerp(1, to.width / from.width, opening) + 0.08 * lift;

    object.style.transform =
      "translate3d(" +
      x +
      "px," +
      y +
      "px,0) translate(-50%,-50%) perspective(1250px) rotateX(" +
      pitch +
      "deg) rotateY(" +
      yaw +
      "deg) rotateZ(" +
      roll +
      "deg) scale(" +
      scale +
      ")";
    sequence.style.setProperty("--ink-fill", smooth(progress, 0.2, 0.68));
    sequence.style.setProperty("--desk-opacity", coverOpacity);
    sequence.style.setProperty(
      "--desk-y",
      -84 * smooth(progress, 0, 0.45) + "px",
    );
    sequence.style.setProperty(
      "--loose-opacity",
      1 - smooth(progress, 0.07, 0.45),
    );
    sequence.style.setProperty(
      "--side-x",
      132 * opening - pointerX * 13 * touch + "px",
    );
    sequence.style.setProperty(
      "--side-y",
      45 * opening - pointerY * 9 * touch + "px",
    );
    sequence.style.setProperty("--arrival-opacity", arrivalOpacity);
    show(cover, coverOpacity > 0.65);
    show(arrival, arrivalOpacity > 0.75);

    const processRect = process.getBoundingClientRect();
    if (processRect.top < innerHeight && processRect.bottom > 0) {
      const amount = smooth(1 - processRect.top / innerHeight, 0.12, 0.7);
      for (const [i, sheet] of sheets.entries()) {
        sheet.style.setProperty(
          "--sheet-y",
          (1 - amount) * (i % 2 ? 52 : 23) + "px",
        );
      }
    }
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  function motionPreference() {
    sequence.classList.toggle("is-moving", !motion.matches);
    const activeFile = files.find(
      (button) => button.getAttribute("aria-pressed") === "true",
    );
    for (const link of openFolio) {
      link.href = motion.matches
        ? "#" + activeFile.dataset.folioFile + "-print"
        : "#project-file";
    }
    if (motion.matches) {
      geometry = null;
      object.style.removeProperty("transform");
      for (const prop of [
        "--ink-fill",
        "--desk-opacity",
        "--desk-y",
        "--loose-opacity",
        "--side-x",
        "--side-y",
        "--arrival-opacity",
      ]) {
        sequence.style.removeProperty(prop);
      }
      show(cover, true);
      show(arrival, false);
    } else {
      measure();
      if (frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
      draw();
    }
  }

  stage.addEventListener("pointermove", (event) => {
    if (motion.matches || !finePointer.matches || event.pointerType === "touch")
      return;
    const box = stage.getBoundingClientRect();
    pointerX = (2 * (event.clientX - box.left)) / box.width - 1;
    pointerY = (2 * (event.clientY - box.top)) / box.height - 1;
    schedule();
  });
  stage.addEventListener("pointerleave", () => {
    pointerX = 0;
    pointerY = 0;
    schedule();
  });
  addEventListener("scroll", schedule, { passive: true });
  new ResizeObserver(measure).observe(stage);
  motion.addEventListener("change", motionPreference);
  motionPreference();
})();
