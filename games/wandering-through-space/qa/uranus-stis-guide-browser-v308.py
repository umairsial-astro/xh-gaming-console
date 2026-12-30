"""Actual ordinary menu > Options > object library in a disposable Chromium context.
Run from game root: python qa/uranus-stis-guide-browser-v308.py [output directory].
Uses local static HTTP only; does not change saved slots or settings.
"""
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
import hashlib,struct,sys,json,os
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
OUT=Path(sys.argv[1]) if len(sys.argv)>1 else Path('/tmp/wts-uranus-guide-v308-qa');OUT.mkdir(parents=True,exist_ok=True)
PACK=ROOT/'assets/planetary/uranus/stis-2002/uranus-stis-2002-halfdisk-v307.bin';raw=PACK.read_bytes();assert len(raw)==371250
assert hashlib.sha256(raw).hexdigest()=='d6d7aa69a13801d56a6ce5171ed68a3fd3cee2580bbe65e963f9df2cf21be951'
def reference(offset):
 out=bytearray();
 for display in range(150):
  for c in range(75):
   i=(149-display)*75+c;v=int(255*max(0,min(1,struct.unpack_from('<f',raw,offset+4*i)[0]/.7))+.5)
   out.extend((v,v,v,255) if raw[360000+i] else (41,50,56,255))
 return hashlib.sha256(out).hexdigest()
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(ROOT)));Thread(target=server.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{server.server_port}/'
res=[]
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'])
  for width,height,touch in [(1280,800,False),(667,375,True),(390,844,True)]:
   ctx=browser.new_context(viewport={'width':width,'height':height},has_touch=touch,is_mobile=touch,device_scale_factor=1);page=ctx.new_page();req=[];errors=[];phase=['normal'];late=[]
   def intercept(route):
    if not route.request.url.startswith(url):route.abort();return
    if route.request.url.endswith('uranus-stis-2002-halfdisk-v307.bin'):
     req.append(route.request.url)
     if phase[0]=='fail':route.fulfill(status=503,body='fixture source unavailable');return
     if phase[0]=='held':late.append(route);return
    route.continue_()
   page.route('**/*',intercept);page.on('pageerror',lambda e:errors.append(str(e)))
   page.goto(url);page.locator('#options').click();page.locator('#guide-open').click();page.locator('.guide-search').wait_for(timeout=60000)
   assert not req,req;before=page.evaluate('JSON.stringify(Object.entries(localStorage).sort())')
   search=page.locator('.guide-search');search.fill('Uranus STIS');item=page.locator('[data-model="uranus-stis-2002"]');assert item.is_visible();item.click();panel=page.locator('.uranus-stis-observation');panel.wait_for(timeout=30000)
   assert len(req)==1;assert page.locator('#model-left').is_disabled() and page.locator('#model-right').is_disabled()
   canvas=panel.locator('canvas');wide=panel.locator('button').nth(0);narrow=panel.locator('button').nth(1)
   def pixels():return hashlib.sha256(bytes(canvas.evaluate('e=>Array.from(e.getContext("2d").getImageData(0,0,e.width,e.height).data)'))).hexdigest()
   assert pixels()==reference(0);assert panel.get_by_role('status').inner_text().find('-89.9589°')>=0
   assert float(wide.bounding_box()['height'])>=44 and float(narrow.bounding_box()['height'])>=44
   if touch:narrow.tap()
   else:narrow.click()
   assert pixels()==reference(45000) and len(req)==1;canvas.scroll_into_view_if_needed();page.screenshot(path=str(OUT/f'{width}x{height}-930.png'))
   if touch:canvas.tap(position={'x':4,'y':4})
   else:canvas.click(position={'x':4,'y':4})
   assert 'No retained observation' in panel.get_by_role('status').inner_text()
   assert panel.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
   credit=panel.get_by_role('link');credit.scroll_into_view_if_needed();assert 'CC BY 4.0' in credit.inner_text();assert credit.get_attribute('href')=='https://doi.org/10.17909/T9KQ4N';page.screenshot(path=str(OUT/f'{width}x{height}-credit.png'))
   page.locator('#model-reset').click();assert pixels()==reference(0)
   # Original Uranus Webb remains separately selectable, just as before.
   search.fill('Uranus Webb');page.locator('[data-model="uranus-webb"]').click();panel.wait_for(state='detached');assert canvas.count()==0;assert len(req)==1
   if not touch:
    phase[0]='fail';search.fill('Uranus STIS');item.click();page.get_by_text('Uranus observation could not load. No substitute is shown.').wait_for();assert panel.count()==0
    phase[0]='normal';page.get_by_role('button',name='Retry source model').click();panel.wait_for();assert pixels()==reference(0)
    search.fill('Uranus Webb');page.locator('[data-model="uranus-webb"]').click();panel.wait_for(state='detached');search.fill('Uranus STIS');phase[0]='held';item.click();page.wait_for_timeout(600);assert late
    page.locator('#guide-back').click();assert panel.count()==0;phase[0]='normal'
    try:late[0].fulfill(status=200,content_type='application/octet-stream',body=raw)
    except Exception:pass
    page.wait_for_timeout(300);assert panel.count()==0 and page.locator('#settings').is_visible()
   else:page.locator('#guide-back').click()
   assert page.evaluate('JSON.stringify(Object.entries(localStorage).sort())')==before
   assert not [e for e in errors if 'STIS' in e or 'uranus-stis' in e],errors
   res.append({'viewport':[width,height],'touchEmulation':touch,'sourceRequests':len(req),'sourceBytesPerExplicitSelection':len(raw),'canvasPixelSha256':[reference(0),reference(45000)],'originalWebbSelection':True,'disposal':True,'settingsUnchanged':True,'pageErrors':errors})
   ctx.close()
  browser.close()
finally:server.shutdown();server.server_close()
print(json.dumps(res,indent=2));(OUT/'results.json').write_text(json.dumps(res,indent=2))
