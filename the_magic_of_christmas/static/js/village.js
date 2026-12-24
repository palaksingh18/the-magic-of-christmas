/* Workshop, bakery, forest, celebration and wish generator. */
document.addEventListener("DOMContentLoaded", () => {
  const { $, $$, pick } = App;

  /* Santa's Workshop */
  const LINES = {
    lumi: ["Welcome to our workshop! We're making happiness one present at a time.", "You arrived just in time. The glue is warm and the bells are shiny!"],
    pip: ["Oops! I accidentally wrapped my own hat!", "Why did the ornament go to school? To get a little brighter!", "I tested all the jingle bells. Twice. Loudly."],
    noel: ["Every gift becomes special when it is given with love.", "Slow stitches make the softest teddy bears.", "A handmade thing remembers the hands that made it."],
  };
  const lastLine = {};
  $$(".talker").forEach((button) => button.addEventListener("click", () => {
    const who = button.dataset.elf;
    lastLine[who] = pick(LINES[who], lastLine[who]);
    const bubble = $("#elf-speech");
    bubble.textContent = `${who[0].toUpperCase()}${who.slice(1)}: “${lastLine[who]}”`;
    bubble.classList.remove("pop");
    void bubble.offsetWidth;
    bubble.classList.add("pop");
    Sound.play("click");
  }));

  const TOYS = [["🧸", "a cuddly teddy bear"], ["🚂", "a little wooden train"], ["🪀", "a shiny yo-yo"], ["🪁", "a starry kite"], ["🎨", "a rainbow paint set"]];
  const STAGES = ["Carving the wood…", "Painting with care…", "Adding a sprinkle of magic…", "Tying the ribbon…"];
  let lastToy;
  $("#make-toy").addEventListener("click", () => {
    const button = $("#make-toy");
    const bar = $("#toy-progress");
    const result = $("#toy-result");
    let percent = 0;
    button.disabled = true;
    bar.hidden = false;
    Sound.play("click");
    const timer = setInterval(() => {
      percent += 4;
      bar.firstElementChild.style.width = `${percent}%`;
      bar.setAttribute("aria-valuenow", percent);
      if (percent < 100) {
        result.textContent = STAGES[Math.floor(percent / 25)];
        return;
      }
      clearInterval(timer);
      lastToy = pick(TOYS, lastToy);
      const icon = Object.assign(document.createElement("span"), { className: "toy", textContent: `🎁${lastToy[0]}` });
      result.replaceChildren(icon, `Hooray! You made ${lastToy[1]}. It's wrapped and ready for the sleigh!`);
      button.disabled = false;
      bar.hidden = true;
      App.burst(result);
      Sound.play("gift");
    }, 110);
  });

  /* Gingerbread Bakery: all shapes use inline SVG attributes so PNG export keeps them. */
  const dots = (points, colors, r) => points.map(([x, y], i) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${colors[i % colors.length]}" stroke="#fff" stroke-width="2"/>`).join("");
  const icing = (color) => `<g fill="none" stroke="${color}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round">
    <path d="M106 44q14-18 29-4t30 0 29 6"/><path d="M62 164l12 32M238 164l-12 32"/><path d="M76 280q16 14 32 2M192 282q16 12 32-2"/></g>`;
  const OPTIONS = {
    icing: { title: "Icing colour", items: { "Snow white": icing("#ffffff"), "Berry red": icing("#d7484c"), "Mint green": icing("#7fd1a8"), "Sky blue": icing("#8ccfee") } },
    decor: { title: "Decorations", items: {
      "Bow tie": '<path d="M150 134l-34-16v32zM150 134l34-16v32z" fill="#B84D4C"/><circle cx="150" cy="134" r="8" fill="#963F46"/>',
      "Santa hat": '<path d="M100 48q40-60 100-10l26-4-20 30q-50-30-106-16z" fill="#B84D4C"/><path d="M100 48q50-20 100 8" stroke="#fff" stroke-width="13" fill="none" stroke-linecap="round"/><circle cx="224" cy="36" r="10" fill="#fff"/>',
      Scarf: '<path d="M110 124q40 26 80 0v18q-40 24-80 0zM172 142l20 46-20 6-14-46z" fill="#315B50"/>' } },
    buttons: { title: "Buttons", items: {
      Gumdrops: dots([[150, 160], [150, 188], [150, 216]], ["#d7484c", "#477C65", "#F4D49A"], 11),
      Chocolate: dots([[150, 160], [150, 188], [150, 216]], ["#4a2a1a"], 10),
      Stars: [172, 202, 232].map((y) => `<text x="150" y="${y}" font-size="30" text-anchor="middle" fill="#F4D49A">★</text>`).join("") } },
    candy: { title: "Candy toppings", items: {
      Sprinkles: [[118,44,20],[172,50,-30],[150,34,70],[124,180,-20],[178,196,40],[118,222,60],[176,156,-50],[70,178,30],[230,176,-10],[100,270,45],[204,268,-45]]
        .map(([x, y, a], i) => `<rect x="${x}" y="${y}" width="14" height="5" rx="2" transform="rotate(${a} ${x} ${y})" fill="${["#ff6b8a", "#fff", "#7fd1ff", "#ffe066"][i % 4]}"/>`).join(""),
      "Candy dots": dots([[108,96],[192,96],[68,180],[232,180],[94,292],[206,292]], ["#ff6b8a", "#7fd1a8", "#8ccfee"], 9),
      "Candy cane": '<path d="M232 240v-74q0-24 22-18" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round"/><path d="M232 240v-74q0-24 22-18" fill="none" stroke="#d7484c" stroke-width="12" stroke-dasharray="10 12"/>' } },
  };
  const cookie = $("#cookie");
  Object.entries(OPTIONS).forEach(([layer, { title, items }]) => {
    const group = document.createElement("fieldset");
    group.innerHTML = `<legend>${title}</legend>`;
    Object.entries(items).forEach(([label, shapes]) => {
      const chip = Object.assign(document.createElement("button"), { type: "button", className: "chip", textContent: label });
      chip.setAttribute("aria-pressed", "false");
      chip.addEventListener("click", () => {
        group.querySelectorAll(".chip").forEach((other) => other.setAttribute("aria-pressed", other === chip));
        cookie.querySelector(`[data-layer="${layer}"]`).innerHTML = shapes;
        const chosen = $$('#cookie-controls [aria-pressed="true"]').length;
        $("#cookie-message").textContent = chosen === 4 ? `Scrumptious${App.getName() ? `, ${App.getName()}` : ""}! That is the jolliest cookie in the village! 🎉` : "";
        $("#cookie-speech").textContent = `Ooh, ${label.toLowerCase()}! Lovely choice.`;
        Sound.play("click");
      });
      group.append(chip);
    });
    $("#cookie-controls").append(group);
  });
  $("#cookie-reset").addEventListener("click", () => {
    cookie.querySelectorAll("[data-layer]").forEach((layer) => { layer.innerHTML = ""; });
    $$("#cookie-controls .chip").forEach((chip) => chip.setAttribute("aria-pressed", "false"));
    $("#cookie-message").textContent = "";
    $("#cookie-speech").textContent = "A fresh cookie, warm from the oven!";
  });
  $("#cookie-save").addEventListener("click", () => {
    const copy = cookie.cloneNode(true);
    copy.setAttribute("width", "900");
    copy.setAttribute("height", "1020");
    const image = new Image();
    image.onload = () => {
      const canvas = Object.assign(document.createElement("canvas"), { width: 900, height: 1020 });
      canvas.getContext("2d").drawImage(image, 0, 0, 900, 1020);
      App.download(canvas, "my-christmas-cookie.png");
    };
    image.onerror = () => App.toast("The cookie image could not be created.");
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
  });

  /* Snowflake Forest: the wish never leaves this page. */
  const REPLIES = ["your wish is now a star. Keep a little hope beside it.", "the forest heard you softly. Good things grow from brave wishes.", "what a beautiful thing to hope for. One small step can bring it closer.", "your snowflake is shining. You deserve gentle, happy days."];
  let lastReply;
  let starCount = 0;
  $("#forest-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const input = $("#forest-wish");
    const wish = input.value.trim();
    if (!wish) {
      $("#forest-error").textContent = "Whisper a wish into the box first.";
      input.focus();
      return;
    }
    $("#forest-error").textContent = "";
    $("#release").disabled = true;
    input.disabled = true;
    Sound.play("wish");
    const flake = Object.assign(document.createElement("span"), { className: "flake", textContent: "❄" });
    $("#forest-sky").append(flake);
    setTimeout(() => {
      flake.remove();
      const star = Object.assign(document.createElement("span"), { className: "wish-star", textContent: "★", title: wish });
      star.style.left = `${8 + ((starCount * 29) % 84)}%`;
      star.style.top = `${6 + ((starCount * 13) % 28)}%`;
      starCount += 1;
      $("#stars-made").append(star);
      lastReply = pick(REPLIES, lastReply);
      $("#forest-message").textContent = `${App.getName() || "Dear dreamer"}, ${lastReply}`;
      $("#another-wish").hidden = false;
    }, App.reducedMotion ? 0 : 2200);
  });
  $("#another-wish").addEventListener("click", () => {
    const input = $("#forest-wish");
    input.disabled = false;
    input.value = "";
    $("#release").disabled = false;
    $("#forest-message").textContent = "";
    $("#another-wish").hidden = true;
    input.focus();
  });

  /* Grand celebration */
  $("#celebrate").addEventListener("click", () => {
    const stage = $(".square-stage");
    const on = stage.classList.toggle("party");
    $("#celebrate").textContent = on ? "Dim the Lights" : "Light Up the Grand Celebration";
    $("#celebrate-message").textContent = on ? `Merry Christmas${App.getName() ? `, ${App.getName()}` : ""}! The whole village is celebrating with you! 🎆` : "";
    if (!on) return;
    Sound.play("win");
    [0, 400, 800].forEach((delay) => setTimeout(() => App.burst(stage, 26), delay));
  });

  /* Wish generator with an offline fallback */
  const FALLBACK = ["May your heart stay warm all winter.", "May a happy surprise find you soon.", "May your days sparkle like fresh snow.", "May you always feel welcome and loved."];
  let previousId = null;
  let lastFallback;
  $("#wish-button").addEventListener("click", async () => {
    const button = $("#wish-button");
    button.disabled = true;
    button.classList.add("loading");
    let text;
    try {
      const data = await App.post("/api/wish", { name: App.getName(), previous: previousId });
      previousId = data.id;
      text = data.wish;
    } catch {
      lastFallback = pick(FALLBACK, lastFallback);
      text = lastFallback;
      App.toast("The wish post is snowed in, so here is one from Lumi's pocket.");
    }
    const line = $("#wish-text");
    line.classList.remove("swap");
    void line.offsetWidth;
    line.textContent = text;
    line.classList.add("swap");
    $("#wish-copy").hidden = false;
    button.disabled = false;
    button.classList.remove("loading");
    Sound.play("wish");
  });
  $("#wish-copy").addEventListener("click", () => App.copy($("#wish-text").textContent));
});
