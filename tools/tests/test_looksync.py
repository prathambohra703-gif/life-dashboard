"""Appearance sync: config.look and section photos (meta hero-<section>) follow the account to every device.
Devices are separate browser contexts signed in to the same local stand-in cloud."""
import sys,os,io,json,base64,asyncio,random
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from _h import *
import _h
from PIL import Image

def jpeg_url(w,h,noise=False):
    im=Image.new('RGB',(w,h),(90,120,140))
    if noise:
        im=Image.frombytes('RGB',(w,h),bytes(random.getrandbits(8) for _ in range(w*h*3)))
    b=io.BytesIO();im.save(b,'JPEG',quality=90);return 'data:image/jpeg;base64,'+base64.b64encode(b.getvalue()).decode(),b.getvalue()

async def device(b,local_look=None,w=390):
    c=await b.new_context(viewport={'width':w,'height':844},timezone_id='Asia/Kolkata')
    if local_look is not None:
        await c.add_init_script("try{localStorage.setItem('lifeDash.look.v1',%s)}catch(e){}"%json.dumps(json.dumps(local_look)))
    p=await c.new_page();p.errs=[];p.on('pageerror',lambda e:p.errs.append(str(e)))
    await p.goto(BASE);await p.wait_for_function("window.LD&&LD.ready&&typeof remSheet==='function'");await p.wait_for_timeout(500)
    return c,p
async def connect(p):
    await p.evaluate("u=>LD.signIn(u,'pk','looksync@example.com','pw')",MOCK)
    for _ in range(3):
        await p.evaluate("LD.sync()");await p.wait_for_timeout(500)
async def sync(p):
    for _ in range(2):
        await p.evaluate("LD.sync()");await p.wait_for_timeout(600)

async def main():
    b=await _h.launch()
    # ---- migration: no look in the cloud yet, so this device's current look goes up once
    c1,p1=await device(b,{'accent':'stone','strength':4,'motion':'still','wall':'gym','order':['top3'],'hidden':['note']})
    ok('device 1 starts from its local look',await p1.evaluate("LOOK.accent")=='stone')
    ok('local-only: nothing is pushed before a first sync',await p1.evaluate("!(state.cfg||{}).look"))
    await connect(p1)
    look=await p1.evaluate("(state.cfg||{}).look")
    ok('migration: config.look carries accent, strength, motion, wall, order, hidden, at',look and look['accent']=='stone' and look['strength']==4 and look['motion']=='still' and look['wall']=='gym' and look['order']==['top3'] and look['hidden']==['note'] and look['at']>0,look)
    # ---- device A changes the accent: written to config.look
    await p1.evaluate("lookSave({accent:'brass'})");await p1.wait_for_timeout(300);await sync(p1)
    ok('device A: changing the accent writes config.look.accent',await p1.evaluate("state.cfg.look.accent")=='brass' and await p1.evaluate("JSON.parse(localStorage.getItem(LOOK_KEY)).accent")=='brass')
    # ---- device B: fresh device (and an older local look) applies the cloud look
    c2,p2=await device(b,{'accent':'emerald'},w=1366)
    await connect(p2)
    ok('device B: cloud look wins, applied to LOOK and the page',await p2.evaluate("LOOK.accent")=='brass' and await p2.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()")==await p2.evaluate("ACCENTS.brass[0]"),await p2.evaluate("LOOK.accent"))
    ok('device B: look copied to localStorage for the next first paint',await p2.evaluate("JSON.parse(localStorage.getItem(LOOK_KEY)).accent")=='brass')
    ok('device B: other fields follow too (strength 4, still, wall gym)',await p2.evaluate("[LOOK.strength,LOOK.motion,LOOK.wall,LOOK.order.join(),LOOK.hidden.join()].join('|')")=='4|still|gym|top3|note')
    ok('device B did not overwrite the cloud look (first device wins)',await p2.evaluate("state.cfg.look.at")==await p1.evaluate("state.cfg.look.at"))
    # change on B reaches A on the next sync
    await p2.evaluate("lookSave({accent:'emerald'})");await p2.wait_for_timeout(300);await sync(p2);await sync(p1)
    ok('change on device B applies on device A after a sync',await p1.evaluate("LOOK.accent")=='emerald')
    # ---- photos: a local-only photo uploads once to meta hero-coast
    url,raw=jpeg_url(60,40)
    c3,p3=await device(b)
    await p3.evaluate("u=>{LD.kvSet('hero:coast',u)}",url)
    await connect(p3)
    meta=await p3.evaluate("LD.get('meta','hero-coast')")
    ok('local-only photo uploads to meta hero-coast',meta and meta['url']==url,str(meta)[:80])
    ok('wallpaper image is loaded from it',await p3.evaluate("!!XS.heroImg.coast")) 
    await sync(p3)
    # another device receives it
    await sync(p1)
    ok('another device gets the photo from meta and caches it',await p1.evaluate("LD.get('meta','hero-coast')&&LD.get('meta','hero-coast').url")==url and await p1.evaluate("LD.kvGet('hero:coast')")==url and await p1.evaluate("!!XS.heroImg.coast"))
    # removing deletes the meta record and the photo disappears elsewhere
    await p1.evaluate("heroDel('coast')");await sync(p1);await sync(p3)
    ok('removing a photo deletes the meta record',await p1.evaluate("LD.get('meta','hero-coast')")is None)
    ok('the other device drops it and does not upload it again',await p3.evaluate("LD.kvGet('hero:coast')")is None and await p3.evaluate("!XS.heroImg.coast") and await p3.evaluate("LD.get('meta','hero-coast')")is None)
    # ---- choosing a big photo: resized to 1280 px on the long side, about 350 KB at most
    big,rawbig=jpeg_url(3000,2000,noise=True)
    path='/tmp/looksync-big.jpg';open(path,'wb').write(rawbig)
    await p1.evaluate("appearanceSheet()");await p1.wait_for_timeout(200)
    await p1.set_input_files('#hero-gym',path);await p1.wait_for_timeout(2500)
    m=await p1.evaluate("LD.get('meta','hero-gym')")
    dims=await p1.evaluate("u=>new Promise(r=>{const i=new Image();i.onload=()=>r([i.naturalWidth,i.naturalHeight]);i.src=u})",m['url']) if m else None
    ok('photo: stored as a JPEG data URL under about 350 KB',m and m['url'].startswith('data:image/jpeg') and len(m['url'])*0.75<=360000,len(m['url']) if m else None)
    ok('photo: long side at most 1280 px',dims and max(dims)<=1280,dims)
    # ---- both sizes of the wallpaper are the same scene with the same framing
    ok('wallpaper: -800 and -1600 are the same 16:9 scene and #wall frames with one object-position',await p1.evaluate("""(async()=>{const s=n=>new Promise(r=>{const i=new Image();i.onload=()=>r(i.naturalWidth/i.naturalHeight);i.src=n});
      const a=await s('img/coast-800.webp'),b=await s('img/coast-1600.webp');return Math.abs(a-b)<0.01&&getComputedStyle(document.getElementById('wall')).objectPosition==='50% 100%'})()"""))
    ok('no page errors',not (p1.errs+p2.errs+p3.errs),(p1.errs+p2.errs+p3.errs)[:3])
    await b.close();await _h.close();finish()
asyncio.run(main())
