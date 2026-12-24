"""End-to-end check. Needs Playwright; start the app first, then run this file."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:5000"
SHOTS = Path(__file__).resolve().parent.parent / "docs" / "screenshots"
SCREENS = "entrance welcome village workshop bakery forest gifts square greetings wishes".split()
results = []


def check(label, ok):
    results.append(ok)
    print("PASS" if ok else "FAIL", label)


with sync_playwright() as p:
    browser = p.chromium.launch()
    context = browser.new_context(viewport={"width": 1440, "height": 900}, accept_downloads=True,
                                  permissions=["clipboard-read", "clipboard-write"])
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: m.type == "error" and "ERR_" not in m.text and errors.append(m.text))
    page.route("https://fonts.googleapis.com/**", lambda r: r.fulfill(body="", content_type="text/css"))
    go = lambda s: (page.goto(f"{URL}/#{s}"), page.wait_for_timeout(700))
    text = lambda sel: page.inner_text(sel)

    page.goto(URL); page.wait_for_timeout(1800)
    page.screenshot(path=SHOTS / "entrance.png")
    page.click("#enter"); page.wait_for_url("**/#welcome")
    check("entrance button", True)
    page.click("#name-form .gold")
    check("empty name fallback", "Skip" in text("#name-error"))
    page.fill("#name", "<img src=x> Asha"); page.click("#name-form .gold")
    check("name shown as plain text", "<img src=x> Asha" in text("#welcome-speech") and page.locator("#welcome-speech img").count() == 0)
    go("village"); go("welcome"); page.click("#skip")
    check("skip", "friend" in text("#welcome-speech"))
    go("village"); go("welcome"); page.fill("#name", "Asha"); page.click("#name-form .gold")
    page.click("#to-village"); page.wait_for_timeout(700)
    page.screenshot(path=SHOTS / "village.png")
    for place in "workshop bakery forest gifts square".split():
        page.click(f".p-{place}"); page.wait_for_timeout(300)
        check(f"village -> {place}", page.is_visible(f"#{place}"))
        page.click(f"#{place} .back-row a >> nth=0"); page.wait_for_timeout(300)
    check("name kept", "Asha" in text("#village header"))

    go("workshop")
    for who, name in (("lumi", "Lumi"), ("pip", "Pip"), ("noel", "Noel")):
        page.click(f"[data-elf={who}]")
        check(f"dialogue {who}", text("#elf-speech").startswith(name))
    page.click("#make-toy"); page.wait_for_timeout(3300)
    check("toy made", "Hooray" in text("#toy-result"))
    page.screenshot(path=SHOTS / "workshop.png")

    go("bakery")
    for i in range(4):
        page.click(f"#cookie-controls fieldset >> nth={i} >> button >> nth=1")
    check("cookie decorated", "Scrumptious" in text("#cookie-message"))
    page.screenshot(path=SHOTS / "bakery.png")
    with page.expect_download() as d:
        page.click("#cookie-save")
    check("cookie PNG", Path(d.value.path()).read_bytes()[:4] == b"\x89PNG")
    page.click("#cookie-reset")
    check("cookie reset", page.eval_on_selector_all("#cookie [data-layer]", "e => e.every(x => !x.children.length)"))

    go("forest"); page.click("#release")
    check("empty wish message", bool(text("#forest-error")))
    page.fill("#forest-wish", "Good marks"); page.click("#release"); page.wait_for_timeout(2700)
    check("wish star", page.locator(".wish-star").count() == 1 and "Asha" in text("#forest-message"))
    page.screenshot(path=SHOTS / "forest.png")
    page.click("#another-wish")
    check("another wish", page.input_value("#forest-wish") == "" and page.is_enabled("#release"))

    go("gifts"); page.screenshot(path=SHOTS / "gifts.png")
    seen = []
    for i in range(6):
        page.click(f".gift >> nth={i}"); page.wait_for_selector("#modal:not([hidden])")
        seen.append(text("#modal-text"))
        page.click("#gift-again"); page.wait_for_selector("#modal", state="hidden")
    check("all six gifts, no repeats", len(set(seen)) == 6)
    page.click(".gift >> nth=0"); page.wait_for_selector("#modal:not([hidden])"); page.click("#gift-back"); page.wait_for_timeout(300)
    check("gift back to village", page.is_visible("#village") and page.is_hidden("#modal"))

    go("square"); page.click("#celebrate")
    check("celebration", "Merry" in text("#celebrate-message"))
    page.screenshot(path=SHOTS / "square.png")
    page.click("#game-start")
    basket_column = """() => { const c = document.querySelector('#game'), d = c.getContext('2d').getImageData(0, c.height-40, c.width, 1).data;
      const xs=[]; for (let x=0;x<c.width;x++) if (d[x*4]===184 && d[x*4+1]===77) xs.push(x); return (xs[0]+xs[xs.length-1])/2; }"""
    page.wait_for_timeout(100); x0 = page.evaluate(basket_column)
    for key, sign in (("ArrowLeft", -1), ("ArrowRight", 1), ("a", -1), ("d", 1)):
        before = page.evaluate(basket_column)
        page.keyboard.down(key); page.wait_for_timeout(250); page.keyboard.up(key)
        check(f"key {key}", (page.evaluate(basket_column) - before) * sign > 40)
    before = page.evaluate(basket_column)
    page.hover("#left"); page.mouse.down(); page.wait_for_timeout(250); page.mouse.up()
    check("on-screen button", page.evaluate(basket_column) < before - 40)
    # Autoplay: follow the lowest star until the round ends.
    for _ in range(330):
        if page.is_visible("#game-overlay"):
            break
        page.evaluate("""() => { const c = document.querySelector('#game'), d = c.getContext('2d').getImageData(0,0,c.width,c.height-90).data;
          for (let y=c.height-91;y>=0;y-=3) for (let x=0;x<c.width;x+=3) { const i=(y*c.width+x)*4;
            if (d[i]===255 && d[i+1]===217 && d[i+2]===120) { const b=c.getBoundingClientRect();
              c.dispatchEvent(new PointerEvent('pointermove',{clientX:b.left+x/c.width*b.width, bubbles:true})); return; } } }""")
        page.wait_for_timeout(100)
    check("game ends with score", "Time's up" in text("#game-result") and int(text("#score")) > 10)
    page.click("#game-start")
    check("play again", text("#score") == "0" and page.is_hidden("#game-overlay"))

    go("greetings"); page.click("#create-card")
    check("card validation", bool(text("#greet-error")))
    for design in "classic winter characters midnight gingerbread".split():
        page.fill("#to", "Riya"); page.fill("#from", "Asha")
        page.select_option("#design", design); page.select_option("#tone", "heartfelt")
        page.click("#create-card"); page.wait_for_selector("#card-result:not([hidden])"); page.wait_for_timeout(1000)
        with page.expect_download() as d:
            page.click("#card-download")
        d.value.save_as(SHOTS / f"card-{design}.png")
        check(f"card PNG {design}", (SHOTS / f"card-{design}.png").read_bytes()[:4] == b"\x89PNG")
    page.click("#card-copy"); page.wait_for_timeout(200)
    check("copy greeting", "Dear Riya" in page.evaluate("navigator.clipboard.readText()"))
    page.screenshot(path=SHOTS / "greetings.png")
    page.click("#card-new")
    check("create another", page.is_hidden("#card-result") and page.input_value("#to") == "")

    go("wishes"); page.click("#wish-button"); page.wait_for_timeout(800)
    first = text("#wish-text"); page.click("#wish-button"); page.wait_for_timeout(800)
    check("new wish with name", first.startswith("Asha,") and text("#wish-text") != first)
    page.click("#wish-copy"); page.wait_for_timeout(200)
    check("copy wish", page.evaluate("navigator.clipboard.readText()") == text("#wish-text"))
    page.screenshot(path=SHOTS / "wishes.png")
    page.route("**/api/wish", lambda r: r.abort()); page.click("#wish-button"); page.wait_for_timeout(600)
    check("offline fallback", text("#wish-text").startswith("May"))

    page.click("#music-toggle"); check("music on", page.get_attribute("#music-toggle", "aria-pressed") == "true")
    page.click("#music-toggle"); check("music off", page.get_attribute("#music-toggle", "aria-pressed") == "false")
    page.click("#sfx-toggle"); check("sounds mute", text("#sfx-toggle") == "Sounds off")
    for i, target in enumerate(["entrance", "village", "gifts", "greetings", "wishes"]):
        page.click(f"#nav a >> nth={i}"); page.wait_for_timeout(200)
        check(f"nav {target}", page.is_visible(f"#{target}"))

    for width in (360, 390, 768, 1024, 1440):
        page.set_viewport_size({"width": width, "height": 800})
        bad = []
        for screen in SCREENS:
            go(screen)
            if page.evaluate("document.documentElement.scrollWidth > innerWidth"):
                bad.append(screen)
            if width == 390:
                page.screenshot(path=SHOTS / f"mobile-{screen}.png", full_page=screen != "entrance")
            if width in (360, 768, 1024) and screen in ("entrance", "village"):
                page.screenshot(path=SHOTS / f"w{width}-{screen}.png")
        check(f"no horizontal scroll at {width}px {bad}", not bad)
    check(f"no console errors {errors[:3]}", not errors)
    browser.close()

print(f"{sum(results)}/{len(results)} passed")
sys.exit(not all(results))
