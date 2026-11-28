import asyncio
from playwright.async_api import async_playwright
from PIL import Image
MOCK=open('shots.py').read().split('MOCK = """')[1].split('"""')[0]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        pg=await b.new_page(viewport={'width':300,'height':315})
        await pg.add_init_script(MOCK)
        await pg.goto('file:///home/claude/kittykeys/renderer/index.html')
        await pg.add_style_tag(content="body{background:linear-gradient(180deg,#fbe6d4,#e3edf0)!important}")
        ids=['pepper','orange','tortie','luna','mochi','calico','siamese','tuxedo','silver','ginger','chocolate','blue','cream','smoke','cinnamon']
        ims=[]
        for i in ids:
            await pg.evaluate("i=>window.__listeners.settings(Object.assign({},window.__settings,{coat:i}))",i)
            await pg.evaluate("window.__listeners.input({k:'cur',x:330,y:80})")
            await pg.wait_for_timeout(450)
            f=f'/home/claude/kittykeys/test/c_{i}.png'; await pg.screenshot(path=f); ims.append(Image.open(f))
        w,h=ims[0].size; sh=Image.new('RGB',(w*5,h*3))
        for k,im in enumerate(ims): sh.paste(im,((k%5)*w,(k//5)*h))
        sh.save('/home/claude/kittykeys/test/coats.png'); await b.close()
asyncio.run(main())
