import sys,os,asyncio
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from _h import *
import _h
async def main():
    b=await _h.launch();c,p=await fresh(b)
    async def parse(t):
        return await p.evaluate("t=>{state.chat.pending=[];const r=localParse(t);return {r,pend:state.chat.pending.length}}",t)
    async def one(t):
        x=await parse(t);return (x['r']['entries'][0] if x['r'] and x['r']['entries'] else None)
    e=await one('paid 340 for lunch from KM, split with Arjun')
    ok('parse: lunch from KM split with Arjun',e and e['type']=='expense' and e['amount']==340 and e['account']=='km' and len(e['split'])==1 and e['split'][0]['person']=='Arjun' and e['split'][0]['amount']==170,e)
    e=await one('water 500');ok('parse: "water 500" is 500 ml',e and e['type']=='water' and e['ml']==500,e)
    e=await one('500 ml water');ok('parse: "500 ml water" is 500 ml',e and e['type']=='water' and e['ml']==500,e)
    e=await one('cfa 45');ok('parse: "cfa 45" is 45 min',e and e['type']=='cfa' and e['min']==45,e)
    e=await one('weight 68.9');ok('parse: "weight 68.9" is 68.9 kg',e and e['type']=='weight' and e['kg']==68.9,e)
    e=await one('spent ₹120 on uber cc');ok('parse: uber on cc',e and e['type']=='expense' and e['amount']==120 and e['account']=='cc',e)
    e=await one('got 25000 allowance in KM Bank');ok('parse: allowance in KM Bank is income to km',e and e['type']=='income' and e['amount']==25000 and e['account']=='km',e)
    e=await one('paid 600 dinner, Wrik owes 200')
    ok('parse: dinner with Wrik owing 200',e and e['type']=='expense' and e['amount']==600 and e['split'][0]['person']=='Wrik' and e['split'][0]['amount']==200,e)
    x=await parse('blah blah nothing')
    ok('parse: unknown text returns null and creates no pending entry',x['r'] is None and x['pend']==0,x)
    async def vp(t):
        return await p.evaluate("t=>vxSplit(t).map(c=>vxParse(c))",t)
    async def v1(t):
        r=await vp(t);return r[0] if r else None
    e=await one('a litre of water');ok('parse: "a litre of water" is 1000 ml',e and e['type']=='water' and e['ml']==1000,e)
    e=await one('drank 1.5 l of water');ok('parse: "drank 1.5 l of water" is 1500 ml',e and e['type']=='water' and e['ml']==1500,e)
    e=await one('weighed in at 69.8');ok('parse: "weighed in at 69.8"',e and e['type']=='weight' and e['kg']==69.8,e)
    r=await vp("drank 500 ml, weight 69.8, paid 340 for lunch from KM split with Wrik, ran 3 km in 14:23, email JSA HR tomorrow 5 PM")
    ok('voice: five clauses, each understood',len(r)==5 and all(r),r)
    ok('voice: run 3 km in 14:23 is an activity with seconds',r[3]=={'kind':'activity','name':'Run','min':14,'sec':23,'km':3},r[3])
    ok('voice: task with date, time and reminder',r[4]['kind']=='todo' and r[4]['title']=='Email JSA HR' and r[4]['time']=='17:00' and r[4]['remind']=='at' and r[4]['due']>'2026',r[4])
    ok('voice: split with two names stays one clause',len(await vp('paid 300 from KM split with Wrik and Dia'))==1)
    for t,k,f in [('took creatine','habit',{'key':'creatine','done':True}),('creatine done','habit',{'key':'creatine','done':True}),('did mobility','habit',{'key':'mobility','done':True}),('no alcohol today','habit',{'key':'alcohol','done':True}),
      ('gym done','habit',{'key':'gym'}),('did pull day','habit',{'key':'gym'}),('played football for an hour','activity',{'name':'Football','min':60}),('swam 30 min','activity',{'name':'Swim','min':30}),
      ('had paneer paratha','meal',{'name':'Paneer paratha'}),('remind me to pay rent on 5th','todo',{'title':'Pay rent'}),('Wrik paid me 100','repay',{'person':'Wrik','amount':100}),('I paid Wrik 50','paid',{'person':'Wrik','amount':50}),
      ('woke up at 6:10','wake',{'time':'06:10'}),('cfa 45','cfa',{'min':45}),('study 30','study',{'min':30})]:
        e=await v1(t);ok('voice: "'+t+'"',e and e['kind']==k and all(e.get(a)==b for a,b in f.items()),e)
    e=await v1('remind me to pay rent on 5th');ok('voice: "on 5th" gives a future date on the 5th',e and e['due'][8:]=='05' and e['due']>'2026-11-29',e)
    for t in ['2 glasses of water','blorp the zang']:
        ok('voice: "'+t+'" is not guessed',await v1(t) is None)
    ok('parse: no page errors',not p.errs,p.errs[:3])
    await c.close();await b.close();await _h.close()
asyncio.run(main())
finish()
