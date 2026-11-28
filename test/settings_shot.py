import asyncio
from playwright.async_api import async_playwright
MOCK="""
(function(){
 let S={lang:'ru',labels:'ru',coat:'pepper',customCoats:[],size:'big',desk:{caseColor:'#2b2b2d',keyColor:'#f7f5ee',modColor:'#dcd8ca',accentColor:'#f5a23c',mouseColor:'#fbfaf5'},showKeys:true,followCursor:true,sleepAfter:45,privacy:false,greenScreen:false,nap:false,autoStart:false};
 let cb=null;
 window.kitty={getSettings:()=>Promise.resolve(S),
  setSettings:(p)=>{ if(p.desk) p.desk=Object.assign({},S.desk,p.desk); S=Object.assign({},S,p); setTimeout(()=>cb&&cb(S),0)},
  onSettings:(f)=>{cb=f}, onInput:()=>{}, onMoveMode:()=>{}, endMove:()=>{}, startMove:()=>{}, quit:()=>{}};
})();
"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        pg=await b.new_page(viewport={'width':1000,'height':1500})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
        await pg.add_init_script(MOCK)
        await pg.goto('file:///home/claude/kittykeys/settings/settings.html')
        await pg.wait_for_timeout(900)
        await pg.click('#newCoat'); await pg.wait_for_timeout(200)
        await pg.fill('#e_base','#7a5cff') if False else None
        await pg.evaluate("()=>{const i=document.querySelector('#e_base'); i.value='#6c8cff'; i.dispatchEvent(new Event('input',{bubbles:true}))}")
        await pg.click('#e_save'); await pg.wait_for_timeout(400)
        await pg.click('#lang button[data-v=en]'); await pg.wait_for_timeout(500)
        await pg.screenshot(path='settings_en.png', full_page=True)
        print('ERR',errs)
        await b.close()
asyncio.run(main())
