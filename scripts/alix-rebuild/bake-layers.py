#!/usr/bin/env python3
"""Bake the separately loaded ALIX feature layers into the app bundle.

The live app loads ~28 enhancement scripts after the React bundle. Each one
mounts into the DOM after first paint, which is what makes a page look old and
then change. This step appends them to index-ALIX.js and merges their
stylesheets into one file, so the browser gets a single script and a single
stylesheet instead of a chain of late patches.

Input : frontend-deployed/public  (pristine live mirror)
Output: a new temporary directory for comparison only
"""
import os
import re
import shutil
import tempfile

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SRC = os.path.join(ROOT, "frontend-deployed", "public")


# These run before the React module and must stay separate: crash recovery,
# thumbnails, feed ordering and the full-feed request all need to be in place
# before the app mounts.
EARLY = [
    "/assets/alix-runtime.js",
    "/assets/alix-thumbs.js",
    "/assets/alix-feed-shuffle.js",
    "/assets/alix-feed-all.js",
]

# Base stylesheet stays separate; every layer stylesheet is merged after it so
# cascade order is unchanged.
BASE_CSS = "/assets/index-BxDBDGEl.css"

# Local layers that are newer than (or missing from) the live snapshot.
EXTRA_JS = [
    "alix-feed-polish.js",
    "alix-home-tabs.js",
    "alix-interact.js",
]
OVERRIDE_CSS = ["alix-feed-polish.css", "alix-interact.css"]
PENDING = os.path.join(ROOT, "pending-edits", "assets")

# Full features that own their own screen and lifecycle stay separate. They are
# services, not paint-time patches; inlining them made them start polling
# before sign-in.
KEEP = [
    "/assets/alix-chat-v2.js",
    "/assets/alix-msg-list.js",
    "/assets/alix-calls.js",
    "/assets/alix-reels.js",
    "/assets/alix-notify.js",
    "/assets/alix-presence.js",
]


def read(path):
    with open(path, encoding="utf-8") as handle:
        return handle.read()


def write(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as handle:
        handle.write(text)


def main():
    OUT = os.path.join(tempfile.mkdtemp(prefix="alix-mirror-"), "public")
    print("Historical build only:", OUT)
    shutil.copytree(SRC, OUT)

    html = read(os.path.join(SRC, "index.html"))

    scripts = re.findall(r'<script[^>]+src="(/assets/[^"?]+)(?:\?[^"]*)?"[^>]*></script>', html)
    styles = re.findall(r'<link rel="stylesheet"[^>]+href="(/assets/[^"?]+)(?:\?[^"]*)?"', html)

    late = [
        src for src in scripts
        if src not in EARLY and src not in KEEP and src != "/assets/index-ALIX.js"
    ]
    late += ["/assets/" + name for name in EXTRA_JS]
    layers = [href for href in styles if href != BASE_CSS]

    for name in OVERRIDE_CSS + EXTRA_JS:
        source = os.path.join(PENDING, name)
        if os.path.exists(source):
            shutil.copy(source, os.path.join(OUT, "assets", name))

    bundle_path = os.path.join(OUT, "assets", "index-ALIX.js")
    bundle = read(os.path.join(SRC, "assets", "index-ALIX.js"))

    # Direct edits to the shipped React bundle. These remove UI the app no
    # longer renders instead of hiding it with a late CSS patch.
    transforms = [
        (
            '          s &&\n'
            '            i.jsxs("button", {\n'
            '              onClick: () => p(!0),',
            '          false &&\n'
            '            i.jsxs("button", {\n'
            '              onClick: () => p(!0),',
        ),
        # React Router 7 wraps location updates in startTransition by default.
        # That keeps the previous screen painted after the URL has already
        # changed, so a tap from Profile to Home showed the whole profile
        # (header and all) before the feed appeared. Render the new route
        # synchronously instead.
        (
            '      children: i.jsx(xN, { children: i.jsx(q5, {}) }),',
            '      children: i.jsx(xN, { useTransitions: !1, children: i.jsx(q5, {}) }),',
        ),
    ]
    for old, new in transforms:
        if new in bundle:
            continue
        if old not in bundle:
            raise SystemExit("bundle transform did not match: " + old.splitlines()[0])
        bundle = bundle.replace(old, new, 1)

    baked = ["\n/* ---- baked ALIX feature layers (built into the bundle) ---- */\n"]
    for src in late:
        path = os.path.join(OUT, src.lstrip("/"))
        if not os.path.exists(path):
            continue
        code = read(path)
        baked.append("\n;(function () {\n%s\n})();\n" % code)
        os.remove(path)
    write(bundle_path, bundle + "".join(baked))
    # KEEP scripts stay on disk and keep their tags in index.html.

    css = ["/* ---- baked ALIX layer styles (loaded before first paint) ---- */\n"]
    for href in layers:
        path = os.path.join(OUT, href.lstrip("/"))
        if not os.path.exists(path):
            # A few live stylesheets return the SPA fallback instead of CSS, so
            # the mirror never received them. Fall back to the preserved
            # originals in pending-edits/assets, keeping the same cascade slot.
            alt = os.path.join(PENDING, os.path.basename(href))
            if os.path.exists(alt):
                os.makedirs(os.path.dirname(path), exist_ok=True)
                shutil.copy(alt, path)
        if not os.path.exists(path):
            continue
        css.append("\n/* %s */\n%s\n" % (href, read(path)))
        os.remove(path)
    write(os.path.join(OUT, "assets", "alix-layers.css"), "".join(css))

    # Remove the late script tags and all layer stylesheet links.
    for src in late:
        html = re.sub(r'\s*<script[^>]+src="%s(?:\?[^"]*)?"[^>]*></script>' % re.escape(src), "", html)
    for href in layers:
        html = re.sub(r'\s*<link rel="stylesheet"[^>]+href="%s(?:\?[^"]*)?"[^>]*>' % re.escape(href), "", html)

    html = html.replace(
        '<link rel="stylesheet" crossorigin href="/assets/index-BxDBDGEl.css">',
        '<link rel="stylesheet" crossorigin href="/assets/index-BxDBDGEl.css">\n'
        '    <link rel="stylesheet" href="/assets/alix-layers.css?v=4">',
    )
    html = html.replace('/assets/index-ALIX.js?v=7', '/assets/index-ALIX.js?v=17')
    write(os.path.join(OUT, "index.html"), html)

    print("inlined scripts:", len(late) - len(EXTRA_JS))
    print("merged stylesheets:", len(layers))
    print("bundle bytes:", os.path.getsize(bundle_path))
    print("css bytes:", os.path.getsize(os.path.join(OUT, "assets", "alix-layers.css")))


if __name__ == "__main__":
    main()
