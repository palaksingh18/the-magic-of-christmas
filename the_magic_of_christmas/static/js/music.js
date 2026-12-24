/* Original music box melody and sound effects, generated with the Web Audio API. */
const Sound = (() => {
  // Original tune written for this project: [MIDI note or 0 for rest, beats]
  const MELODY = [[72,1],[76,1],[79,1],[76,1],[81,2],[79,2],[77,1],[76,1],[74,1],[77,1],[76,2],[72,2],
    [74,1],[77,1],[81,1],[79,1],[76,2],[79,2],[77,1],[74,1],[71,1],[74,1],[72,3],[0,1]];
  const BEAT = 0.42;
  let context, timer, step = 0, nextTime = 0;
  const store = {
    get: (key) => { try { return sessionStorage.getItem(key); } catch { return null; } },
    set: (key, value) => { try { sessionStorage.setItem(key, value); } catch { /* private mode */ } },
  };
  let musicOn = false;
  let effectsOn = store.get("sfx") !== "off";

  function audio() {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return null;
    context = context || new Context();
    if (context.state === "suspended") context.resume();
    return context;
  }

  function tone(note, start, length, volume, type = "sine") {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.value = 440 * 2 ** ((note - 69) / 12);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + length);
  }

  function schedule() {
    while (nextTime < context.currentTime + 0.5) {
      const [note, beats] = MELODY[step % MELODY.length];
      if (note) {
        tone(note, nextTime, beats * BEAT + 0.5, 0.05);
        tone(note + 12, nextTime, 0.4, 0.012, "triangle");
        if (step % 4 === 0) tone(note - 24, nextTime, BEAT * 4, 0.03);
      }
      nextTime += beats * BEAT;
      step += 1;
    }
  }

  function render() {
    const music = document.getElementById("music-toggle");
    const sfx = document.getElementById("sfx-toggle");
    music.setAttribute("aria-pressed", musicOn);
    music.querySelector(".label").textContent = musicOn ? "Music on" : "Music off";
    sfx.setAttribute("aria-pressed", effectsOn);
    sfx.querySelector(".label").textContent = effectsOn ? "Sounds on" : "Sounds off";
  }

  function setMusic(on) {
    if (on && !audio()) return;
    musicOn = on;
    clearInterval(timer);
    if (on) {
      nextTime = context.currentTime + 0.1;
      schedule();
      timer = setInterval(schedule, 150);
    } else if (context) {
      // Closing the context silences notes that were already scheduled.
      context.close();
      context = null;
    }
    store.set("music", on ? "on" : "off");
    render();
  }

  const EFFECTS = {
    click: [84], gift: [72, 76, 79, 84], wish: [79, 83, 86, 91], enter: [67, 74, 79],
    win: [72, 76, 79, 76, 84], card: [76, 81, 88], star: [91],
  };
  function play(name) {
    if (!effectsOn || !audio()) return;
    EFFECTS[name].forEach((note, i) => tone(note, context.currentTime + i * 0.09, 0.35, 0.06, "triangle"));
  }

  document.addEventListener("DOMContentLoaded", () => {
    document.getElementById("music-toggle").addEventListener("click", () => setMusic(!musicOn));
    document.getElementById("sfx-toggle").addEventListener("click", () => {
      effectsOn = !effectsOn;
      store.set("sfx", effectsOn ? "on" : "off");
      render();
      play("click");
    });
    // Browsers block autoplay: after a reload, resume only on the next interaction.
    if (store.get("music") === "on") {
      const resume = (event) => {
        if (!event.target.closest("#music-toggle") && store.get("music") === "on" && !musicOn) setMusic(true);
      };
      document.addEventListener("click", resume, { once: true });
    }
    render();
  });

  return { play, store };
})();
