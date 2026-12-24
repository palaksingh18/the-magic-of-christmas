/* Shared helpers, hash router, entrance, personalisation and snowfall. */
const App = (() => {
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pick = (list, previous) => {
    const options = list.length > 1 ? list.filter((item) => item !== previous) : list;
    return options[Math.floor(Math.random() * options.length)];
  };
  const getName = () => Sound.store.get("name") || "";

  let toastTimer;
  function toast(message) {
    const element = $("#toast");
    element.textContent = message;
    element.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => element.classList.remove("show"), 2600);
  }

  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback for non-secure origins, e.g. testing on a phone over LAN.
      const area = Object.assign(document.createElement("textarea"), { value: text });
      document.body.append(area);
      area.select();
      const done = document.execCommand("copy");
      area.remove();
      if (!done) return toast("Copy was blocked by your browser.");
    }
    toast("Copied ✨");
  }

  async function post(url, body) {
    const response = await fetch(url, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body), signal: AbortSignal.timeout(6000),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw Object.assign(new Error(data.error || "Request failed"), { status: response.status });
    return data;
  }

  function download(canvas, filename) {
    canvas.toBlob((blob) => {
      if (!blob) return toast("The image could not be created.");
      const link = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: filename });
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
      toast("Saved as PNG 🎄");
    }, "image/png");
  }

  function burst(element, count = 18) {
    if (reducedMotion) return;
    const box = element.getBoundingClientRect();
    for (let i = 0; i < count; i += 1) {
      const spark = document.createElement("span");
      spark.className = "spark";
      spark.textContent = i % 3 ? "✦" : "❄";
      spark.style.left = `${box.left + box.width / 2}px`;
      spark.style.top = `${box.top + box.height / 2}px`;
      const angle = (i / count) * Math.PI * 2;
      const distance = 70 + Math.random() * 80;
      spark.style.setProperty("--x", `${Math.cos(angle) * distance}px`);
      spark.style.setProperty("--y", `${Math.sin(angle) * distance}px`);
      document.body.append(spark);
      setTimeout(() => spark.remove(), 950);
    }
  }

  /* Router: every screen is a section whose id matches the URL hash. */
  function route(moveFocus = true) {
    const wanted = location.hash.slice(1) || "entrance";
    const screen = document.getElementById(wanted)?.classList.contains("screen") ? wanted : "entrance";
    $$(".screen").forEach((section) => section.classList.toggle("active", section.id === screen));
    $("#entrance").classList.remove("leaving");
    const navKey = { welcome: "entrance", workshop: "village", bakery: "village", forest: "village", square: "village" }[screen] || screen;
    $$("#nav a").forEach((link) => {
      if (link.hash === `#${navKey}`) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
    const name = getName();
    $$(".visitor-comma").forEach((span) => { span.textContent = name ? `, ${name}` : ""; });
    window.scrollTo(0, 0);
    if (moveFocus) document.getElementById(`t-${screen}`).focus({ preventScroll: true });
    document.dispatchEvent(new CustomEvent("screen", { detail: screen }));
  }

  function greet(name) {
    const speech = $("#welcome-speech");
    speech.textContent = name
      ? `Well, hello, ${name}! I've been waiting for you! There are so many magical things to discover.`
      : "Hello, friend! I've been waiting for you! There are so many magical things to discover.";
    speech.classList.add("pop");
    $("#name-form").hidden = true;
    $("#to-village").hidden = false;
    const elf = $("#welcome-elf");
    elf.classList.remove("hop");
    void elf.offsetWidth; // restart the jump
    elf.classList.add("hop");
    Sound.play("wish");
    $("#to-village").focus();
  }

  function initEntrance() {
    $("#enter").addEventListener("click", () => {
      Sound.play("enter");
      $("#entrance").classList.add("leaving");
      setTimeout(() => { location.hash = "welcome"; }, reducedMotion ? 0 : 1100);
    });
    $("#name-form").addEventListener("submit", (event) => {
      event.preventDefault();
      const name = $("#name").value.replace(/\s+/g, " ").trim().slice(0, 40);
      if (!name) {
        $("#name-error").textContent = "Lumi would love a name! Type one, or choose Skip.";
        $("#name").focus();
        return;
      }
      Sound.store.set("name", name);
      $("#name-error").textContent = "";
      greet(name);
    });
    $("#skip").addEventListener("click", () => { Sound.store.set("name", ""); greet(""); });
    document.addEventListener("screen", ({ detail }) => {
      if (detail !== "welcome") return;
      $("#name-form").hidden = false;
      $("#to-village").hidden = true;
      $("#name").value = getName();
      $("#welcome-speech").textContent = "Hello, little wanderer! Welcome to our Christmas village!";
    });
    if (!reducedMotion) {
      $("#entrance").addEventListener("pointermove", (event) => {
        if (event.pointerType !== "mouse") return;
        const x = event.clientX / window.innerWidth - 0.5;
        const y = event.clientY / window.innerHeight - 0.5;
        $$("#entrance .layer").forEach((layer) => {
          const depth = Number(layer.dataset.depth);
          layer.style.transform = `translate(${-x * depth}px, ${-y * depth * 0.4}px)`;
        });
      });
    }
  }

  function initSky() {
    const sky = $("#sky");
    for (let i = 0; i < 220; i += 1) {
      const star = document.createElement("i");
      star.style.cssText = `left:${Math.random() * 100}%;top:${Math.random() * 75}%;animation-delay:${Math.random() * 3}s;opacity:${0.4 + Math.random() * 0.6}`;
      sky.append(star);
    }
    if (reducedMotion) return;
    const canvas = $("#snow");
    const context = canvas.getContext("2d");
    const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
    resize();
    window.addEventListener("resize", resize);
    // Snowflakes plus a few golden sparkles; fewer on small screens.
    const flakes = Array.from({ length: window.innerWidth < 700 ? 55 : 110 }, (_, i) => ({
      x: Math.random(), y: Math.random(), r: 1 + Math.random() * 2.2, gold: i % 9 === 0, phase: Math.random() * 6,
    }));
    (function frame(time) {
      context.clearRect(0, 0, canvas.width, canvas.height);
      flakes.forEach((flake) => {
        flake.y += (flake.gold ? -0.0003 : 0.0004 * flake.r);
        if (flake.y > 1) flake.y = 0;
        if (flake.y < 0) flake.y = 1;
        context.fillStyle = flake.gold ? "rgba(244,212,154,.9)" : "rgba(248,245,236,.75)";
        context.beginPath();
        context.arc(flake.x * canvas.width + Math.sin(time / 1500 + flake.phase) * 14, flake.y * canvas.height, flake.r, 0, Math.PI * 2);
        context.fill();
      });
      requestAnimationFrame(frame);
    })(0);
  }

  document.addEventListener("DOMContentLoaded", () => {
    initSky();
    initEntrance();
    window.addEventListener("hashchange", () => { route(); Sound.play("enter"); });
    // Run after every other module has subscribed to the "screen" event.
    setTimeout(() => route(false), 0);
  });

  return { $, $$, pick, getName, toast, copy, post, download, burst, reducedMotion };
})();
