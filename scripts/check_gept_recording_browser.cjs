'use strict';
// Synthetic speaking data and audio only; the real Apps Script endpoint is never contacted.
const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('playwright');
const origin='https://gept-recording.test';
const api='https://script.google.com/macros/s/AKfycbzFOHfIic9mrBdJEw69B5IINKacgAlr7Ivxk9p1qIHfAR-RDeQUXN8508vn85RxmoD9zw/exec';
const body=path.join(__dirname,'../tools/gept-speaking.html');
const speakingData={title:'Synthetic practice',level:'Test',repeat:Array(5).fill('This is a synthetic prompt.'),read_sent:['This sentence is for testing.'],passage:'This passage is for testing.',qa:Array(7).fill('Is this a test?')};
function reply(channel,message){return '<script>parent.postMessage('+JSON.stringify({channel,ok:true,...message})+','+JSON.stringify(origin)+')</script>';}
async function run(browser,width){
 const context=await browser.newContext({viewport:{width,height:844},isMobile:width<500,hasTouch:width<500});
 const posts=[],errors=[],dialogs=[];
 try{
  await context.route('**/*',async route=>{
   const req=route.request(),url=new URL(req.url());
   if(url.origin===origin&&url.pathname==='/tools/gept-speaking.html')return route.fulfill({path:body,contentType:'text/html; charset=utf-8'});
   if(url.origin+url.pathname===api&&req.method()==='GET'&&url.searchParams.get('api')==='speaking-data')
    return route.fulfill({contentType:'text/html',body:reply(url.searchParams.get('channel'),{apiToken:'synthetic-token',data:speakingData})});
   if(url.origin+url.pathname===api&&req.method()==='POST'){
    const data=new URLSearchParams(req.postData());assert.equal(data.get('api'),'submit-speaking');
    const payload=JSON.parse(data.get('payload'));posts.push(payload);
    return route.fulfill({contentType:'text/html',body:reply(data.get('channel'),{result:{title:'Synthetic result',audioUploaded:payload.recordings.length}})});
   }
   return route.abort();
  });
  await context.addInitScript(()=>{
   if(location.hostname!=='gept-recording.test')return;
   const f=window.fixture={deny:true,mode:'empty',speechError:false,initError:false,requests:0,streams:[],events:[],stale:[]};
   // Real PCM/WAV data with different nonempty bytes for the retry cases.
   function wav(freq){
    const samples=8000,buf=new ArrayBuffer(44+samples*2),v=new DataView(buf);let p=0;
    function str(s){for(const c of s)v.setUint8(p++,c.charCodeAt(0))}
    function u16(x){v.setUint16(p,x,true);p+=2}function u32(x){v.setUint32(p,x,true);p+=4}
    str('RIFF');u32(36+samples*2);str('WAVE');str('fmt ');u32(16);u16(1);u16(1);u32(8000);u32(16000);u16(2);u16(16);str('data');u32(samples*2);
    for(let i=0;i<samples;i++){v.setInt16(p,Math.round(Math.sin(2*Math.PI*freq*i/8000)*3000),true);p+=2}
    return new Blob([buf],{type:'audio/wav'});
   }
   Object.defineProperty(navigator,'mediaDevices',{value:{getUserMedia:async()=>{
    f.requests++;f.events.push('mic');
    if(f.deny)throw new DOMException('Denied for test','NotAllowedError');
    const track={readyState:'live',stop(){this.readyState='ended';f.events.push('track-stop')}};
    const s={track,getTracks:()=>[track],getAudioTracks:()=>[track]};f.streams.push(s);return s;
   }}});
   window.MediaRecorder=class{
    static isTypeSupported(){return true}
    constructor(stream){if(f.initError)throw Error('cannot create recorder');this.stream=stream;this.state='inactive';this.mimeType='audio/wav';f.events.push('recorder-ready')}
    start(){assertLive(this.stream);this.state='recording';f.events.push('start');this.mode=f.mode}
    stop(){
     this.state='inactive';f.events.push('stop');
     const data=this.mode==='empty'?new Blob([]):wav(this.mode==='first'?440:880);
     // MediaRecorder dispatches final data and stop asynchronously; keep the same order.
     setTimeout(()=>{if(this.mode==='error')this.onerror?.(new Error('fake capture error'));this.ondataavailable?.({data});this.onstop?.()},10);
    }
   };
   function assertLive(s){if(s.track.readyState!=='live')throw Error('stream was already released')}
   window.SpeechSynthesisUtterance=class{constructor(text){this.text=text}};
   Object.defineProperty(window,'speechSynthesis',{value:{
    cancel(){},speak(u){f.events.push('speak');setTimeout(()=>f.speechError?u.onerror?.():u.onend?.(),10)}
   }});
   window.SpeechRecognition=class{
    start(){const result=[{transcript:f.mode+' transcript'}];result.isFinal=true;const cb=this.onresult;cb?.({resultIndex:0,results:[result]});f.stale.push(()=>cb?.({resultIndex:0,results:[result]}))}
    stop(){}
   }
  });
  const page=await context.newPage();page.setDefaultTimeout(5000);
  page.on('pageerror',e=>errors.push(e.message));page.on('dialog',async dialog=>{dialogs.push(dialog.message());await dialog.accept()});
  await page.clock.install({time:new Date('2026-12-30T04:00:00Z')});
  await page.goto(origin+'/tools/gept-speaking.html?name=Synthetic&class=Test&set=1&api='+encodeURIComponent(api));
  await page.locator('#flow_repeat_1').waitFor();const loc=s=>page.locator(s);
  const tap=async s=>width<500?loc(s).tap():loc(s).click();
  const txt=s=>loc(s).textContent();
  const state=()=>page.evaluate(()=>({events:fixture.events.slice(),requests:fixture.requests,live:fixture.streams.filter(x=>x.track.readyState==='live').length}));
  const set=values=>page.evaluate(v=>Object.assign(fixture,v),values);
  const progress=async n=>assert.equal(await txt('#progressText'),n+' / 13 已錄音');
  const play=async s=>page.locator(s).evaluate(async a=>{
   if(a.readyState<2){await new Promise((ok,bad)=>{a.addEventListener('loadeddata',ok,{once:true});a.addEventListener('error',()=>bad(a.error),{once:true});a.load()})}
   await a.play();const duration=a.duration;a.pause();return duration;
  });
  const checkStop=async s=>{await tap(s);await page.clock.runFor(30);assert.equal((await state()).live,0,'stream stops');assert.equal(await loc('#submitBtn').isEnabled(),true)};
  assert.equal(await loc('#micTestBtn').isVisible(),true);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'no horizontal overflow');
  await page.clock.runFor(1200);assert.equal(await txt('#timer'),'10:00','no timer before preflight');
  await tap('#flow_repeat_1');await page.clock.runFor(3000);
  assert.match(await txt('#flowstate_repeat_1'),/無法使用麥克風.*重試/);
  assert.equal((await state()).events.includes('speak'),false,'permission denial before either reading');
  assert.equal(await txt('#timer'),'10:00');
  await tap('#readingFlowBtn');await page.clock.runFor(3000);
  assert.match(await txt('#readingFlowStatus'),/無法使用麥克風.*重試/);assert.equal(await txt('#timer'),'10:00');
  await set({deny:false,initError:true});
  await tap('#flow_qa_1');await page.clock.runFor(3000);
  assert.match(await txt('#flowstate_qa_1'),/無法建立錄音.*重試/);assert.equal((await state()).live,0);
  assert.equal((await state()).events.includes('speak'),false,'recorder construction failure before playback');
  await set({initError:false});await tap('#micTestBtn');await page.clock.runFor(20);
  assert.match(await txt('#micStatus'),/可使用麥克風/);assert.equal((await state()).live,0);assert.equal(await txt('#timer'),'10:00');
  // Speech/playback error stops the already-acquired stream and clears buttons.
  await set({speechError:true});await tap('#flow_repeat_1');await page.clock.runFor(200);
  assert.match(await txt('#flowstate_repeat_1'),/語音播放失敗/);assert.equal((await state()).live,0);
  assert.equal(await loc('#flow_repeat_1').isEnabled(),true);
  await set({speechError:false,mode:'empty',events:[]});const before=(await state()).requests;
  await tap('#flow_repeat_1');await page.clock.runFor(2000);
  assert.deepEqual((await state()).events,['mic','recorder-ready','speak','speak','start']);
  assert.equal((await state()).requests,before+1,'one stream, not another permission request after stimulus');
  assert.match(await txt('#state_repeat_1'),/錄音中/);assert.equal(await loc('#readingFlowBtn').isEnabled(),false);
  assert.equal(await loc('#submitBtn').isEnabled(),false);
  await checkStop('#rec_repeat_1');await progress(0);assert.match(await txt('#state_repeat_1'),/這題沒有錄到聲音/);
  assert.match(await txt('#flowstate_repeat_1'),/這題沒有錄到聲音/);assert.equal(await loc('#audio_repeat_1').isVisible(),false);
  assert.equal(await txt('#tr_repeat_1'),'尚未辨識到文字');
  await tap('#submitBtn');assert.match(dialogs.at(-1),/尚未錄到任何答案/);assert.equal(posts.length,0);
  // A successful recording is playable before submission.
  await set({mode:'first'});await tap('#rec_repeat_1');await checkStop('#rec_repeat_1');await progress(1);
  assert.equal(await txt('#tr_repeat_1'),'first transcript');assert.equal(await play('#audio_repeat_1'),1);
  const firstSrc=await loc('#audio_repeat_1').getAttribute('src');
  const firstPayload=await page.evaluate(()=>recordingPayload());assert.equal(firstPayload.length,1);
  // Empty retry must leave blob URL, progress, transcript and payload unchanged.
  await set({mode:'empty'});await tap('#rec_repeat_1');await checkStop('#rec_repeat_1');await progress(1);
  assert.match(await txt('#state_repeat_1'),/已保留原錄音/);
  assert.equal(await loc('#audio_repeat_1').getAttribute('src'),firstSrc);
  assert.equal(await txt('#tr_repeat_1'),'first transcript');
  assert.deepEqual(await page.evaluate(()=>recordingPayload()),firstPayload);
  // Error during a recorder stop must not overwrite a valid prior answer even with a nonempty chunk.
  await set({mode:'error'});await tap('#rec_repeat_1');await checkStop('#rec_repeat_1');await progress(1);
  assert.deepEqual(await page.evaluate(()=>recordingPayload()),firstPayload);
  // Valid retry replaces exactly this question; a late recognition callback cannot alter it.
  await set({mode:'retry'});await tap('#rec_repeat_1');await checkStop('#rec_repeat_1');await progress(1);
  await page.evaluate(()=>fixture.stale.forEach(cb=>cb()));
  assert.equal(await txt('#tr_repeat_1'),'retry transcript');assert.notEqual(await loc('#audio_repeat_1').getAttribute('src'),firstSrc);
  assert.equal(await play('#audio_repeat_1'),1);
  const retryPayload=await page.evaluate(()=>recordingPayload());assert.equal(retryPayload.length,1);assert.notEqual(retryPayload[0].data,firstPayload[0].data);
  // A timed reading flow holds one checked stream; 59 seconds is not 60.
  await set({mode:'first',events:[]});await tap('#readingFlowBtn');await page.clock.runFor(59000);
  assert.deepEqual((await state()).events,['mic','recorder-ready']);assert.match(await txt('#readingFlowStatus'),/準備時間剩餘 1 秒/);
  await page.clock.runFor(1000);assert.deepEqual((await state()).events,['mic','recorder-ready','start']);
  assert.match(await txt('#state_reading_1'),/錄音中/);await checkStop('#rec_reading_1');await progress(2);
  // Each recorded key submits once; no zero-byte or stale transcript entries.
  await tap('#submitBtn');await page.clock.runFor(50);await page.locator('.pill.ok').waitFor();
  assert.equal(posts.length,1);const posted=posts[0];assert.equal(posted.apiToken,'synthetic-token');
  assert.deepEqual(posted.recordings.map(r=>r.label).sort(),['reading_1','repeat_1']);
  assert.equal(posted.recordings.find(r=>r.label==='repeat_1').data,retryPayload[0].data);
  assert.equal(posted.transcripts.repeat[0],'retry transcript');assert.equal(posted.transcripts.reading,'first transcript');
  for(const r of posted.recordings)assert.ok(r.data.length>0);
  // Simulated receiving/teacher player reconstructs exactly the submitted audio; not a real teacher portal/network.
  const receiver=await context.newPage();await receiver.setContent('<audio controls></audio>');
  const duration=await receiver.evaluate(async record=>{
   const a=document.querySelector('audio');a.src='data:'+record.mime+';base64,'+record.data;
   await new Promise((ok,bad)=>{a.addEventListener('loadeddata',ok,{once:true});a.addEventListener('error',()=>bad(a.error),{once:true});a.load()});
   await a.play();const d=a.duration;a.pause();return d;
  },posted.recordings.find(r=>r.label==='repeat_1'));
  assert.equal(duration,1);assert.deepEqual(errors,[],'no page errors');
  console.log('PASS '+width+'px: preflight before prompt/prep; inline failure and cleanup; empty/error retries; valid replacement; partial upload mock and receiving playback');
 }finally{await context.close()}
}
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,args:['--autoplay-policy=no-user-gesture-required']});try{for(const width of [390,1280])await run(browser,width)}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
