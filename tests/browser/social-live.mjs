import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
if (!process.env.CHROMIUM_PATH) throw new Error('Set CHROMIUM_PATH.');
await mkdir('test-sonuclari/ekran-goruntuleri', {recursive:true});
const b = await chromium.launch({executablePath:process.env.CHROMIUM_PATH, headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
try {
 const p = await b.newPage({viewport:{width:1280,height:720}}); const errors=[]; p.on('pageerror', e=>errors.push(e.message));
 await p.goto(process.env.GAME_URL || 'http://127.0.0.1:3000/',{waitUntil:'domcontentloaded'});
 await p.evaluate(async()=>{ const r=await import('/src/game/rules.ts'); localStorage.setItem(r.STORAGE_KEY,JSON.stringify(r.createInitialCompanyState())); });
 await p.reload({waitUntil:'domcontentloaded'}); await p.locator('[data-start=true]').click();
 await p.getByLabel('Kurye Tableti Aç').click(); await p.getByRole('button',{name:'Akış',exact:true}).click();
 await p.getByRole('button',{name:'Kurgu yayını başlat'}).click(); await p.getByText('Yayında ·', {exact:false}).waitFor();
 await p.getByLabel('Telefonu Kapat').click(); await p.waitForTimeout(12500);
 await p.getByLabel('Kurye Tableti Aç').click(); await p.getByRole('button',{name:'Akış',exact:true}).click();
 const live=p.getByTestId('live-panel'); assert.match(await live.innerText(),/Kurgu takipçi: 2/); assert.match(await live.innerText(),/Yayın geliri: 5 ₺/); assert.match(await live.innerText(),/İzleyici:/);
 await p.screenshot({path:'test-sonuclari/ekran-goruntuleri/22-kurgu-yayin.png'});
 await p.waitForTimeout(1200); await p.reload({waitUntil:'domcontentloaded'}); await p.locator('[data-start=true]').click();
 await p.getByLabel('Kurye Tableti Aç').click(); await p.getByRole('button',{name:'Akış',exact:true}).click();
 assert.match(await p.getByTestId('live-panel').innerText(),/Kurgu takipçi: 2/); await p.getByRole('button',{name:'Kurgu yayını başlat'}).waitFor(); assert.deepEqual(errors,[]);
 console.log('Kurgu yayın başlatma, oyun içi takipçi/gelir/yorum ve yeniden yükleme başarılı.');
} finally { await b.close(); }
