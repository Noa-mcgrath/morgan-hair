"""Build with `python3 scripts/build_site.py`; preview with
`python3 -m http.server --directory dist`.

Netlify publishes dist atomically. Each build embeds its version in every page
and exposes site-version.json for active visitors to detect a finished publish.
Source pages stay unchanged; previewing the source directly disables detection.
"""

import json
from pathlib import Path
import shutil
import uuid


def main():
    root = Path(__file__).resolve().parent.parent
    output = root / "dist"
    version = str(uuid.uuid4())

    if output.exists():
        shutil.rmtree(output)
    output.mkdir()
    shutil.copytree(root / "assets", output / "assets")

    for source in root.iterdir():
        if source.is_file() and source.suffix in {".html", ".css", ".js"}:
            if source.suffix == ".html":
                html = source.read_text(encoding="utf-8")
                if html.count("</head>") != 1:
                    raise ValueError(f"Expected one closing head tag in {source.name}")
                html = html.replace(
                    "</head>",
                    f'<meta name="site-version" content="{version}">\n</head>',
                    1,
                )
                (output / source.name).write_text(html, encoding="utf-8")
            else:
                shutil.copy2(source, output / source.name)

    (output / "site-version.json").write_text(
        json.dumps({"version": version}) + "\n", encoding="utf-8"
    )
    print(f"Built site version {version} in {output}")


if __name__ == "__main__":
    main()
