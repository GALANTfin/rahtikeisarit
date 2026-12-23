"""Read-only Playwright checks. Pass the site root as the first argument."""
import sys
import shutil
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:3010/rkrent-v3/'
errors = []
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
    page = browser.new_page(reduced_motion="reduce",locale='fi-FI')
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('response', lambda r: errors.append((r.url,r.status)) if r.status>=400 else None)
    page.goto(url)
    page.wait_for_selector('.card')
    assert page.locator('.card').count()==17
    for width in [320,360,375,390,393,414,430,768,1024,1440,1920]:
        page.set_viewport_size(dict(width=width,height=920))
        assert page.evaluate('document.body.scrollWidth <= innerWidth'), width
        page.click('#direct')
        page.wait_for_selector('.rowInfo')
        assert page.evaluate('booking.scrollWidth <= booking.clientWidth'), width
        page.click('#booking .close')
    for i,count in enumerate([17,3,4,3,3,4,17]):
        page.click('[data-group="%d"]'%(i%6))
        assert page.locator('.card').count()==count
    for i in range(1,18):
        page.click('.photo[data-detail="%d"]'%i)
        n=page.locator('.thumbs button').count()
        for j in range(n):
            if j: page.click('.forward')
            page.wait_for_function('document.querySelector(".large img").complete && document.querySelector(".large img").naturalWidth>0')
        page.click('#detail .close')
    page.click('#links [data-book]')
    page.wait_for_selector('.rowInfo')
    page.click('#search')
    page.select_option('#category','2')
    page.locator('.slot:enabled').first.click()
    page.click('#continue')
    page.check('#accept')
    assert page.is_enabled('#submit')
    page.reload()
    page.wait_for_selector('#edit')
    assert not page.is_enabled('#submit')
    print('Browser checks complete', errors)
    assert not errors
    # Regression: ISO response timestamps, inclusive pickup and exclusive return.
    page.click('#booking .close')
    page.clock.set_fixed_time('2027-01-15T10:00:00Z')
    inventory = [dict(product=13,unit=13,gap=0,blocks=[
        ['2027-02-01T07:00:00+00:00','2027-02-01T19:00:00+00:00']
    ])]
    page.route('**/rk2_calendar',lambda r:r.fulfill(json=inventory))
    page.click('#cards [data-book="13"]')
    page.wait_for_selector('.rowInfo')
    assert page.is_enabled('#continue')
    page.click('#startDate')
    page.click('#picker [aria-label="Seuraava kuukausi"]')
    page.click('[data-value="2027-02-01"]')
    assert not page.is_enabled('#continue')
    page.click('button[data-view="0"]')
    assert page.locator('.picked .reserved').count()==12
    page.click('#startTime')
    page.click('.times button:text-is("21:00")')
    assert page.is_enabled('#continue')
    page.click('#startDate')
    page.click('#picker [aria-label="Edellinen kuukausi"]')
    page.click('[data-value="2027-01-31"]')
    assert page.is_enabled('#continue')
    page.click('#startTime')
    page.click('.times button:text-is("22:00")')
    assert not page.is_enabled('#continue')
    print('Interval checks complete')
