# Exercise actual renderer and persistent local game through Chromium.
import os
from playwright.sync_api import sync_playwright
url=os.environ.get("RC_GAME_URL","http://127.0.0.1:4174/")
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True)
    page=browser.new_page(viewport={"width":900,"height":850})
    errors=[]
    page.on("pageerror",lambda e: errors.append(str(e)))
    page.goto(url)
    page.wait_for_function("document.querySelector('#balance').textContent==='500 RT'")
    assert page.locator("#daily").is_disabled()
    page.locator("#open").click()
    page.wait_for_function("document.querySelector('#stage').dataset.phase==='opening'",timeout=60000)
    assert page.locator("#open").is_disabled()
    assert page.locator("#image").evaluate("e=>e.naturalWidth")==640
    page.wait_for_function("document.querySelector('#balance').textContent==='450 RT'",timeout=20000)
    assert page.locator("#total").inner_text()=="1"
    assert page.locator("#distinct").inner_text()=="1 / 464"
    page.reload()
    page.wait_for_function("document.querySelector('#balance').textContent==='450 RT'")
    assert page.locator("#total").inner_text()=="1"
    for width in [320,375,520,900]:
        page.set_viewport_size({"width":width,"height":850})
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    assert not errors, errors
    page.screenshot(path="local-gameplay.png",full_page=True)
    browser.close()
