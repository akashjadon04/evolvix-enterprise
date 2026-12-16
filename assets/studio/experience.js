(() => {
  const hero = document.querySelector(".refraction-hero");
  if (!hero) return;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = matchMedia("(pointer: fine)");
  const journey = document.querySelector(".glass-journey");
  const chapters = [...document.querySelectorAll("[data-case]")];
  const projectImages = [...document.querySelectorAll("[data-stage-image]")];
  const projectIndex = document.querySelector("#case-stage-index");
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
  let pending = false;
  let active = -1;

  function update() {
    pending = false;
    const midpoint = innerHeight * 0.62;
    let selected = 0;
    for (let i = 0; i < chapters.length; i++) {
      if (chapters[i].getBoundingClientRect().top <= midpoint) selected = i;
    }
    if (selected !== active) {
      active = selected;
      projectImages.forEach((image, i) => {
        image.classList.toggle("active", i === active);
        image.setAttribute("aria-hidden", String(i !== active));
      });
      projectIndex.textContent =
        String(active + 1).padStart(2, "0") +
        " / " +
        String(chapters.length).padStart(2, "0");
    }

    if (!motion.matches) {
      const bounds = hero.getBoundingClientRect();
      if (bounds.bottom > 0) {
        const progress = Math.max(0, Math.min(1, -bounds.top / bounds.height));
        hero.style.setProperty(
          "--hero-scroll",
          (progress * 50).toFixed(1) + "px",
        );
        hero.style.setProperty("--hero-zoom", String(1.015 + progress * 0.075));
      }
    }
    if (!motion.matches && journey) {
      const bounds = journey.getBoundingClientRect();
      if (bounds.top < innerHeight && bounds.bottom > 0) {
        const travel = Math.max(1, bounds.height - innerHeight);
        const progress = Math.max(0, Math.min(1, -bounds.top / travel));
        journey.style.setProperty("--zoom", String(1.015 + progress * 0.25));
        journey.style.setProperty(
          "--drift",
          (-34 * progress).toFixed(1) + "px",
        );
      }
    }
  }

  function schedule() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(update);
  }

  hero.addEventListener("pointermove", (event) => {
    if (motion.matches || !finePointer.matches) return;
    const box = hero.getBoundingClientRect();
    hero.style.setProperty(
      "--px",
      (24 * (0.5 - (event.clientX - box.left) / box.width)).toFixed(1) + "px",
    );
    hero.style.setProperty(
      "--py",
      (19 * (0.5 - (event.clientY - box.top) / box.height)).toFixed(1) + "px",
    );
  });
  hero.addEventListener("pointerleave", () => {
    hero.style.removeProperty("--px");
    hero.style.removeProperty("--py");
  });
  addEventListener("scroll", schedule, { passive: true });
  addEventListener("resize", schedule);
  document.fonts.ready.then(schedule);
  update();
})();
