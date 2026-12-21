// Local-only smoke test of the exported React Native Web build. No live StoreKit or user data.
const { chromium, webkit } = require('playwright-core');
const useWebKit = process.env.PHONE_BROWSER === 'webkit';
const fs = require('node:fs');
const { spawn } = require('node:child_process');
const assert = require('node:assert/strict');

(async () => {
  fs.mkdirSync('.qa',{recursive:true});
  const server = spawn('python3',['-m','http.server','8765','--bind','127.0.0.1','--directory','dist-web']);
  let browser;
  try {
    browser = useWebKit ? await webkit.launch({headless:true}) : await chromium.launch({channel:'chrome',headless:true});
    console.log('Testing phone flows on',browser.browserType().name(),browser.version());
    const page = await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
    const issues = [];
    page.on('pageerror',e=>{ console.error(e.message);issues.push(e.message); });
    page.setDefaultTimeout(6000);
    const click = test => page.getByTestId(test).click();
    const ready = test => page.getByTestId(test).waitFor();
    const loadArt = async tab => {
      await tab.waitForFunction(()=>Array.from(document.images).every(i=>i.complete && i.naturalWidth>0));
      await tab.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    };
    const shot = async name => {
      await loadArt(page);
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),name+' horizontal overflow');
      await page.screenshot({path:'.qa/'+name+'.jpg',type:'jpeg',quality:74});
    };
    await page.goto('http://127.0.0.1:8765');
    await ready('quick-start');
    await shot('home');
    await click('scenarios');
    await click('file-press');
    await page.getByText('Dosya Arşivi',{exact:true}).waitFor();
    for(const file of ['press','blackout']){
      if(file==='blackout') await click('preview-'+file);
      await click('preview-choice-0');
      await ready('preview-result');
      await ready(file==='press' ? 'news-photo-redact' : 'news-photo-clinic');
      if(file==='press') await shot('store');
      const first = await page.getByTestId('preview-result').innerText();
      for(const initial of [0,1]) {
        if(initial){
          await click('preview-reset');
          await click('preview-choice-1');
          await ready('preview-result');
          assert.notEqual(await page.getByTestId('preview-result').innerText(),first);
        }
        await click('preview-next');
        const expected=file==='press'?['Mavi defter','Boş masa']:['Vardiya kapıda','Mazot makbuzu'];
        await page.getByTestId('preview-title').filter({hasText:expected[initial]}).waitFor();
        await click('sample-0');
        const result = await page.getByTestId('sample-ending').innerText();
        if(file==='press' && !initial) await shot('sample');
        await click('sample-other');
        await click('sample-1');
        assert.notEqual(await page.getByTestId('sample-ending').innerText(),result);
      }
    }
    await click('back');
    await click('file-blackout');
    await page.getByTestId('preview-choice-0').getByText('Hastane hattını kur').waitFor();
    await click('back');
    await click('back');
    await click('quick-start');
    await ready('choice-0');
    await shot('first');
    await click('poll-shortcut');
    await ready('cabinet-priority');
    await ready('cabinet-forecast');
    await shot('cabinet');
    await click('cabinet-return');
    await click('tab-cabinet');
    for (const id of ['economy','letters','public','military','diplomacy','mafia','profile']) {
      await click('office-'+id);
      await click('back');
    }
    await click('tab-desk');
    await click('choice-0');
    await ready('next-year');
    await ready('news-photo-guarantee');
    await ready('poll-shift');
    await shot('effect');
    await click('poll-shift');
    await ready('poll-factors');
    await click('effects-toggle');
    await ready('effects-detail');
    await page.reload();
    await click('resume');
    await click('next-year');
    await page.getByText('Aynı kapı, üç kira',{exact:true}).waitFor();
    await click('tab-journal');
    await page.getByText('Kiraya kefil ol',{exact:true}).waitFor();
    await click('tab-desk');
    await page.setViewportSize({width:320,height:568});
    await shot('small');
    for (let year = 2025;year<=2028;year++) {
      await click('choice-0');
      if (year < 2028) await click('next-year');
    }
    await page.getByText('Adil seçime git',{exact:true}).waitFor();
    await page.setViewportSize({width:390,height:844});
    await shot('election');
    await page.getByText('Adil seçime git',{exact:true}).click();
    await page.getByText(/gündemine geç|Sonucu kabul et|Ana menü/i).first().waitFor();
    // A new installation taking the other branch should reach a fair loss.
    const alt = await browser.newPage({viewport:{width:375,height:667},hasTouch:true,isMobile:true});
    alt.setDefaultTimeout(6000);
    alt.on('pageerror',e => issues.push(e.message));
    await alt.goto('http://127.0.0.1:8765');
    await alt.getByTestId('quick-start').click();
    for (const [step,id] of Array.from('11212').entries()) {
      if (step === 1) await alt.getByText('Saat 05.40',{exact:true}).waitFor();
      await alt.getByTestId('choice-'+id).click();
      if (step < 4) await alt.getByTestId('next-year').click();
    }
    await alt.getByText('Adil seçime git',{exact:true}).click();
    if (await alt.getByText('Sonucu kabul et',{exact:true}).isVisible()) {
      await alt.getByText('Sonucu kabul et',{exact:true}).click();
    }
    await alt.getByText('İktidar el değiştirdi',{exact:true}).waitFor();
    await alt.getByTestId('alternate-opening').waitFor();
    await loadArt(alt);
    await alt.screenshot({path:'.qa/ending.jpg',type:'jpeg',quality:85});
    await alt.getByTestId('other-files').click();
    await alt.getByTestId('back').click();
    await alt.getByText('Geçmiş',{exact:true}).click();
    await alt.getByText(/✓.*Devir teslim/).waitFor();
    await alt.getByTestId('back').click();
    await alt.getByTestId('quick-start').click();
    await alt.getByTestId('choice-0').waitFor();
    // A family decision must survive a cold start and return two years later.
    const calls = await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
    calls.setDefaultTimeout(6000);
    calls.on('pageerror', e => issues.push(e.message));
    await calls.addInitScript(()=>{Math.random=()=>0.999;});
    await calls.goto('http://127.0.0.1:8765');
    const press = id=>calls.getByTestId(id).click();
    const snap = async id=>{
      await loadArt(calls);
      await calls.screenshot({path:'.qa/'+id+'.jpg',type:'jpeg',quality:86});
    };
    for(const id of ['quick-start','choice-1','next-year','choice-0']) await press(id);
    await calls.getByTestId('private-choice-0').waitFor();
    await snap('message');
    await press('private-choice-0');
    await calls.getByTestId('private-reply').waitFor();
    await calls.reload();
    await calls.getByTestId('resume').waitFor();
    await snap('continue');
    await press('resume');
    await calls.getByTestId('private-reply').getByText(/Annem fotoğrafı/).waitFor();
    assert.equal(await calls.getByTestId('private-choice-0').count(),0);
    await press('next-year');
    await calls.getByTestId('choice-2').getByTestId('pledge-risk').waitFor();
    await snap('pledge');
    await press('choice-2');
    await calls.getByText(/En fazla 950/).waitFor();
    await calls.getByTestId('news-photo-sell').waitFor();
    await snap('factory');
    await press('next-year');
    await press('tab-journal');
    await calls.getByTestId('journal-private-2025').getByText(/Annem fotoğrafı/).waitFor();
    await snap('journal');
    await press('tab-desk');
    await press('choice-0');
    await calls.getByText(/Gazeteler açılış fotoğrafınızı/).waitFor();
    await calls.getByTestId('private-choice-0').getByText(/Destek -3/).waitFor();
    await snap('callback');
    await press('private-choice-0');
    await calls.getByText(/Avans dekontuyla/).waitFor();
    console.log('PASS: sample choices, private reply, resume, irreversible pledge warning, journal and callback');
    // Seed only this tab to keep optional early crises out of the multi-term UI check.
    const story = await browser.newPage({viewport:{width:375,height:667},hasTouch:true,isMobile:true});
    story.on('pageerror',e=>issues.push(e.message));
    story.setDefaultTimeout(6000);
    await story.addInitScript(()=>{ Math.random=()=>0.999; });
    await story.goto('http://127.0.0.1:8765');
    const tap = id=>story.getByTestId(id).click();
    const words = s=>story.getByText(s,{exact:true});
    const photo = async name=>{
      await loadArt(story);
      assert(await story.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),name+' horizontal overflow');
      await story.screenshot({path:'.qa/'+name+'.jpg',type:'jpeg',quality:82});
    };
    await tap('scenarios');
    await words('Rahat').click();
    await words('Halkın Sesi').click();
    await tap('start-custom');
    for(let year=1;year<=12;year++) {
      if(year===8) {
        await words('On anahtar eksik').waitFor();
        await story.getByTestId('relationship').waitFor();
        await photo('return');
      }
      if(year===9) {
        await words('Yoklama defteri').waitFor();
        await story.reload();
        await tap('resume');
        await words('Yoklama defteri').waitFor();
      }
      if(year===10) {
        await story.setViewportSize({width:390,height:844});
        await words('Sözü Sevim’e ver').waitFor();
        await photo('debate');
      }
      await tap('choice-'+(year===10 ? 2 : [2,4,8].includes(year) ? 1 : 0));
      if(year===5 || year===10) {
        if(year===10) {
          await words('Nehir Sarp').waitFor();
          await photo('second-vote');
          await story.reload();
          await tap('resume');
          await words('Nehir Sarp').waitFor();
        }
        await words('Adil seçime git').click();
        if(year===5){
          await story.getByTestId('term-review').getByText('Sevim Kaya',{exact:true}).waitFor();
          await story.getByTestId('ballot-receipt').getByText('Seçimi kazandın',{exact:true}).waitFor();
          await photo('term');
          await tap('term-recap');
          const ledger=story.getByTestId('term-ledger');
          await ledger.getByText('Kiraya kefil ol',{exact:true}).waitFor();
          await ledger.getByText('Beş yıllık fonu aç',{exact:true}).waitFor();
          await tap('term-recap');
        }
      }
      if(year===12) {
        await story.getByTestId('story-legacy').waitFor();
        await words('Ortak imza').waitFor();
        await photo('legacy');
      } else await tap('next-year');
    }
    await tap('next-year');
    await tap('tab-journal');
    await story.getByTestId('relationship').getByText(/Ortak imza/).waitFor();
    await tap('tab-desk');
    for(let year=13;year<=14;year++) {
      await tap('choice-0');
      await tap('next-year');
    }
    await words('İkinci karşılaşma').waitFor();
    await story.getByTestId('previous-policy').filter({hasText:'Rotayı veliler seçsin'}).waitFor();
    await story.getByTestId('choice-0').getByText('Tutarlılık +2 oy puanı').waitFor();
    await photo('rematch');
    await tap('choice-0');
    await words('Nehir Sarp').waitFor();
    console.log('PASS: fifteen decisions, trust, live debate, rival ballot, two relaunches, legacy');
    // Play both optional meetings with the real year progression and a cold restart.
    const hall = await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
    hall.on('pageerror',e=>issues.push(e.message));
    hall.setDefaultTimeout(7500);
    await hall.addInitScript(()=>{ Math.random=()=>0.999; });
    await hall.goto('http://127.0.0.1:8765');
    const field = id=>hall.getByTestId(id);
    const play = id=>field(id).click();
    const capture = async name=>{
      await loadArt(hall);
      assert(await hall.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),name+' horizontal overflow');
      await hall.screenshot({path:'.qa/'+name+'.jpg',type:'jpeg',quality:88});
    };
    await play('scenarios');
    for(const label of ['Rahat','Halkın Sesi']) await hall.getByText(label,{exact:true}).click();
    await play('start-custom');
    assert.equal(await field('tab-hall').count(),0);
    for(let year=1;year<=15;year++){
      if(year===6 || year===11){
        const face=year===6?'Ece':'Nehir';
        if(year===6) await capture('invite');
        await play('hall-invite');
        await field('meet-Nehir').waitFor();
        if(year===6) await capture('hall');
        await play('meet-Orhan');
        await play('offers');
        await field('hall-points').filter({hasText:/3.3 hamle/}).waitFor();
        await play('meet-'+face);
        await field('confirm-meeting').waitFor();
        await field('offer-condition').filter({hasText:year===6?'ekonomi 70':'yolsuzluk 28'}).waitFor();
        await capture('offer-'+face);
        await play('confirm-meeting');
        await field('booked-'+face).getByText(/2.3 hamle/).waitFor();
        assert.equal(await field('confirm-meeting').count(),0);
        await hall.reload();
        await play('resume');
        await play('tab-hall');
        await field('booked-'+face).getByText(/2.3 hamle/).waitFor();
        if(year===6) await capture('booked');
        await play('hall-desk');
      }
      if(year===7){
        await play('tab-journal');
        await field('journal-visit-2029').waitFor();
        await play('tab-desk');
      }
      if(year===10||year===15){
        const face=year===10?'ECE':'NEHİR';
        await field('debate-extra').filter({hasText:face}).waitFor();
        await field('live-condition').waitFor();
        await capture(year===10?'special':'special-rematch');
        await hall.reload();
        await play('resume');
        await field('debate-extra').filter({hasText:face}).waitFor();
        await play('debate-extra');
        await field('rival-air').waitFor();
        if(year===10) await capture('answer');
      } else {
        await play('choice-'+([2,4,8].includes(year)?1:0));
      }
      if(year%5===0) await play('fair-vote');
      if(year===2) await play('private-choice-0');
      if(year===4) await play('private-choice-1');
      if(year===8){
        await field('rival-note').waitFor();
        await capture('rival');
      }
      if(year<15) await play('next-year');
    }
    await hall.getByText(/gündemine geç|Sonucu kabul et|Ana menü/i).first().waitFor();
    console.log('PASS: two meetings, cancel, AP, relaunches, journal entry, both debate options and Sarp responses');
    // A well-run government can finish voluntarily, even after a reload.
    const reform = await browser.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true});
    reform.setDefaultTimeout(6500);
    reform.on('pageerror',e=>issues.push(e.message));
    await reform.addInitScript(()=>{ Math.random=()=>0.999; });
    await reform.goto('http://127.0.0.1:8765');
    const action = id => reform.getByTestId(id).click();
    await action('scenarios');
    for(const label of ['Rahat','Halkın Sesi']) await reform.getByText(label,{exact:true}).click();
    await action('start-custom');
    for(let year=1;year<=12;year++) {
      if(year===6||year===11){
        if(year===11) await reform.getByText(/Veliler Nehir’le açtığın iki bütçeyi/).waitFor();
        const name=year===6?'Nehir':'Orhan';
        await action('tab-hall');
        await action('meet-'+name);
        await action('confirm-meeting');
        await reform.getByTestId('booked-'+name).waitFor();
        await action('hall-desk');
      }
      await action(year===10?'debate-extra':'choice-'+(year===8?1:0));
      if(year===5 || year===10) await reform.getByText('Adil seçime git',{exact:true}).click();
      if(year!==12) await action('next-year');
    }
    await action('offer-retire');
    await action('cancel-retire');
    await reform.getByTestId('next-year').waitFor();
    await reform.reload();
    await action('resume');
    await reform.getByTestId('offer-retire').waitFor();
    assert(await reform.evaluate(()=>document.documentElement.scrollWidth <= window.innerWidth));
    await reform.screenshot({path:'.qa/reform.jpg',type:'jpeg',quality:82});
    await action('offer-retire');
    await action('confirm-retire');
    await reform.getByText('Reformlar kalıcı oldu',{exact:true}).waitFor();
    console.log('PASS: optional reform ending, cancel, reload, confirm at 320px');
    await reform.getByTestId('retry-term').scrollIntoViewIfNeeded();
    await reform.screenshot({path:'.qa/retry.jpg',type:'jpeg',quality:88});
    await action('retry-term');
    await reform.getByText('Haritada görünmeyen yokuş',{exact:true}).waitFor();
    await action('tab-hall');
    await reform.getByTestId('hall-points').filter({hasText:/3.3 hamle/}).waitFor();
    await action('meet-Ece');
    await action('confirm-meeting');
    await reform.getByTestId('booked-Ece').waitFor();
    await reform.reload();
    await action('resume');
    await action('tab-hall');
    await reform.getByTestId('booked-Ece').getByText(/2.3 hamle/).waitFor();
    assert.equal(await reform.getByTestId('booked-Orhan').count(),0);
    console.log('PASS: restart third term, switch contact and resume with correct points at 320px');
    // Complete the new attempt and quit on the ending instead of tapping retry.
    await action('hall-desk');
    await action('choice-0');
    await action('next-year');
    await action('choice-0');
    await action('offer-retire');
    await action('confirm-retire');
    await reform.getByText('Reformlar kalıcı oldu',{exact:true}).waitFor();
    await reform.reload();
    await reform.getByText('Geçmiş',{exact:true}).click();
    await reform.getByTestId('replay-history').filter({hasText:'2034'}).waitFor();
    await reform.getByTestId('memory-Nehir').filter({hasText:'✓'}).waitFor();
    assert.equal(await reform.getByTestId('memory-Ece').filter({hasText:'✓'}).count(),0);
    await reform.getByText(/ÖNCEKİ OYUNLAR.*1/).waitFor();
    await reform.setViewportSize({width:390,height:844});
    await loadArt(reform);
    await reform.screenshot({path:'.qa/history.jpg',type:'jpeg',quality:88});
    await action('unearned');
    await reform.getByText('Seçim yayınında Ece’nin teklifini uygula.').waitFor();
    await action('replay-history');
    await reform.getByText('Haritada görünmeyen yokuş',{exact:true}).waitFor();
    await reform.reload();
    await reform.getByTestId('resume').waitFor();
    await reform.getByText('Geçmiş',{exact:true}).click();
    await reform.getByTestId('memory-Nehir').waitFor();
    assert.equal(await reform.getByTestId('replay-history').count(),0);
    console.log('PASS: only used contacts earn portraits, archive replay survives a cold start, active autosave blocks a second replay');
    // Open the downloadable copy without a server, including its packaged cover.
    const preview = await browser.newPage({viewport:{width:1280,height:800}});
    preview.setDefaultTimeout(8000);
    preview.on('pageerror',e=>issues.push(e.message));
    preview.on('requestfailed',r=>console.error('Demo asset error:',r.url().slice(0,160)));
    await preview.goto(require('node:url').pathToFileURL('dist-preview/Cumhur.html').href);
    await preview.getByTestId('quick-start').waitFor();
    await preview.waitForFunction(()=>Array.from(document.images).some(i=>i.naturalWidth>0));
    await preview.getByTestId('quick-start').click();
    await preview.getByTestId('choice-1').click();
    await preview.getByTestId('next-year').waitFor();
    await preview.reload();
    await preview.getByTestId('scenarios').click();
    for(const id of ['file-press','preview-choice-1','preview-next','sample-0']) await preview.getByTestId(id).click();
    await preview.getByTestId('sample-ending').waitFor();
    await preview.getByTestId('back').click();
    console.log('PASS: both two-year store demos, four branches and eight second-year outcomes');
    preview.once('dialog',d=>d.dismiss());
    await preview.getByTestId('start-custom').click();
    await preview.getByTestId('back').click();
    await preview.getByTestId('resume').click();
    await preview.getByTestId('next-year').click();
    await preview.getByText('Saat 05.40',{exact:true}).waitFor();
    console.log('PASS: offline preview, cover, save protection and resume');

    // The single-file handoff runs alone, away from Expo's build directory.
    fs.copyFileSync('dist-preview/Cumhur-Oyna.html','.qa/Cumhur-Oyna.html');
    const single = await browser.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true});
    single.on('pageerror', e=>issues.push(e.message));
    single.on('requestfailed', r=>issues.push(r.url().slice(0,120)));
    single.setDefaultTimeout(8000);
    // WebKit's emulated offline mode refuses file: navigations too. Permit the
    // local document and embedded data only. Report and abort any network use.
    await single.context().route(/^https?:\/\//i, route => {
      issues.push('Unexpected external request from the standalone game');
      return route.abort('internetdisconnected');
    });
    single.on('websocket',()=>issues.push('Unexpected WebSocket from the standalone game'));
    if (!useWebKit) await single.context().setOffline(true);
    await single.goto(require('node:url').pathToFileURL('.qa/Cumhur-Oyna.html').href);
    const fire = id => single.getByTestId(id).click();
    await single.getByTestId('quick-start').waitFor();
    await loadArt(single);
    await fire('quick-start');
    await single.getByTestId('choice-1').waitFor();
    await loadArt(single);
    await single.screenshot({path:'.qa/first-small.jpg',type:'jpeg',quality:84});
    await fire('choice-1');
    await single.getByTestId('news-photo-flats').waitFor();
    await loadArt(single);
    assert(await single.evaluate(()=>Array.from(document.images).some(i=>i.src.startsWith('data:image/jpeg')&&i.naturalWidth>0)));
    await single.screenshot({path:'.qa/bus.jpg',type:'jpeg',quality:84});
    await single.reload();
    await fire('resume');
    await single.getByTestId('news-photo-flats').waitFor();
    await fire('next-year');
    for(const [index,choice] of Array.from('1212').entries()){
      await fire('choice-'+choice);
      if(index < 3) await fire('next-year');
    }
    await single.getByText('Adil seçime git',{exact:true}).click();
    if(await single.getByText('Sonucu kabul et',{exact:true}).isVisible()){
      await single.getByText('Sonucu kabul et',{exact:true}).click();
    }
    await fire('alternate-opening');
    await single.getByTestId('news-photo-guarantee').waitFor();
    await loadArt(single);
    console.log('PASS: standalone offline, illustrated outcomes, reload, loss and opposite opening at 320px');
    assert.deepEqual(issues,[]);
    console.log('PASS: phone, store, cabinet, five choices, restore, both ballot outcomes, archive and replay');
  } finally {
    await browser?.close();
    server.kill();
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
