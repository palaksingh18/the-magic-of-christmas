/* Gift Corner: 36 original surprises, dealt without repeats. */
document.addEventListener("DOMContentLoaded", () => {
  const { $, $$ } = App;
  const SURPRISES = {
    "A compliment": ["Your smile could outshine the whole string of fairy lights.", "You notice little things, and that makes people feel seen.", "You have a wonderfully original way of thinking.", "Your effort shows, even on the quiet days.", "You make ordinary moments more fun.", "You are easier to love than you might think."],
    "A Christmas joke": ["What do snowmen eat for breakfast? Frosted flakes!", "Why was the Christmas tree bad at knitting? It kept dropping its needles.", "What do you call an elf who sings? A wrapper!", "Why did the reindeer bring an umbrella? It heard about the rain, dear.", "What does a gingerbread man put on his bed? A cookie sheet.", "How does a snowman get around? By icicle."],
    "A positive affirmation": ["I am allowed to grow at my own pace.", "I can begin again, any day I like.", "My kindness is a strength.", "I have handled hard things before.", "I deserve rest as much as success.", "I bring something good that only I can bring."],
    "A friendship message": ["A good friend is a fireplace for the heart.", "Send someone a hello today. It might be the gift they needed.", "The best friendships survive long silences and short replies.", "Someone is glad they met you.", "Share your snacks. Friendship is built on such things.", "You are somebody's favourite memory of this year."],
    "A Christmas wish": ["May your stocking hold one happy surprise.", "May your home hum with gentle joy.", "May the coming year be kind to your dreams.", "May you wake to a morning that feels like magic.", "May warmth find you in every cold moment.", "May your Christmas be merry in your own special way."],
    "A tiny motivation": ["One page, one step, one try. That counts.", "Start small. Snowdrifts are made of single flakes.", "You don't need to be fast to get there.", "Finish the thing you began. Future you will cheer.", "A wrong answer is a clue, not a verdict.", "Take a breath, then take the next step."],
  };
  const all = Object.entries(SURPRISES).flatMap(([category, list]) => list.map((text) => ({ category, text })));
  let deck = [];
  let last;
  function draw() {
    if (!deck.length) {
      deck = [...all];
      for (let i = deck.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
      }
      // Cards are popped from the end, so guard against a repeat across decks.
      if (deck[deck.length - 1] === last) deck.reverse();
    }
    last = deck.pop();
    return last;
  }

  const modal = $("#modal");
  const background = () => $$("main, #nav, #audio-controls");
  let opener;
  let pending = [];
  let busy = false;
  const later = (fn, ms) => pending.push(setTimeout(fn, App.reducedMotion ? 0 : ms));

  function close(restoreFocus = true) {
    pending.forEach(clearTimeout);
    pending = [];
    busy = false;
    modal.hidden = true;
    modal.classList.remove("closing");
    background().forEach((element) => { element.inert = false; });
    $$(".gift").forEach((gift) => gift.classList.remove("shake", "opening", "open"));
    if (restoreFocus) opener?.focus();
  }

  $$(".gift").forEach((gift) => gift.addEventListener("click", () => {
    if (busy) return;
    busy = true;
    opener = gift;
    gift.classList.add("shake");
    later(() => gift.classList.add("opening"), 500);
    later(() => { gift.classList.add("open"); App.burst(gift, 24); Sound.play("gift"); }, 800);
    later(() => {
      const surprise = draw();
      $("#modal-title").textContent = surprise.category;
      $("#modal-text").textContent = surprise.text;
      modal.hidden = false;
      background().forEach((element) => { element.inert = true; });
      $("#gift-again").focus();
    }, 1500);
  }));

  const fadeOut = () => {
    modal.classList.add("closing");
    later(() => close(), 250);
  };
  $("#gift-again").addEventListener("click", fadeOut);
  $("#gift-back").addEventListener("click", () => close(false));
  modal.addEventListener("click", (event) => { if (event.target === modal) fadeOut(); });
  document.addEventListener("keydown", (event) => { if (event.key === "Escape" && !modal.hidden) fadeOut(); });
  document.addEventListener("screen", () => close(false));
});
