import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
if (!process.env.CHROMIUM_PATH) throw new Error('Set CHROMIUM_PATH to an installed Chromium executable.');
await mkdir('test-sonuclari/ekran-goruntuleri', { recursive: true });
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:1280,height:720}});let errs=[];p.on('pageerror',e=>errs.push(e.message));await p.goto(process.env.GAME_URL || 'http://127.0.0.1:3000/',{waitUntil:'domcontentloaded'});await p.waitForTimeout(1200);await p.evaluate(async()=>{const r=await import('/src/game/rules.ts');const s=await import('/src/game/interactions/security.ts');let state=r.createInitialCompanyState();state=s.acquireWeapon(state,'dealer',true).state;state=s.buyContraband(state,true).state;localStorage.setItem(r.STORAGE_KEY,JSON.stringify(state));});await p.reload({waitUntil:'domcontentloaded'});await p.locator('[data-start=true]').click();await p.keyboard.press('f');await p.getByLabel('Araca Bin').waitFor({timeout:25000});
const pos=async()=>p.locator('main').evaluate(el=>({x:+el.dataset.playerX,z:+el.dataset.playerZ,h:+el.dataset.playerHeading}));let location=await pos();console.log('spawn',location);
// Steering in short pulses tolerates software-renderer frame rate and telemetry latency.
for (let i=0; i<100; i++) {
  location=await pos(); const dx=-11.2-location.x, dz=55-location.z;
  if (Math.hypot(dx,dz)<2.5) break;
  const desired=Math.atan2(-dx,-dz);
  const error=Math.atan2(Math.sin(desired-location.h),Math.cos(desired-location.h));
  const key=Math.abs(error)>.25 ? (error<0?'d':'a') : 'w';
  await p.keyboard.down(key); await p.waitForTimeout(key==='w'?240:90); await p.keyboard.up(key); await p.waitForTimeout(250);
}
location=await pos(); console.log('near officer',location); assert.ok(Math.hypot(location.x+11.2,location.z-55)<4, 'failed to reach officer');
await p.getByText('Polis GBT sorgulaması').waitFor({timeout:25000});await p.screenshot({path:'test-sonuclari/ekran-goruntuleri/13-polis-sorgulama.png'});await p.keyboard.press('Tab');await p.getByRole('button',{name:'Asayiş',exact:true}).click();await p.getByTestId('security-panel').waitFor();assert.match(await p.getByTestId('security-panel').innerText(),/Sorgulama: 1/);await p.getByText(/Yasaklı eşya bulundu/).waitFor();assert.match(await p.getByTestId('security-panel').innerText(),/Kayıt: 1/);await p.screenshot({path:'test-sonuclari/ekran-goruntuleri/14-asayis-kaydi.png'});await p.getByLabel('Ana Ekrana Dön').click();await p.getByRole('button',{name:'Çanta',exact:true}).click();const bag=await p.getByTestId('inventory-backpack').innerText();assert.ok(!bag.includes('Silah') && !bag.includes('Yasaklı madde'), 'items should be confiscated');await p.waitForTimeout(1200);await p.reload({waitUntil:'domcontentloaded'});await p.locator('[data-start=true]').click();await p.keyboard.press('Tab');await p.getByRole('button',{name:'Asayiş',exact:true}).click();assert.match(await p.getByTestId('security-panel').innerText(),/Sorgulama: 1/);assert.deepEqual(errs,[]);console.log('Gerçek NPC yanına yürüyüş, yasaklı eşyalarla otomatik arama, el koyma ve kalıcı suç kaydı başarılı.');await b.close();
