#!/usr/bin/env python3
"""self-host crimson pro. writes fonts/*.woff2 and fonts/crimson.css.

    python3 tools/fetch_fonts.py

latin and latin-ext only. the normal face is one variable file for 300 to 600.
"""
import os, re, urllib.request

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
OUT = os.path.join(ROOT, "fonts")
UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15"
CSS = "https://fonts.googleapis.com/css2?family=Crimson+Pro:ital,wght@0,300;0,400;0,500;0,600;1,400&display=swap"

def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA})).read()

css = get(CSS).decode()
blocks = re.findall(r"/\* (\S+) \*/\s*@font-face \{(.*?)\}", css, re.S)
faces, seen = [], {}
for subset, body in blocks:
    if subset not in ("latin", "latin-ext"):
        continue
    style = re.search(r"font-style: (\w+)", body).group(1)
    url = re.search(r"url\((\S+?)\)", body).group(1)
    rng = re.search(r"unicode-range: ([^;]+);", body).group(1)
    ext = url.rsplit(".", 1)[1]
    fmt = "woff2" if ext == "woff2" else "woff"
    name = "crimson-%s-%s.%s" % (style, subset, ext)
    if (style, subset) in seen:
        continue
    seen[(style, subset)] = name
    with open(os.path.join(OUT, name), "wb") as f:
        f.write(get(url))
    weight = "300 600" if style == "normal" else "400"
    faces.append(
        "@font-face {\n  font-family: 'Crimson Pro';\n  font-style: %s;\n  font-weight: %s;\n  font-display: swap;\n"
        "  src: url(%s) format('%s');\n  unicode-range: %s;\n}\n" % (style, weight, name, fmt, rng))
with open(os.path.join(OUT, "crimson.css"), "w") as f:
    f.write("/* crimson pro, self-hosted by tools/fetch_fonts.py. OFL. */\n" + "\n".join(faces))
print("wrote", len(faces), "faces")
