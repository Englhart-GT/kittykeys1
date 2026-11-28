import asyncio
from playwright.async_api import async_playwright
MOCK = """
window.__listeners={}; window.__calls=[];
window.kitty={getSettings:()=>Promise.resolve(window.__settings), setSettings:()=>{}, onSettings:(cb)=>{window.__listeners.settings=cb},
 onInput:(cb)=>{window.__listeners.input=cb}, onMoveMode:()=>{}, endMove:()=>{}, startMove:()=>{}, quit:()=>{},
 hover:(h)=>window.__calls.push(['hover',h]), dragStart:()=>window.__calls.push(['drag']), resizeStart:()=>window.__calls.push(['resize']), showMenu:()=>window.__calls.push(['menu'])};
window.__settings={lang:'ru',coat:'orange',customCoats:[],scale:1,desk:{},labels:'en',showKeys:true,followCursor:true,sleepAfter:45,privacy:false,greenScreen:false,nap:false,sound:true,volume:.5};
"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--autoplay-policy=no-user-gesture-required'])
        pg=await b.new_page(viewport={'width':400,'height':420})
        errs=[]; pg.on('console',lambda m: errs.append(m.text) if m.type in('error',) else None); pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.add_init_script(MOCK); await pg.goto('file:///home/claude/kittykeys/renderer/index.html')
        await pg.add_style_tag(content="body{background:linear-gradient(180deg,#fbe6d4,#e3edf0)!important}")
        await pg.wait_for_timeout(500)
        ev=lambda d: pg.evaluate("d=>window.__listeners.input(d)",d)
        await ev({'k':'cur','x':200,'y':50})
        for code in (36,38,34):
            await ev({'k':'kd','code':code,'ctrl':False,'alt':False,'meta':False}); await pg.wait_for_timeout(70); await ev({'k':'ku','code':code})
        await pg.wait_for_timeout(120); await pg.screenshot(path='a_lean.png')
        await pg.wait_for_timeout(1600); await pg.screenshot(path='a_rest.png')
        # slide the mouse: cursor moving right/down
        x=100
        for i in range(14):
            x+=18; await ev({'k':'cur','x':x,'y':100+i*4}); await pg.wait_for_timeout(33)
            if i==10: await pg.screenshot(path='a_mouse.png')
        # hit test: over cat body vs empty corner
        await ev({'k':'cur','x':200,'y':250}); await ev({'k':'cur','x':8,'y':8}); await pg.wait_for_timeout(50)
        calls=await pg.evaluate("window.__calls"); print('hover calls',calls)
        print('grip near class:', await pg.evaluate("document.getElementById('grip').className"))
        print('ERR',errs); await b.close()
asyncio.run(main())
