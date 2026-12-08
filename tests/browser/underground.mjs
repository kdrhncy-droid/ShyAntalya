import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
if (!process.env.CHROMIUM_PATH) throw new Error('Set CHROMIUM_PATH.');
await mkdir('test-sonuclari/ekran-goruntuleri',{recursive:true});
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
try {
 const p=await b.newPage({viewport:{width:1280,height:720}}), errors=[]; p.on('pageerror',e=>errors.push(e.message));
 await p.goto(process.env.GAME_URL || 'http://127.0.0.1:3000/',{waitUntil:'domcontentloaded'});
 await p.evaluate(async()=>{const r=await import('/src/game/rules.ts');const j=await import('/src/game/jobs/underground.ts');const state=j.acceptUndergroundJob(r.createInitialCompanyState(),true).state;localStorage.setItem(r.STORAGE_KEY,JSON.stringify(state));});
 await p.reload({waitUntil:'domcontentloaded'}); await p.locator('[data-start=true]').click();
 await p.getByTestId('underground-hud').waitFor(); await p.getByLabel('Kurye Tableti Aç').click(); await p.getByRole('button',{name:'Asayiş',exact:true}).click();
 await p.getByTestId('underground-job').waitFor(); await p.getByRole('button',{name:'Paketi teslim et'}).click(); await p.getByText('Teslim için hedef noktaya yürümelisin.').waitFor();
 await p.screenshot({path:'test-sonuclari/ekran-goruntuleri/23-riskli-is.png'});
 await p.getByRole('button',{name:'İşi iptal et · teminat kaybolur'}).click(); await p.getByRole('button',{name:'Riskli iş al · 500 ₺ teminat'}).waitFor();
 assert.match(await p.getByTestId('underground-panel').innerText(),/Başarısız 1/);
 await p.getByRole('button',{name:'Riskli iş al · 500 ₺ teminat'}).click(); await p.getByText('İş almak için satıcıya yürümelisin.').waitFor();
 await p.waitForTimeout(1200); await p.reload({waitUntil:'domcontentloaded'}); await p.locator('[data-start=true]').click(); await p.getByLabel('Kurye Tableti Aç').click(); await p.getByRole('button',{name:'Asayiş',exact:true}).click();
 assert.match(await p.getByTestId('underground-panel').innerText(),/Başarısız 1/); assert.deepEqual(errors,[]);
 console.log('Hazırlanmış iş: HUD, uzak teslim reddi, iptal, uzaktan iş alma reddi ve kayıt başarılı.');
} finally { await b.close(); }
