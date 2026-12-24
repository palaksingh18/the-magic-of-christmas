/* Greeting cards: the preview canvas is exactly what gets downloaded. */
document.addEventListener("DOMContentLoaded", () => {
  const { $ } = App;
  const form = $("#greet-form");
  const canvas = $("#card");
  const context = canvas.getContext("2d");
  const TITLE = '"Playfair Display", Georgia, serif';
  const BODY = '"DM Sans", system-ui, sans-serif';
  const DESIGNS = {
    classic: { bg: ["#963F46", "#6d2830"], ink: "#FFF8ED", accent: "#F4D49A", art: "🎄" },
    winter: { bg: ["#e9f3f8", "#C8DDE8"], ink: "#142B3D", accent: "#315B50", art: "⛄" },
    characters: { bg: ["#FFF8ED", "#f6dfc4"], ink: "#203E55", accent: "#B84D4C", art: "elf" },
    midnight: { bg: ["#0c1d2c", "#2a4563"], ink: "#F8F5EC", accent: "#F4D49A", art: "🌙" },
    gingerbread: { bg: ["#a5673a", "#7b4526"], ink: "#FFF8ED", accent: "#ffd9a0", art: "cookie" },
  };
  let card = null;
  let dirty = false;

  function circle(x, y, r, color) {
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, r, 0, Math.PI * 2);
    context.fill();
  }

  // Little elf / gingerbread faces drawn on canvas for the character designs.
  function face(x, y, kind) {
    const elf = kind === "elf";
    if (elf) {
      context.fillStyle = "#f6c9a6";
      [-1, 1].forEach((s) => { context.beginPath(); context.moveTo(x + s * 75, y - 15); context.lineTo(x + s * 150, y - 45); context.lineTo(x + s * 70, y + 35); context.fill(); });
    }
    circle(x, y, 90, elf ? "#f6c9a6" : "#d99a5b");
    [-32, 32].forEach((dx) => { circle(x + dx, y, 11, "#142B3D"); circle(x + dx + 4, y - 4, 4, "#fff"); circle(x + dx * 1.6, y + 30, 13, "#e8736f88"); });
    context.strokeStyle = elf ? "#7a2e35" : "#FFF8ED";
    context.lineWidth = 8;
    context.lineCap = "round";
    context.beginPath(); context.arc(x, y + 25, 30, 0.3, Math.PI - 0.3); context.stroke();
    if (elf) {
      context.fillStyle = "#B84D4C";
      context.beginPath(); context.moveTo(x - 92, y - 35); context.quadraticCurveTo(x + 10, y - 200, x + 130, y - 70); context.lineTo(x + 90, y - 35); context.fill();
      context.fillStyle = "#315B50"; context.fillRect(x - 95, y - 55, 190, 24);
      circle(x + 130, y - 68, 16, "#F4D49A");
    } else {
      context.strokeStyle = "#FFF8ED";
      context.beginPath(); context.moveTo(x - 60, y - 55);
      for (let i = 0; i < 4; i += 1) context.quadraticCurveTo(x - 45 + i * 30, y - 80, x - 30 + i * 30, y - 55);
      context.stroke();
    }
  }

  function wrap(text, maxWidth) {
    const lines = [];
    let line = "";
    text.split(" ").forEach((word) => {
      const next = line ? `${line} ${word}` : word;
      if (context.measureText(next).width > maxWidth && line) { lines.push(line); line = word; }
      else line = next;
    });
    lines.push(line);
    return lines;
  }

  function fitted(text, y, size, font, color) {
    context.fillStyle = color;
    do { context.font = `${font.style} ${size}px ${font.family}`; size -= 2; }
    while (context.measureText(text).width > 880 && size > 24);
    context.fillText(text, 540, y);
  }

  function paint() {
    const design = DESIGNS[card.design];
    const gradient = context.createLinearGradient(0, 0, 0, 1350);
    gradient.addColorStop(0, design.bg[0]);
    gradient.addColorStop(1, design.bg[1]);
    context.fillStyle = gradient;
    context.fillRect(0, 0, 1080, 1350);
    context.strokeStyle = design.accent;
    context.lineWidth = 8; context.strokeRect(36, 36, 1008, 1278);
    context.lineWidth = 2; context.strokeRect(56, 56, 968, 1238);
    context.textAlign = "center";
    context.fillStyle = design.accent;
    context.globalAlpha = 0.55;
    for (let i = 0; i < 46; i += 1) { // decorations stay near the edges, away from text
      const x = i % 2 ? 80 + ((i * 53) % 110) : 1000 - ((i * 37) % 110);
      const row = Math.floor(i / 2); // evenly spaced rows with a little jitter
      context.font = `${18 + (i % 4) * 7}px serif`;
      context.fillText(row % 3 ? "❄" : "✦", x, 110 + row * 50 + ((i * 17) % 23));
    }
    context.globalAlpha = 1;
    if (design.art === "elf" || design.art === "cookie") face(540, 275, design.art);
    else { context.font = "190px serif"; context.fillText(design.art, 540, 340); }
    fitted("Merry Christmas", 500, 100, { style: "800", family: TITLE }, design.accent);
    fitted(`Dear ${card.recipient},`, 610, 56, { style: "600", family: TITLE }, design.ink);
    context.font = `italic 500 48px ${TITLE}`;
    context.fillStyle = design.ink;
    wrap(card.message, 800).forEach((line, i) => context.fillText(line, 540, 715 + i * 70));
    fitted(card.signoff, 1150, 36, { style: "500", family: BODY }, design.ink);
    fitted(card.sender, 1220, 58, { style: "italic 600", family: TITLE }, design.accent);
  }

  form.addEventListener("input", () => { dirty = true; });
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    data.recipient = data.recipient.trim();
    data.sender = data.sender.trim();
    const error = $("#greet-error");
    if (!data.recipient || !data.sender) {
      error.textContent = "Please add both the recipient's name and your name.";
      form.elements[data.recipient ? "sender" : "recipient"].focus();
      return;
    }
    error.textContent = "";
    const button = $("#create-card");
    button.disabled = true;
    button.classList.add("loading");
    try {
      card = await App.post("/api/greeting", data);
      card.signoff = ["family", "friends", "love"].includes(data.category) ? "With love," : "Warm wishes,";
      // Make sure web fonts are ready before drawing (falls back if offline).
      await Promise.allSettled([`800 60px ${TITLE}`, `italic 500 48px ${TITLE}`, `500 36px ${BODY}`].map((f) => document.fonts.load(f)));
      paint();
      canvas.setAttribute("aria-label", `Christmas card. Dear ${card.recipient}, ${card.message} ${card.signoff} ${card.sender}`);
      $("#card-empty").hidden = true;
      $("#card-result").hidden = false;
      canvas.classList.remove("reveal");
      void canvas.offsetWidth;
      canvas.classList.add("reveal");
      canvas.scrollIntoView({ behavior: App.reducedMotion ? "auto" : "smooth", block: "nearest" });
      dirty = true;
      Sound.play("card");
    } catch (problem) {
      error.textContent = problem.status ? problem.message : "The card workshop can't be reached. Please try again.";
    }
    button.disabled = false;
    button.classList.remove("loading");
  });
  $("#card-download").addEventListener("click", () => { App.download(canvas, "christmas-card.png"); dirty = false; });
  $("#card-copy").addEventListener("click", () => App.copy(`Dear ${card.recipient},\n\n${card.message}\n\n${card.signoff}\n${card.sender}`));
  $("#card-new").addEventListener("click", () => {
    form.reset();
    card = null;
    dirty = false;
    $("#card-result").hidden = true;
    $("#card-empty").hidden = false;
    $("#to").focus();
  });
  document.addEventListener("screen", ({ detail }) => {
    const sender = $("#from");
    if (detail === "greetings" && !sender.value) sender.value = App.getName();
  });
  // In-app navigation keeps the form; only warn when leaving the website.
  window.addEventListener("beforeunload", (event) => {
    if (dirty && ($("#to").value || card)) event.preventDefault();
  });
});
