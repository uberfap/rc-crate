# Browser verification of the offline gallery and local all-card preview server.
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
url = os.environ.get('RC_VISUALIZER_URL')

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    page = browser.new_page(viewport={"width": 900, "height": 800})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(url or (root / "dist/alfred-visualizer/index.html").as_uri())
    assert page.locator("#name").inner_text() == "MDPV"
    assert page.locator("#cards option").count() == (464 if url else 6)
    page.locator("#inspect").click()
    page.wait_for_function("document.querySelector(\'#stage\').dataset.phase === \'result\'", timeout=60000)
    assert page.locator("#image").evaluate("(e) => [e.naturalWidth,e.naturalHeight]") == [420,600]
    page.locator("#play").click()
    page.wait_for_function("document.querySelector('#stage').dataset.phase === 'opening'", timeout=60000)
    assert page.locator("#image").evaluate("(e) => e.naturalWidth") == 640
    assert page.locator("#duration").inner_text() == "6.52 s"
    first = page.locator("#image").get_attribute("src")
    assert first.startswith("blob:")
    page.locator("#play").click()
    page.wait_for_function("document.querySelector('#stage').dataset.phase === 'opening'")
    assert page.locator("#image").get_attribute("src") != first
    page.locator("#reveal").click()
    page.wait_for_function("document.querySelector('#stage').dataset.phase === 'result'")
    assert page.locator("#status").inner_text() == "Final result · MDPV"
    assert page.locator("#download").get_attribute("download").endswith(".png")
    page.locator("#search").fill("Psilocin")
    assert page.locator("#cards option").count() == 1
    assert page.locator("#stage").get_attribute("data-phase") == "idle"
    page.locator("#play").click()
    page.wait_for_function("document.querySelector('#stage').dataset.phase === 'opening'", timeout=60000)
    assert page.locator("#duration").inner_text() == "5.00 s"
    # Actual opening + Alfred's one-second pause, then the still.
    page.wait_for_function("document.querySelector('#stage').dataset.phase === 'result'", timeout=15000)
    assert page.locator("#download").get_attribute("download").endswith(".png")
    page.locator("#search").fill("not-a-real-card")
    assert page.locator("#play").is_disabled()
    assert page.locator("#stage").get_attribute("data-phase") == "idle"
    page.locator("#search").fill("")
    for width in [320, 375, 520, 900]:
        page.set_viewport_size({"width":width,"height":800})
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert not errors, errors
    if url:
        # Untrusted calls must not trigger the expensive renderer.
        from urllib.request import Request, urlopen
        from urllib.error import HTTPError
        def status(id, origin, custom):
            headers = {"Origin": origin}
            if custom: headers["X-Research-Preview"]="1"
            try:
                with urlopen(Request(url+"api/preview?id="+id,method="POST",headers=headers)) as r:
                    return r.status
            except HTTPError as e: return e.code
        assert status("0","https://example.com",True)==403
        assert status("0",url.rstrip("/"),False)==403
        assert status("999999",url.rstrip("/"),True)==400
    print("Visualizer passed:", "live 464-card server" if url else "offline six-card gallery")
    browser.close()
