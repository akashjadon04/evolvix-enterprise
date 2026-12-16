(() => {
  const figure = document.querySelector("#assembly");
  const slider = document.querySelector("#explode");
  // The first frame doubles as a lightweight poster on devices without WebGL.
  function loadScript(path) {
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "/assets/studio/" + path;
      script.onload = resolve;
      script.onerror = reject;
      document.head.append(script);
    });
  }
  async function start() {
    try {
      await loadScript("vendor/three.min.js");
      await loadScript("assembly.js");
      window.mountAssembly(figure, slider);
    } catch {
      slider.disabled = true;
      document.querySelector("#scene-label").textContent = "Assembly study";
    }
  }
  start();
})();
