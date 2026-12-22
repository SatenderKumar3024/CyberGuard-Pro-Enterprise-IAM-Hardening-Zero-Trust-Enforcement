"""Optional browser acceptance test. Requires Python Playwright and Chromium."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import subprocess
from threading import Thread

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SKILL = ROOT / "docs/skills/cyberguard"


def check(page, url, width):
    page.set_viewport_size({"width": width, "height": 900})
    page.goto(url)
    page.click("#play", timeout=5000)
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert page.inner_text("#verdict") == "BLOCK"
    assert "Activity Log" in page.inner_text("#checks")
    page.select_option("#provider", "AWS")
    assert "CloudTrail" in page.inner_text("#checks")
    page.select_option("#kind", "human")
    page.select_option("#scenario", "ready")
    assert page.inner_text("#verdict") == "CHECKS MET"
    page.locator("#checks select").first.select_option("Gap")
    assert page.inner_text("#verdict") == "BLOCK"
    page.select_option("#provider", "Azure")
    assert page.inner_text("#verdict") == "REVIEW"
    page.set_input_files("#upload", SKILL / "example.json")
    page.get_by_text("Evidence loaded locally.", exact=False).wait_for()
    assert page.inner_text("#verdict") == "BLOCK"
    with page.expect_download() as inputs:
        page.click("#download")
    with page.expect_download() as findings:
        page.click("#report")
    result = subprocess.run(
        ["node", SKILL / "cli.mjs", inputs.value.path()], capture_output=True
    )
    assert result.returncode == 2
    assert json.loads(result.stdout) == json.loads(findings.value.path().read_text())
    page.set_input_files("#upload", ROOT / "package.json")
    page.get_by_text("Import rejected.", exact=False).wait_for()
    assert page.inner_text("#verdict") == "BLOCK"
    print(width, "passed")


if __name__ == "__main__":
    handler = partial(SimpleHTTPRequestHandler, directory=str(ROOT / "docs"))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as p:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
        for width in [1280, 375, 320]:
            page = browser.new_page()
            check(page, f"http://127.0.0.1:{server.server_port}/", width)
            page.close()
        browser.close()
        server.shutdown()
