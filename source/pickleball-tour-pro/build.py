#!/usr/bin/env python3
"""Bundle Pickleball Tour Pro into one standalone page.

src/index.html holds the markup, src/style.css the styles, and src/js/ the game
in numbered files that are joined in name order. three.js r128 is inlined from
vendor/. The result, dist/pickleball-tour-pro.html, has no other scripts.
"""
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent
page = (ROOT / "src/index.html").read_text()
game = "\n".join(p.read_text() for p in sorted((ROOT / "src/js").glob("*.js")))
three = re.sub(r"</script", r"<\\/script", (ROOT / "vendor/three.min.js").read_text(), flags=re.I)
if "\u2014" in page + game:
    sys.exit("em dash found in the source")
page = page.replace("/*STYLE*/", (ROOT / "src/style.css").read_text(), 1)
lib = "<script>\n/* three.js r128, MIT licence: see vendor/LICENSE-three.txt */\n" + three + "\n</script>\n"
page = page.replace("<script>\n/*SCRIPT*/", lib + "<script>\n'use strict';\n" + game.replace("</script", "<\\/script"), 1)
(ROOT / "dist").mkdir(exist_ok=True)
(ROOT / "dist/game.js").write_text("'use strict';\n" + game)
out = ROOT / "dist/pickleball-tour-pro.html"
out.write_text(page)
print(f"built {out.name} ({len(page) // 1024} KB)")
