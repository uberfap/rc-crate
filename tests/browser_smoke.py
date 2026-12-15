"""Chromium smoke test for the supplied standalone HTML, in a fresh document.

Requires Python Playwright and Chromium. Set CHROMIUM to a system browser path
if not using the Playwright-installed browser. Tests real layout, animation,
Web Audio calls and, with RC_TEST_URL, persistent browser storage.
"""
import os
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

HTML = Path(__file__).resolve().parents[1] / 'dist' / 'index.html'

with sync_playwright() as p:
    options = {'headless': True}
    if os.environ.get('CHROMIUM'):
        options['executable_path'] = os.environ['CHROMIUM']
    browser = p.chromium.launch(**options)
    page = browser.new_page(viewport={'width': 880, 'height': 1000})
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    url = os.environ.get('RC_TEST_URL')
    if url:
        page.goto(url)
        page.evaluate('localStorage.clear()')
        page.reload()
    page.evaluate('''() => {
      window.audioStarts = 0;
      const start = OscillatorNode.prototype.start;
      OscillatorNode.prototype.start = function (...args) {
        window.audioStarts++;
        return start.apply(this, args);
      };
    }''')
    if not url:
        page.set_content(HTML.read_text(encoding='utf-8'))

    def inventory():
        page.click('#rowned')
        total = 0
        while True:
            total += sum(int(label.rsplit(', ', 1)[1].split()[0]) for label in
                         page.locator('#rgrid .entry').evaluate_all(
                             '(nodes) => nodes.map(n => n.getAttribute("aria-label"))'))
            if page.locator('#rnext').is_disabled():
                break
            page.click('#rnext')
        page.click('#rall')
        return total

    assert inventory() == 0
    page.click('#rsound')
    page.wait_for_function("document.querySelector('#rsound').textContent === 'Sound on'")
    start = time.monotonic()
    page.click('#rshow')
    page.wait_for_selector('#rbay.locked', timeout=15000)
    bay = page.locator('#rbay').bounding_box()
    mid = bay['x'] + bay['width'] / 2
    winner = page.locator('#rbelt .foil').nth(71)
    card = winner.bounding_box()
    assert card['x'] < mid < card['x'] + card['width']
    assert winner.locator('b').inner_text() == 'MDPV'
    page.wait_for_function("document.querySelector('#rwin').textContent === 'MDPV' && !document.querySelector('#ropen').disabled")
    print(f'Preview result after {time.monotonic() - start:.2f}s')
    page.wait_for_timeout(900)
    card = winner.bounding_box()
    error = abs(card['x'] + card['width'] / 2 - mid)
    assert error < 2, error
    assert page.evaluate('audioStarts') > 0
    assert inventory() == 0
    print(f'Final center error {error:.2f}px; preview inventory unchanged; audio calls observed')

    page.click('#ropen')
    page.wait_for_function("!document.querySelector('#rskip').disabled")
    page.click('#rskip')
    page.wait_for_function("!document.querySelector('#ropen').disabled")
    assert inventory() == 1
    print('Skipped draw adds exactly one copy')

    for width in [320, 375, 465, 520, 615, 768, 880]:
        page.set_viewport_size({'width': width, 'height': 1000})
        page.wait_for_timeout(100)
        result = page.evaluate('''() => ({
          width: document.documentElement.scrollWidth,
          clipped: [...document.querySelectorAll('.entry b,.filter b,.set-name,.foil b')]
            .filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent)
        })''')
        assert result['width'] <= width, (width, result)
        assert not result['clipped'], (width, result)
        print(f'{width}px: no document overflow or sampled label clipping')
    if url:
        page.reload()
        assert inventory() == 1
        print('Collection survives a real origin reload')
    else:
        print('Origin persistence not tested (in-memory document)')
    if os.environ.get('RC_SCREENSHOT'):
        page.set_viewport_size({'width': 880, 'height': 1000})
        page.click('#rshow')
        page.wait_for_function("!document.querySelector('#ropen').disabled")
        page.wait_for_timeout(900)
        page.screenshot(path=os.environ['RC_SCREENSHOT'], full_page=True)
    assert not errors, errors
    print('No uncaught JavaScript errors')
    browser.close()
