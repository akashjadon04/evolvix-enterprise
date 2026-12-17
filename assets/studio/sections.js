(() => {
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

  for (const stage of document.querySelectorAll("[data-proof-stage]")) {
    const controls = [...stage.querySelectorAll("details[data-proof-image]")];
    const image = stage.querySelector(".proof-image");
    const caption = stage.querySelector(".proof-caption");
    const mobileProof = document.createElement("figure");
    const mobileImage = document.createElement("img");
    const mobileCaption = document.createElement("figcaption");
    mobileProof.className = "proof-mobile";
    mobileImage.loading = "lazy";
    mobileImage.decoding = "async";
    mobileProof.append(mobileImage, mobileCaption);
    stage.classList.add("has-mobile-proofs");
    let selection = controls.find(
      (detail) => detail.dataset.proofImage === image.getAttribute("src"),
    );
    let animation;

    function choose(detail) {
      mobileImage.src = detail.dataset.proofImage;
      mobileImage.alt = detail.dataset.proofAlt;
      mobileCaption.textContent = detail.dataset.proofCaption;
      detail.append(mobileProof);
      if (selection === detail) return;
      selection = detail;
      const next = new Image();
      next.onload = () => {
        if (selection !== detail) return;
        image.src = next.src;
        image.alt = detail.dataset.proofAlt;
        caption.textContent = detail.dataset.proofCaption;
        animation?.cancel();
        if (!reducedMotion.matches) {
          animation = image.animate(
            [
              {
                transform: "translateY(8%) rotate(-2.5deg) scale(1.055)",
                opacity: 0.4,
              },
              { transform: "none", opacity: 1 },
            ],
            { duration: 530, easing: "cubic-bezier(.18,.75,.23,1)" },
          );
        }
      };
      next.src = detail.dataset.proofImage;
    }

    for (const detail of controls) {
      detail.addEventListener("toggle", () => {
        if (detail.open) choose(detail);
      });
    }
    const initial = stage.querySelector("details[data-proof-image][open]");
    if (initial) choose(initial);
  }

  for (const role of document.querySelectorAll("[data-apply-role]")) {
    role.addEventListener("click", () => {
      const input = document.querySelector(
        "form[data-send='Career application'] select[name='role']",
      );
      input.value = role.dataset.applyRole;
    });
  }
})();
