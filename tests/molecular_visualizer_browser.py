"""Verify optional artwork modes in the actual local and offline visualizer."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
url = os.environ.get("RC_VISUALIZER_URL")
with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    page = browser.new_page(viewport={"width": 900, "height": 800})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(url or (root / "dist/molecular-visualizer/index.html").as_uri())
    assert page.locator("#artworkControls").is_visible()
    assert page.locator("#artworkStyle").input_value() == "symbols"
    assert "Family symbol" in page.locator("#artworkStatus").inner_text()
    page.locator("#search").fill("Caffeine")
    assert page.locator("#cards option").count() == 1
    page.locator("#artworkStyle").select_option("molecular")
    assert "Source-consistent" in page.locator("#artworkStatus").inner_text()
    page.locator("#play").click()
    page.wait_for_function("document.querySelector('#stage').dataset.phase === 'opening'", timeout=60000)
    assert page.locator("#duration").inner_text() == "5.00 s"
    page.locator("#reveal").click()
    page.wait_for_function("document.querySelector('#stage').dataset.phase === 'result'")
    assert page.locator("#image").evaluate("(e) => [e.naturalWidth,e.naturalHeight]") == [420,600]
    molecular = page.locator("#image").evaluate("(e) => fetch(e.src).then(r=>r.arrayBuffer()).then(b=>b.byteLength)")
    page.locator("#artworkStyle").select_option("original")
    assert page.locator("#stage").get_attribute("data-phase") == "idle"
    page.locator("#play").click()
    page.wait_for_function("document.querySelector('#stage').dataset.phase === 'opening'", timeout=60000)
    page.locator("#reveal").click()
    page.wait_for_function("document.querySelector('#stage').dataset.phase === 'result'")
    original = page.locator("#image").evaluate("(e) => fetch(e.src).then(r=>r.arrayBuffer()).then(b=>b.byteLength)")
    assert molecular != original
    page.locator("#search").fill("")
    page.locator("#artworkFilter").select_option("available")
    assert page.locator("#cards option").count() > 0
    if url:
        assert page.locator("#cards option").count() == 262
        page.locator("#artworkFilter").select_option("missing")
        assert page.locator("#cards option").count() == 202
        page.locator("#artworkStyle").select_option("molecular")
        assert "family emblem" in page.locator("#artworkStatus").inner_text()
        page.locator("#play").click()
        page.wait_for_function("document.querySelector('#stage').dataset.phase === 'opening'", timeout=60000)
    for width in [320, 375, 900]:
        page.set_viewport_size({"width":width,"height":800})
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert not errors, errors
    browser.close()
    print("Molecular visualizer passed:", "live" if url else "offline")
