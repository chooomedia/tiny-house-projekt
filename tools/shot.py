import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        # Playwright-Chromium statt festem Chrome-Pfad (Linux-Annahme entfernt)
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        pg=await b.new_page(viewport={'width':1280,'height':760})
        errs=[]
        pg.on('pageerror',lambda e: errs.append('PAGEERR '+str(e)))
        pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
        await pg.goto('http://localhost:8765/index.html')
        await pg.wait_for_timeout(9000); await pg.screenshot(path='a.png')
        await pg.click('#bMir'); await pg.wait_for_timeout(3000); await pg.screenshot(path='b.png')
        await pg.click('button[data-v="nah"]'); await pg.wait_for_timeout(3000); await pg.screenshot(path='c.png')
        await pg.click('#bPar'); await pg.evaluate("()=>{const e=document.getElementById('p_kr');e.value=3;e.dispatchEvent(new Event('input',{bubbles:true}))}")
        await pg.click('button[data-v="ecke"]'); await pg.wait_for_timeout(4000); await pg.screenshot(path='d.png')
        print('\n'.join(errs[:20]))
        await b.close()
asyncio.run(main())
