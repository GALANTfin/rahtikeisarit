"""Cross-engine layout and interaction checks. No bookings submitted."""
import os, shutil
from playwright.sync_api import sync_playwright
site = os.environ.get('SITE','http://127.0.0.1:3010/rkrent-v3/')
sizes=[(320,568),(360,800),(375,667),(390,844),(393,852),(414,896),(430,932),(768,1024),(1024,768),(1440,900),(1920,1080)]
errors=[]
with sync_playwright() as pw:
 for name in ['chromium','webkit']:
  browser=getattr(pw,name).launch(**({'executable_path':shutil.which('chromium')} if name=='chromium' else {}))
  page=browser.new_page(locale='fi-FI',timezone_id='Europe/Helsinki',has_touch=True,reduced_motion='reduce')
  page.set_default_timeout(12000)
  page.on('pageerror',lambda e: errors.append(str(e)))
  page.on('console',lambda e:errors.append(e.text[:140]) if e.type=='error' else None)
  page.goto(site)
  page.wait_for_selector('#cards article')
  page.evaluate('document.fonts.ready')
  for w,h in list(dict.fromkeys(sizes+[(h,w) for w,h in sizes])):
   page.set_viewport_size(dict(width=w,height=h))
   page.wait_for_timeout(75)
   if not page.evaluate('document.body.scrollWidth <= innerWidth'):errors.append([name,w,h,'home'])
   page.click('#direct')
   page.wait_for_selector('.rowInfo')
   if page.is_visible('#unfold'): page.click('#unfold')
   result=page.evaluate(r"""()=>{
    const rect=e=>e.getBoundingClientRect()
    const issues=[]
    const $=s=>document.querySelector(s)
    for(const key of ['start','end']){
     const d=$('#'+key+'Date'),t=$('#'+key+'Time')
     if(rect(d).height!==50||rect(t).height!==50||rect(t).left-rect(d).right<7.9||rect(t).top!==rect(d).top||d.scrollWidth>d.clientWidth||t.scrollWidth>t.clientWidth)issues.push([key,rect(d).width,rect(t).width,d.scrollWidth,t.scrollWidth])
     if(!/^\d{2}\.\d{2}\.\d{4}$/.test(d.textContent.trim())||!/^\d{2}:\d{2}/.test(t.textContent.trim()))issues.push('format')
    }
    const body=$('.bookBody'),dock=$('.dock')
    if(body.scrollWidth>body.clientWidth||booking.scrollWidth>innerWidth)issues.push('overflow')
    if(dock){
     if(rect(dock).height>106||rect(body).bottom>rect(dock).top+.25)issues.push(['dock',rect(dock).height])
     body.scrollTop=body.scrollHeight
     if(rect($('.vehicleRow:last-child')).bottom>rect(dock).top+.25)issues.push('last row hidden')
     body.scrollTop=0
    }
    return issues
   }""")
   if result:errors.append([name,w,h,result])
   print(name,w,h,result,flush=True)
   if page.is_visible('#expand'):
    page.click('#expand')
    assert page.is_visible('#collapse')
    page.click('#collapse')
   page.click('#booking .close')
  page.set_viewport_size(dict(width=390,height=844))
  page.tap('#menu')
  page.tap('#links [data-book]')
  page.wait_for_selector('.rowInfo')
  page.tap('#startDate')
  page.locator('.days button:enabled').nth(3).tap()
  page.tap('#startTime')
  page.tap('.times button:text-is("08:00")')
  page.tap('#endTime')
  page.tap('.times button:text-is("20:00")')
  page.tap('#search')
  page.tap('#unfold')
  page.tap('#search')
  page.select_option('#category','1')
  page.tap('[data-vehicle="2"]')
  page.tap('.strip .slot:nth-child(2)')
  page.tap('#expand')
  page.tap('.sheet input[data-extra="2"]')
  assert '130 €' in page.inner_text('.total')
  page.tap('#collapse')
  page.tap('#continue')
  page.tap('#accept')
  assert page.is_enabled('#submit')
  page.reload()
  page.wait_for_selector('#accept')
  assert not page.is_enabled('#submit')
  assert page.is_checked('[data-extra="2"]')
  print(name,'mobile steps and refresh passed',flush=True)
  browser.close()
print('Issues',errors)
assert not errors
