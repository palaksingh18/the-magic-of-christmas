"""The Magic of Christmas - Flask backend."""
import os
import random
import re
import unicodedata

from flask import Flask, jsonify, render_template, request

from messages import CATEGORIES, GREETINGS, TONES, WISHES

MAX_NAME = 40
DESIGNS = ("classic", "winter", "characters", "midnight", "gingerbread")

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 8 * 1024  # requests here are tiny


def clean_name(value):
    """Return a safe single-line name (maybe empty), or None if invalid."""
    if value is None:
        return ""
    if not isinstance(value, str):
        return None
    # Drop control/format characters, but keep joiners used by Indic scripts and emoji.
    value = "".join(
        ch for ch in value
        if ch in "\u200c\u200d" or not unicodedata.category(ch).startswith("C") or ch.isspace()
    )
    value = re.sub(r"\s+", " ", value).strip()
    return value if len(value) <= MAX_NAME else None


def json_body():
    data = request.get_json(silent=True)
    return data if isinstance(data, dict) else None


def error(message, status=400):
    return jsonify(error=message), status


@app.get("/")
def home():
    return render_template("index.html")


@app.get("/health")
def health():
    return jsonify(status="ok")


@app.post("/api/wish")
def wish():
    data = json_body()
    if data is None:
        return error("Send a JSON object.")
    name = clean_name(data.get("name"))
    if name is None:
        return error(f"Name must be text of at most {MAX_NAME} characters.")
    previous = data.get("previous")
    index = random.choice([i for i in range(len(WISHES)) if i != previous])
    text = WISHES[index]
    if name:
        text = f"{name}, {text[0].lower()}{text[1:]}"
    return jsonify(id=index, wish=text)


@app.post("/api/greeting")
def greeting():
    data = json_body()
    if data is None:
        return error("Send a JSON object.")
    recipient = clean_name(data.get("recipient"))
    sender = clean_name(data.get("sender"))
    if not recipient or not sender:
        return error(f"Please add both names (up to {MAX_NAME} characters each).")
    category, tone, design = data.get("category"), data.get("tone"), data.get("design")
    if category not in CATEGORIES or tone not in TONES or design not in DESIGNS:
        return error("Please choose a valid category, tone and design.")
    return jsonify(recipient=recipient, sender=sender, design=design,
                   message=GREETINGS[category][tone])


@app.errorhandler(404)
def not_found(_):
    return error("That path is lost in the snow.", 404)


@app.errorhandler(413)
def too_large(_):
    return error("That message is too large.", 413)


@app.after_request
def security_headers(response):
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Referrer-Policy"] = "same-origin"
    response.headers["Content-Security-Policy"] = (
        "default-src 'self'; img-src 'self' data: blob:; "
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
        "font-src https://fonts.gstatic.com"
    )
    return response


if __name__ == "__main__":
    app.run(debug=os.environ.get("FLASK_DEBUG") == "1",
            port=int(os.environ.get("PORT", 5000)))
