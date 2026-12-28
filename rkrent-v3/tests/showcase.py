"""Check the real carousel, including the ground plane on both sides of 740 px."""
import os
import shutil
from playwright.sync_api import sync_playwright

site = os.environ.get('SITE', 'http://127.0.0.1:3010/rkrent-v3/')
widths = (320, 390, 740, 741, 768, 960, 1024, 1440, 1920)
with sync_playwright() as pw:
    for engine in ('chromium', 'webkit'):
        options = {'executable_path': shutil.which('chromium')} if engine == 'chromium' else {}
        browser = getattr(pw, engine).launch(**options)
        page = browser.new_page(reduced_motion='reduce')
        page.goto(site)
        # Reduced motion starts with autoplay paused.
        page.evaluate('document.fonts.ready')
        count = int(page.locator('.controls span').inner_text())
        assert count == 13
        seen = set()
        baselines = {}
        for _ in range(count):
            frame = page.locator('#car > svg')
            frame.wait_for(state='visible', timeout=8000)
            vehicle = page.locator('#direct').get_attribute('data-book')
            assert vehicle not in seen
            seen.add(vehicle)
            assert frame.get_attribute('aria-label') == page.locator('#featured strong').text_content()
            for width in widths:
                page.set_viewport_size({'width': width, 'height': 980})
                contacts, floor, bottom = frame.evaluate("""svg => [
                    Array.from(svg.querySelectorAll('ellipse'), e => e.getScreenCTM().f),
                    document.querySelector('.floor').getBoundingClientRect().top,
                    document.querySelector('.scene').getBoundingClientRect().bottom
                ]""")
                assert len(contacts) >= 2
                assert floor < min(contacts) <= max(contacts) < bottom, (vehicle, width)
                expected = baselines.setdefault(width, contacts[0])
                assert abs(contacts[0] - expected) < 0.5, (vehicle, width)
            page.locator('#next').click()
        browser.close()
        print(engine, len(seen), 'vehicles checked at', len(widths), 'widths')
