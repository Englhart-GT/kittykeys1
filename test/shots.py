import asyncio, sys
from playwright.async_api import async_playwright
MOCK = """
window.__listeners={};
window.kitty={
 getSettings:()=>Promise.resolve(window.__settings),
 setSettings:()=>{}, onSettings:(cb)=>{window.__listeners.settings=cb},
 onInput:(cb)=>{window.__listeners.input=cb}, onMoveMode:()=>{}, endMove:()=>{}, startMove:()=>{}, quit:()=>{}
};
window.__settings={lang:'ru',coat:'pepper',customCoats:[],size:'big',desk:{},labels:'en',showKeys:true,followCursor:true,sleepAfter:45,privacy:false,greenScreen:false,nap:false};
"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox','--allow-file-access-from-files'])
        pg = await b.new_page(viewport={'width':440,'height':460})
        errs=[]
        pg.on('console', lambda m: errs.append(m.text) if m.type in('error','warning') else None)
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.add_init_script(MOCK)
        await pg.goto('file:///home/claude/kittykeys/renderer/index.html')
        await pg.add_style_tag(content="body{background:linear-gradient(160deg,#9aa0b0,#d8d0bd)!important}")
        await pg.wait_for_timeout(600)
        async def ev(d): await pg.evaluate("d=>window.__listeners.input(d)", d)
        async def shot(n): await pg.screenshot(path=f'/home/claude/kittykeys/test/{n}.png')
        await ev({'k':'cur','x':420,'y':60}); await pg.wait_for_timeout(500); await shot('1_idle_look')
        for code in (35,18,38): 
            await ev({'k':'kd','code':code,'ctrl':False,'alt':False,'meta':False}); await pg.wait_for_timeout(90); await ev({'k':'ku','code':code})
        await ev({'k':'kd','code':46,'ctrl':True,'alt':False,'meta':False})
        await pg.wait_for_timeout(120); await shot('2_typing')
        await ev({'k':'ku','code':46})
        await ev({'k':'md','b':1,'x':5,'y':300}); await pg.wait_for_timeout(250); await shot('3_click')
        await ev({'k':'mu'}); await ev({'k':'wh','dir':1}); await pg.wait_for_timeout(300); await shot('4_scroll')
        await ev({'k':'md','b':1,'x':200,'y':170}); await pg.wait_for_timeout(500); await shot('5_pet')
        await pg.evaluate("window.__listeners.settings(Object.assign({},window.__settings,{privacy:true}))")
        await ev({'k':'tap'}); await pg.wait_for_timeout(500); await shot('6_privacy')
        await pg.evaluate("window.__listeners.settings(Object.assign({},window.__settings,{nap:true}))")
        await pg.wait_for_timeout(2200); await shot('7_nap')
        print('ERR', errs)
        await b.close()
asyncio.run(main())
