(() => {
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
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
    for (const link of openFolio)
      link.href = motion.matches ? "#work" : "#project-file";
    if (motion.matches) {
      geometry = null;
      object.style.removeProperty("transform");
      sequence.removeAttribute("style");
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
