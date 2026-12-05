const CONSULTATION_API='https://before-you-buy.amirzaee123.chatgpt.site/api/consultations';
// NEXA first: the answer reaches «پاسخ‌های لینک‌ها» of the member whose NEXA code is in ?ref=.
// While NEXA's switch is off (404), unreachable (network/timeout) or down (5xx), the form falls back to CONSULTATION_API.
const NEXA_API='https://nexa-net.app/external-leads/forush';
const NEXA_REF=/^NEXA-\d{4}(?:-\d{2}){5}-[2-9A-HJ-NP-Z]{8}$/i,NEXA_LINK_REF=/^nxl-[A-Za-z0-9_-]{43}$/;
const choices={2:[['result','نتیجهٔ موردنظر'],['quality','کیفیت محصول'],['price','قیمت مناسب']],3:[['try','اول امتحانش کنم'],['experience','تجربهٔ دیگران رو ببینم'],['difference','تفاوت‌ها رو بررسی کنم']]};
const transcript=['تا حالا چیزی خریدی که همه می‌گفتن عالیه… ولی برای تو هیچ فرقی نکرد؟','چیزی که برای یکی فوق‌العاده‌ست، ممکنه چیزی نباشه که تو لازم داری.','وقتی می‌خوای یه محصول جدید بخری، کدوم برات مهم‌تره؟','برای این‌که بفهمی یه محصول به دردت می‌خوره، ترجیح می‌دی چطور بررسی کنی؟','اول نیازت، بعد بررسی محصول، آخرش هم تصمیم با خودت.','اگه هنوز مطمئن نیستی، روی «نیاز به مشاوره دارم» بزن.'];
const $=id=>document.getElementById(id),film=$('film');
let step=-1,ready=false,priority='',approach='',frame=0;
let formOpen=false,formPromptPlaying=false,saving=false,saved=false,requestId='',requestKey='';
const FORM_PROMPT_END=65.62;
const speeds=[1.05,1.35,1.5,1],speedLabels=['۱٫۰۵×','۱٫۳۵×','۱٫۵×','۱×'];let speedIndex=0;
film.playbackRate=speeds[speedIndex];
if('preservesPitch' in film)film.preservesPitch=true;
function show(id,on=true){$(id).classList.toggle('hidden',!on)}
function setStep(n){step=n;ready=false;$('caption').textContent=transcript[n];$('pause').disabled=false}
function monitor(){if(frame||film.paused)return;frame=requestAnimationFrame(function loop(){frame=0;tick();if(!film.paused&&!ready&&step>=0)frame=requestAnimationFrame(loop)})}
function tick(){
 const t=film.currentTime;
 if(formPromptPlaying){if(t>=FORM_PROMPT_END){film.pause();formPromptPlaying=false}return}
 if(step<0||ready||formOpen)return;
 if(step===0&&t>=9.7)setStep(1);
 if(step===1&&t>=17.86)setStep(2);
 if(step===2&&t>=26.02)return holdQuestion('q1-hold.jpg');
 if(step===3&&t>=37.62)return holdQuestion('q2-hold.jpg');
 if(step===4&&t>=51.02)setStep(5);
 // Stop before the form prompt. Its voice plays only after the CTA is clicked.
 if(step===5&&t>=60.7)return holdEnding();
}
function holdQuestion(image){
 if(ready)return;ready=true;film.pause();$('pause').disabled=true;
 $('hold').src='assets/'+image;show('hold');renderQuestion();
}
function holdEnding(){
 if(ready)return;ready=true;film.pause();$('pause').disabled=true;
 $('hold').src='assets/cta-hold.jpg';show('hold');show('ending');
}
function renderQuestion(){
 const box=$('choices');box.replaceChildren();$('question').classList.toggle('second',step===3);
 for(const [value,label] of choices[step]){
  const button=document.createElement('button');button.type='button';button.textContent=label;
  button.setAttribute('aria-label',label);button.setAttribute('aria-pressed','false');
  button.addEventListener('click',()=>{
   for(const item of box.children){item.classList.remove('selected');item.setAttribute('aria-pressed','false')}
   button.classList.add('selected');button.setAttribute('aria-pressed','true');
   if(step===2)priority=value;else approach=value;
   $('continue').disabled=false;
  });box.append(button);
 }
 $('continue').disabled=true;show('question');
}
$('start').addEventListener('click',async()=>{
 $('start').disabled=true;$('start').textContent='در حال پخش…';
 setStep(0);film.currentTime=0;
 try{await film.play();show('intro',false);show('controls');monitor()}
 catch{step=-1;ready=false;$('start').disabled=false;$('start').textContent='برای شروع کلیک کن';film.controls=true}
});
$('continue').addEventListener('click',async()=>{
 if(!ready||!(step===2?priority:approach))return;
 const previous=step;
 $('continue').disabled=true;$('continue').textContent='در حال ادامه…';
 setStep(previous+1);
 // Resume the same decoded stream. Seeking here caused lag and dropped speech.
 try{await film.play();show('question',false);show('hold',false);monitor()}
 catch{step=previous;ready=true;$('continue').disabled=false}
 finally{$('continue').textContent='برای ادامه کلیک کن'}
});
$('mute').addEventListener('click',()=>{film.muted=!film.muted;$('mute').textContent=film.muted?'×':'♫';$('mute').setAttribute('aria-label',film.muted?'روشن کردن صدا':'بی‌صدا کردن')});
$('pause').addEventListener('click',async()=>{
 if(ready)return;
 if(film.paused){try{await film.play();monitor()}catch{return}}
 else film.pause();
 $('pause').textContent=film.paused?'▶':'Ⅱ';
 $('pause').setAttribute('aria-label',film.paused?'ادامهٔ پخش':'توقف پخش');
});
$('speed').addEventListener('click',()=>{speedIndex=(speedIndex+1)%speeds.length;film.playbackRate=speeds[speedIndex];$('speed').textContent=speedLabels[speedIndex]});
$('caption-toggle').addEventListener('click',()=>{const active=$('caption').classList.contains('hidden');show('caption',active);$('caption-toggle').setAttribute('aria-pressed',String(active))});
$('consult').addEventListener('click',async()=>{
 ready=true;formOpen=true;$('pause').disabled=true;requestId ||= crypto.randomUUID();
 show('form-panel');show('controls',false);show('caption',false);show('ending',false);
 $('name').focus();
 if(film.currentTime<FORM_PROMPT_END){
  formPromptPlaying=true;
  try{await film.play()}catch{formPromptPlaying=false;film.pause()}
 }else film.pause();
});
$('close-form').addEventListener('click',()=>{if(saving)return;film.pause();formPromptPlaying=false;formOpen=false;show('form-panel',false);show('controls');show('ending');$('consult').focus()});
// the member's NEXA code from this page's own ?ref= (anything else is ignored)
function nexaRef(){try{const r=(new URLSearchParams(location.search).get('ref')||'').trim();return NEXA_REF.test(r)||NEXA_LINK_REF.test(r)?r:''}catch{return ''}}
// {ok} · {error} = a Persian message. T203: NEXA is the only target (no fallback to another server).
async function sendNexa(body){
 const abort=new AbortController(),timeout=setTimeout(()=>abort.abort(),12000);
 try{
  const response=await fetch(NEXA_API,{method:'POST',mode:'cors',credentials:'omit',headers:{'Content-Type':'application/json'},signal:abort.signal,body:JSON.stringify(body)});
  if(response.status===404||response.status>=500)return{error:'ثبت انجام نشد؛ چند لحظه دیگه دوباره امتحان کن.'};
  const data=await response.json().catch(()=>({}));
  if(response.ok)return data.ok?{ok:true}:{error:'ثبت انجام نشد؛ چند لحظه دیگه دوباره امتحان کن.'};
  if(data.error==='consent_required')return{error:'برای ثبت، تیک اجازهٔ تماس را بزن.'};
  if(response.status===400||response.status===422)return{error:'نام و شماره موبایل را بررسی کن.'};
  if(response.status===429)return{error:'چند بار پشت‌سرهم تلاش شد؛ چند دقیقهٔ دیگر دوباره امتحان کن.'};
  if(response.status===409)return{error:'این درخواست همین حالا در حال ثبت است؛ چند لحظهٔ دیگر دوباره امتحان کن.'};
  return{error:'ثبت انجام نشد؛ دوباره تلاش کن.'};
 }catch{return{error:'ارتباط برقرار نشد؛ اینترنتت رو چک کن و دوباره بزن.'}}
 finally{clearTimeout(timeout)}
}
$('lead-form').addEventListener('submit',async event=>{
 event.preventDefault();if(saving||saved)return;
 show('error',false);saving=true;$('submit').disabled=true;$('close-form').disabled=true;$('submit').textContent='در حال ثبت…';
 // same answers → same requestId (retries stay one request); changed answers → a new one
 const key=JSON.stringify([$('name').value,$('phone').value,priority,approach]);if(requestKey&&key!==requestKey)requestId=crypto.randomUUID();requestKey=key;
 let timeout=0;
 try{
  const ref=nexaRef(),nexa=await sendNexa({...(ref?{referralCode:ref}:{}),name:$('name').value,phone:$('phone').value,priority,approach,consent:true,summaries:trailSummaries(),requestId,website:$('website').value});
  if(nexa.error)throw new Error(nexa.error);
  if(!nexa.ok){
  const abort=new AbortController();timeout=setTimeout(()=>abort.abort(),15000);
  const response=await fetch(CONSULTATION_API,{method:'POST',credentials:'omit',headers:{'Content-Type':'application/json'},signal:abort.signal,body:JSON.stringify({name:$('name').value,phone:$('phone').value,priority,approach,consent:$('consent').checked,requestId,website:$('website').value})});
  const data=await response.json();if(!response.ok||!data.ok)throw new Error(data.error||'ثبت انجام نشد؛ دوباره تلاش کن.');
  }
  saved=true;show('form-body',false);show('success');show('close-form',false);$('done').focus();
 }catch(error){$('error').textContent=error instanceof TypeError||error.name==='AbortError'?'ارتباط برقرار نشد. اطلاعاتت در فرم مانده؛ دوباره تلاش کن.':error.message;show('error');}
 finally{clearTimeout(timeout);saving=false;$('submit').disabled=false;$('close-form').disabled=false;$('submit').textContent='ثبت درخواست مشاوره';}
});
function restart(){film.pause();film.currentTime=0;step=-1;ready=false;formPromptPlaying=false;priority='';approach='';show('intro');show('controls',false);show('caption',false);show('ending',false);show('question',false);show('hold',false);$('start').disabled=false;$('start').textContent='برای شروع کلیک کن'}
$('restart').addEventListener('click',restart);
$('done').addEventListener('click',()=>{formOpen=false;saved=false;requestId='';requestKey='';$('lead-form').reset();show('form-panel',false);show('form-body');show('success',false);show('close-form');restart()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!film.paused){film.pause();$('pause').textContent='▶';$('pause').setAttribute('aria-label','ادامهٔ پخش')}});
film.addEventListener('playing',monitor);
film.addEventListener('timeupdate',tick);
film.addEventListener('ended',()=>{if(step===5)holdEnding()});

// T203: every button the visitor taps before the form (labels only, never typed text) goes to NEXA with the answers
const TRAIL = [];
document.addEventListener('click', (e) => {
  const el = e.target && e.target.closest ? e.target.closest('button, a, [role="button"]') : null;
  if (!el || el.closest('form')) return;
  const t0 = (el.getAttribute('aria-label') || el.textContent || '').normalize('NFKC').replace(/[<>\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim(); const t = [...t0].slice(0, 30).join('');
  if (!t) return;
  const last = TRAIL[TRAIL.length - 1];
  if (last && last.t === t) last.n += 1; else TRAIL.push({ t, n: 1 });
}, true);
let trailSnap = null;
// up to 4 summaries of ≤160 characters; taken once, so a retry sends the same body
function trailSummaries() {
  if (trailSnap) return trailSnap;
  const parts = []; let cur = '';
  for (const x of TRAIL) {
    const w = x.n > 1 ? x.t + ' ×' + x.n : x.t;
    const next = cur ? cur + '، ' + w : w;
    if ([...next].length <= 160) { cur = next; continue; }
    parts.push(cur); cur = w;
    if (parts.length === 4) { cur = ''; break; }
  }
  if (cur) parts.push(cur);
  trailSnap = parts.map((p, i) => ({ title: 'کلیک‌ها ' + '۱۲۳۴'[i], priority: p }));
  return trailSnap;
}
