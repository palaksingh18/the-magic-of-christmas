/* Christmas Star Catcher: 30 seconds, keyboard, buttons and drag controls. */
document.addEventListener("DOMContentLoaded", () => {
  const { $ } = App;
  const canvas = $("#game");
  const context = canvas.getContext("2d");
  const { width, height } = canvas;
  const DURATION = 30;
  const held = { left: false, right: false };
  let basket = width / 2;
  let stars = [];
  let flakes = [];
  let score = 0;
  let running = false;
  let frameId, startTime, previousTime, spawnIn;

  function draw() {
    context.clearRect(0, 0, width, height);
    context.fillStyle = "rgba(255,255,255,.45)";
    flakes.forEach((f) => { context.beginPath(); context.arc(f.x, f.y, 2.5, 0, Math.PI * 2); context.fill(); });
    context.font = "40px serif";
    context.textAlign = "center";
    context.fillStyle = "#ffd978";
    context.shadowColor = "#ffd978";
    context.shadowBlur = 14;
    stars.forEach((s) => context.fillText("★", s.x, s.y));
    context.shadowBlur = 0;
    context.fillStyle = "#F8F5EC";
    context.fillRect(0, height - 16, width, 16);
    context.fillStyle = "#B84D4C"; // Santa's sack
    context.beginPath();
    context.moveTo(basket - 52, height - 70);
    context.quadraticCurveTo(basket - 66, height - 12, basket, height - 12);
    context.quadraticCurveTo(basket + 66, height - 12, basket + 52, height - 70);
    context.fill();
    context.fillStyle = "#F4D49A";
    context.fillRect(basket - 56, height - 76, 112, 12);
  }

  function finish() {
    running = false;
    cancelAnimationFrame(frameId);
    held.left = held.right = false;
    const praise = score >= 25 ? "Superstar! The sky is impressed." : score >= 12 ? "Wonderful catching!" : "A lovely start. Try once more!";
    $("#game-result").textContent = `Time's up! You caught ${score} star${score === 1 ? "" : "s"}. ${praise}`;
    $("#game-start").textContent = "Play Again";
    $("#game-overlay").hidden = false;
    $("#game-start").focus({ preventScroll: true });
    Sound.play("win");
  }

  function frame(time) {
    const delta = Math.min((time - previousTime) / 1000, 0.05);
    previousTime = time;
    const remaining = Math.max(0, DURATION - (time - startTime) / 1000);
    $("#time").textContent = Math.ceil(remaining);
    basket += (held.right - held.left) * 460 * delta;
    basket = Math.max(56, Math.min(width - 56, basket));
    spawnIn -= delta;
    if (spawnIn <= 0) {
      stars.push({ x: 30 + Math.random() * (width - 60), y: -10, speed: 150 + Math.random() * 90 });
      flakes.push({ x: Math.random() * width, y: 0 });
      spawnIn = 0.6;
    }
    stars = stars.filter((s) => {
      s.y += s.speed * delta;
      if (s.y > height - 76 && s.y < height - 30 && Math.abs(s.x - basket) < 66) {
        score += 1;
        $("#score").textContent = score;
        Sound.play("star");
        return false;
      }
      return s.y < height + 30;
    });
    flakes = flakes.filter((f) => { f.y += 70 * delta; return f.y < height; });
    draw();
    if (remaining <= 0) finish();
    else frameId = requestAnimationFrame(frame);
  }

  function start() {
    cancelAnimationFrame(frameId);
    score = 0; stars = []; flakes = []; spawnIn = 0; basket = width / 2; running = true;
    $("#score").textContent = "0";
    $("#time").textContent = DURATION;
    $("#game-overlay").hidden = true;
    $(".game-wrap").scrollIntoView({ block: "center" });
    startTime = previousTime = performance.now();
    frameId = requestAnimationFrame(frame);
  }

  function stop() {
    if (!running) return;
    running = false;
    cancelAnimationFrame(frameId);
    held.left = held.right = false;
    $("#game-result").textContent = "Game stopped. Ready for another round?";
    $("#game-start").textContent = "Start Game";
    $("#game-overlay").hidden = false;
  }

  const KEYS = { ArrowLeft: "left", a: "left", A: "left", ArrowRight: "right", d: "right", D: "right" };
  const setKey = (event, down) => {
    const side = KEYS[event.key];
    if (!side || !running) return;
    event.preventDefault();
    held[side] = down;
  };
  document.addEventListener("keydown", (event) => setKey(event, true));
  document.addEventListener("keyup", (event) => setKey(event, false));
  ["left", "right"].forEach((side) => {
    const button = $(`#${side}`);
    button.addEventListener("pointerdown", () => { held[side] = true; });
    ["pointerup", "pointerleave", "pointercancel"].forEach((type) => button.addEventListener(type, () => { held[side] = false; }));
    button.addEventListener("click", (event) => { // keyboard activation
      if (event.detail === 0) basket = Math.max(56, Math.min(width - 56, basket + (side === "left" ? -50 : 50)));
    });
    button.addEventListener("contextmenu", (event) => event.preventDefault());
  });
  const drag = (event) => {
    if (!running) return;
    const box = canvas.getBoundingClientRect();
    basket = ((event.clientX - box.left) / box.width) * width;
  };
  canvas.addEventListener("pointerdown", drag);
  canvas.addEventListener("pointermove", drag);
  $("#game-start").addEventListener("click", start);
  document.addEventListener("screen", stop);
  document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); });
  draw();
});
