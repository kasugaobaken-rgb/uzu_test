import {memoryArtHtml, caseArtHtml, MemoryArtView} from './memory-art.js';
import {memoryArtNumbers} from './art-catalog.mjs';
import {request as onlineRequest, statusText, unlockHost, isUnlocked} from './online-transport.js';
const memoryArt = new MemoryArtView();
const artKeys=new Set(memoryArtNumbers);
const artImg=(key,side='')=>artKeys.has(String(key))?`<span class="art-fill" data-memory-figure hidden><img data-memory-art="m${key}${side?'-'+side:''}.webp" alt="" decoding="async"></span>`:'';
const offerLabel=id=>/-B$/.test(id)?'#'+id:id==='J'?'読取不能データ':'効果カード';
const freshRestored=new Map();let seenDone=null;
let cameraRecords=[],renderCameraRecords=()=>'<p class="camera-note">防犯カメラ画像を読み込めませんでした。</p>';
try{({cameraRecords,renderCameraRecords}=await import('./camera-records.js'));}catch{}
const $=id=>document.getElementById(id),esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const playerCopy=value=>String(value??'').replaceAll('ジョーカー','読取不能データ');
const corruptedRecord={label:'繝�繧ｿ_縺ｿ��.dat',text:'縺薙�險倬鹸縺ｯ�\n繧｢繝�繧ｿ::��▒�\n�縺ｿ繝�繧�::░��'};
const cardBody=c=>c.kind==='joker'?`<span class="corrupted-data" role="img" aria-label="文字化けして読み取れないデータ"><span aria-hidden="true">${esc(corruptedRecord.text)}</span></span>`:esc(playerCopy(c.text));
let cameraFilter='all';
let handFilter='all';
const disclosureState=new Map(),tabScroll=new Map();
const disclosureOpen=(id)=>disclosureState.get(id)??!matchMedia('(max-width:760px)').matches;
let lastRevealStep=null,lastPhase=null,S=null,auth=null,tab='hand',renderedRev=-1,busy=false,lastNotice=null,lastAnnounce=null,tutorialSelected=new Set(),clockOffset=0;
const names={lobby:'開始前',play:'記憶の交換',discuss:'推理',vote:'投票',finished:'終了'};
const afterPlay=()=>['discuss','vote','finished'].includes(S?.phase);
const params=new URLSearchParams(location.search);
const makeLink=(room,key)=>`${location.origin}${location.pathname}?room=${encodeURIComponent(room)}&key=${encodeURIComponent(key)}`;
const storage={get(key){try{return JSON.parse(localStorage.getItem(key)||'null');}catch{return null;}},set(key,value){try{localStorage.setItem(key,JSON.stringify(value));}catch{}}};
function toast(text){$('toast').textContent=playerCopy(text);$('toast').hidden=false;clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('toast').hidden=true,5000);}
async function request(url,body,key=auth?.key){return onlineRequest(url,body,key);}
function accept(data){if(!S||data.rev>=S.rev){S=data;clockOffset=data.now-Date.now();}}
async function action(a){if(busy)return;busy=true;try{accept(await request(`/api/rooms/${auth.room}/action`,a));render(true);return true;}catch(e){toast(e.message);return false;}finally{busy=false;}}
function setConnection(ok){const el=$('connection');if(!el)return;el.hidden=ok;el.textContent=ok?'':(statusText()==='進行担当の画面が閉じています'?'進行担当の画面が閉じています。進行担当が画面を開くまで、操作は待機します。':'接続が切れています。つながり直すまでお待ちください…');}
async function poll(){if(!auth)return;try{accept(await request(`/api/rooms/${auth.room}`));setConnection(statusText()==='接続済み');render();}catch(e){setConnection(false);if(!S)toast(e.message);}}
function storeCreated(d,solo){storage.set('uzu-second-v2-host-'+d.id,{...d,solo});return d;}
async function create(solo){$('soloStart').disabled=$('createRoom').disabled=true;try{const d=storeCreated(await request('/api/rooms',{},null),solo);if(solo){await request(`/api/rooms/${d.id}/action`,{type:'begin'},d.token);location.href=makeLink(d.id,d.invites[0].token);}else location.href=makeLink(d.id,d.token);}catch(e){toast(e.message);$('soloStart').disabled=$('createRoom').disabled=false;}}
$('soloStart').onclick=()=>create(true);$('createRoom').onclick=()=>create(false);
const heading=(eyebrow,title,text='',className='')=>`<div class="pane-heading ${className}"><div><div class="eyebrow">${esc(eyebrow)}</div><h1>${esc(title)}</h1>${text?`<p>${esc(text)}</p>`:''}</div></div>`;
const seats=()=>S.players.filter(p=>p.seat!==S.me.seat).map(p=>`<option value="${p.seat}">PC${p.seat}</option>`).join('');
const photoUrl=p=>`/api/rooms/${S.id}/photos/${p.id}?key=${encodeURIComponent(auth.key)}&v=${S.rev}`;
const cardLabel=c=>c.kind==='b'?'#'+c.id:c.kind==='effect'?c.title:corruptedRecord.label;

function remaining(){if(!S||!['play','discuss','vote'].includes(S.phase)||!S.deadline)return null;return Math.max(0,S.deadline-(Date.now()+clockOffset));}
function fmt(ms){const s=Math.ceil(ms/1000);return `${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;}
function updateClock(){const r=remaining();document.querySelectorAll('[data-timer]').forEach(el=>{el.hidden=r===null;if(r===null)return;el.innerHTML=`<small>${({play:'交換',discuss:'推理',vote:'投票'})[S.phase]} 残り</small><b>${fmt(r)}</b>`;el.classList.toggle('urgent',r<({play:180000,discuss:300000,vote:60000})[S.phase]);el.classList.toggle('final',r<60000);});if(r===0&&zeroPolled!==S.phase+S.deadline){zeroPolled=S.phase+S.deadline;poll();}}
let zeroPolled='';
setInterval(updateClock,500);

function render(force=false){
 if(!S)return;
 if(!force&&document.activeElement?.matches('input,textarea,select'))return;
 if(!force&&renderedRev===S.rev)return;
 memoryArt.update(S,auth);
 $('landing').hidden=true;$('host').hidden=!S.host;$('game').hidden=S.host;
 $('identity').textContent=S.host?'進行担当':`PC${S.me.seat}`;
 document.body.classList.toggle('in-game',!S.host);
 if(S.host){renderHost();renderedRev=S.rev;updateClock();return;}
 if(lastPhase==='play'&&S.phase==='discuss'&&$('cardDialog').open)$('cardDialog').close();
 if(lastPhase&&lastPhase!==S.phase&&['discuss','vote'].includes(S.phase)){tab='restored';window.scrollTo({top:0,behavior:'instant'});}
 if(lastRevealStep!==null&&(S.reveal?.step||0)!==lastRevealStep&&tab!=='restored'){tab='restored';window.scrollTo({top:0,behavior:'instant'});}
 if(lastPhase==='lobby'&&S.phase==='play'){tab='hand';window.scrollTo({top:0,behavior:'instant'});dealFx();}
 lastPhase=S.phase;
 const after=afterPlay(),tabOf=n=>document.querySelector(`#tabs [data-tab="${n}"]`);
 tabOf('hand').hidden=after;for(const n of ['case','scene'])tabOf(n).hidden=!after;
 const rt=tabOf('restored');rt.setAttribute('aria-label',after?'完成したハンドアウト':'復元した記憶');rt.querySelector('.nav-label').textContent=after?'ハンドアウト':'復元';rt.querySelector('.desktop-label').textContent=after?'完成したハンドアウト':'復元した記憶';
 if(after&&tab==='hand')tab='restored';if(!after&&['case','scene','photos'].includes(tab))tab='hand';
 $('seatLabel').textContent=`PC${S.me.seat}`;$('phaseLabel').textContent=names[S.phase];
 $('roomLabel').textContent=`ROOM ${S.id}`;
 const local=storage.get('uzu-second-v2-host-'+S.id);
 $('devBar').hidden=!local?.solo;
 $('soloSwitch').innerHTML=local?.solo?`<label>表示するPC <select id="seatSwitch" aria-label="確認するPC">${local.invites.map(p=>`<option value="${esc(p.token)}" ${p.seat===S.me.seat?'selected':''}>PC${p.seat}</option>`).join('')}</select></label> <a href="${esc(makeLink(S.id,local.token))}" target="_blank" rel="noopener">進行画面を開く ↗</a>`:'';
 if($('seatSwitch'))$('seatSwitch').onchange=e=>location.href=makeLink(S.id,e.target.value);
 $('handCount').textContent=S.me.hand.length;$('restoreCount').textContent=`${restoredShown(S.me)}/${S.me.memories.length}`;$('timelineCount').textContent=(S.timeline||[]).length||'';
 document.querySelectorAll('[data-tab]').forEach(b=>{b.classList.toggle('active',b.dataset.tab===tab);b.setAttribute('aria-current',b.dataset.tab===tab?'page':'false');});
 $('pane').hidden=tab==='scene';$('scenePane').hidden=tab!=='scene';
 if(tab==='scene'){if(!$('sceneFrame').getAttribute('src'))$('sceneFrame').src=`scene.html?mode=pixel&session=${S.id}&seat=${S.me.seat}`;$('sceneTop').innerHTML=renderSceneTop();$('sceneInfo').innerHTML=renderSceneInfo();}
 else $('pane').innerHTML=({hand:renderHand,timeline:renderTimeline,restored:renderRestored,case:renderCaseFiles,photos:renderPhotos,tutorial:renderTutorial}[tab]||renderHand)();
 if(lastNotice!==(S.me.notices[0]?.id||'empty')){if(lastNotice!==null&&S.me.notices[0])toast(S.me.notices[0].text);lastNotice=S.me.notices[0]?.id||'empty';}
 if(lastAnnounce!==(S.announcements[0]?.id||'empty')){if(lastAnnounce!==null&&S.announcements[0])toast(S.announcements[0].text);lastAnnounce=S.announcements[0]?.id||'empty';}
 renderOfferSheet();
 memoryArt.hydrate();renderedRev=S.rev;updateClock();
 queueFlashes();
 startTwist();
 const step=S.reveal?.step||0;
 if(step!==lastRevealStep){const first=lastRevealStep===null;lastRevealStep=step;if(step&&!first)requestAnimationFrame(()=>$('rv-'+(step-1))?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth',block:'start'}));}
}

function dealFx(){
 const el=$('dealFx');if(!el)return;
 const mine=S.me.hand.map(c=>c.kind==='b'?'#'+c.id.replace(/-B$/,''):'▒▒'),still=matchMedia('(prefers-reduced-motion:reduce)').matches;
 el.innerHTML=`<p class="deal-title">記憶を配っています</p><div class="deal-cards">${mine.map(()=>'<span>--</span>').join('')}</div>`;
 el.hidden=false;try{el.showPopover?.();}catch{}
 const cells=[...el.querySelectorAll('span')],t0=performance.now();
 const step=()=>{
  const t=performance.now()-t0;
  cells.forEach((c,i)=>{const stop=1000+i*150;if(t>=stop||still){if(!c.classList.contains('set')){c.textContent=mine[i];c.classList.add('set');}}else c.textContent='#'+(10+Math.floor(Math.random()*90));});
  if(t<2700)setTimeout(step,90);else{try{el.hidePopover?.();}catch{}el.hidden=true;el.innerHTML='';}
 };
 step();
}

let flashQueue=[],flashBusy=false;
function queueFlashes(){
 if(!S||S.host||!S.me.flash?.length)return;
 const store='uzu-second-v2-flash-'+S.id+'-'+S.me.seat,seen=new Set(storage.get(store)||[]);
 let added=false;
 for(const f of S.me.flash){const id=f.key+'@'+f.at;if(seen.has(id))continue;seen.add(id);flashQueue.push(f);added=true;}
 if(!added)return;
 storage.set(store,[...seen].slice(-80));
 if(!flashBusy)nextFlash();
}
function nextFlash(){
 const f=flashQueue.shift(),el=$('memoryFlash');
 if(!f||!el){flashBusy=false;return;}
 flashBusy=true;
 el.className='memory-flash'+(f.truth?' truth':'');
 el.innerHTML=`<div class="flash-noise" aria-hidden="true"></div><p class="flash-text">${esc(f.text)}</p>`;
 el.hidden=false;try{el.showPopover?.();}catch{}void el.offsetWidth;el.classList.add('on');
 setTimeout(()=>{el.classList.remove('on');el.classList.add('off');setTimeout(()=>{try{el.hidePopover?.();}catch{}el.hidden=true;el.innerHTML='';el.className='memory-flash';setTimeout(nextFlash,250);},450);},f.truth?2600:2200);
}

let twistRun=0,audio=null;
const serverNow=()=>Date.now()+clockOffset;
document.addEventListener('pointerdown',()=>{try{audio??=new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume();}catch{}});
function twistSound(kind,seconds){
 if(!audio||audio.state!=='running')return;
 try{
  const t=audio.currentTime,out=audio.createGain();out.connect(audio.destination);
  if(kind==='hum'){const o=audio.createOscillator(),o2=audio.createOscillator();o.type='sawtooth';o.frequency.value=82;o2.type='sine';o2.frequency.value=123.6;const f=audio.createBiquadFilter();f.type='lowpass';f.frequency.value=420;o.connect(f);o2.connect(f);f.connect(out);out.gain.setValueAtTime(.0001,t);out.gain.exponentialRampToValueAtTime(.2,t+.8);out.gain.setValueAtTime(.2,t+Math.max(.9,seconds-.1));out.gain.exponentialRampToValueAtTime(.0001,t+Math.max(1,seconds));for(const x of [o,o2]){x.start(t);x.stop(t+Math.max(1,seconds)+.05);}}
  else{const b=audio.createBuffer(1,Math.round(audio.sampleRate*.35),audio.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*(1-i/d.length);const n=audio.createBufferSource();n.buffer=b;n.connect(out);out.gain.value=.22;n.start(t);}
 }catch{}
}
function startTwist(){
 const T=S?.twist,el=$('recordGlitch');if(!T||!el||twistRun===T.startAt||serverNow()>=T.endAt)return;
 twistRun=T.startAt;
 const i=S.evidence.findIndex(e=>e.id===T.evidence),e=S.evidence[i];if(!e)return;
 const parts=e.text.split('\n\n'),total=parts.pop(),total5=total.replace(T.from,T.to);
 let stage='';
 const step=()=>{
  const now=serverNow();
  if(now>=T.endAt){try{el.hidePopover?.();}catch{}el.hidden=true;el.innerHTML='';el.className='record-glitch';return;}
  const next=now<T.startAt?'':now<T.changeAt?'before':now<T.backAt?'changed':'after';
  if(next!==stage){
   if(!stage){
    for(const d of ['cardDialog','cameraDialog'])if($(d)?.open)$(d).close();
    el.innerHTML=`<div class="glitch-noise" aria-hidden="true"></div><div class="glitch-file"><div class="eyebrow">CASE FILE ${String(i+1).padStart(2,'0')} / ${S.evidence.length}</div><h2>${esc(e.title)}</h2>${parts.slice(1).map(p=>`<p>${esc(p)}</p>`).join('')}<p class="glitch-total">${esc(total)}</p><p class="glitch-count" aria-hidden="true">&nbsp;</p></div>`;
    el.hidden=false;try{el.showPopover?.();}catch{}
   }
   stage=next;el.className='record-glitch on '+stage;
   el.querySelector('.glitch-total').textContent=stage==='changed'?total5:total;
   if(stage!=='before'||now-T.startAt<1000)twistSound('noise');
   if(stage==='changed')twistSound('hum',(T.backAt-now)/1000);
  }
  if(stage==='changed'||stage==='after')el.querySelector('.glitch-count').textContent='00:'+String(Math.min(11,Math.floor((Math.min(now,T.backAt)-T.changeAt)/1000))).padStart(2,'0');
  setTimeout(step,80);
 };
 step();
}

function renderOfferSheet(){
 const me=S.me,play=S.phase==='play',incoming=S.offers.filter(o=>o.to===me.seat),el=$('offerSheet');
 el.hidden=!incoming.length;
 if(!incoming.length){el.innerHTML='';return;}
 el.innerHTML=`<div class="sheet-head"><b>交換の申し込み</b><span>${incoming.length}件</span></div>`+incoming.map(o=>{
  const choices=me.hand.filter(c=>!o.request||c.id===o.request);
  const back=o.request
   ?`<p class="sheet-return">返すカード：<b>#${esc(o.request)}</b><small>（相手の指定）</small></p><input type="hidden" name="cardId" value="${esc(o.request)}">`
   :`<label class="sheet-return">返すカード<select name="cardId" aria-label="交換で返すカード" required>${choices.map(c=>`<option value="${esc(c.id)}">${esc(cardLabel(c))}</option>`).join('')}</select></label>`;
  const can=play&&choices.length>0;
  return `<form class="sheet-offer" data-form="accept" data-offer="${esc(o.id)}"><p class="sheet-line"><b class="sheet-from">PC${o.from}</b>からの申し込み</p><p class="sheet-return">もらうカード：<b class="sheet-card">${esc(offerLabel(o.cardId))}</b></p>${back}${o.request&&!choices.length?'<p class="sheet-warn">指定されたカードは、いま手元にありません。</p>':''}<div class="sheet-actions"><button class="primary" ${can?'':'disabled'}>受ける</button><button type="button" data-action="decline" data-offer="${esc(o.id)}">断る</button></div></form>`;
 }).join('');
}

function trackRestored(me){
 const done=me.memories.filter(m=>m.done).map(m=>m.key);
 if(seenDone===null){seenDone=new Set(done);return;}
 for(const k of done)if(!seenDone.has(k)){seenDone.add(k);freshRestored.set(k,Date.now());}
}
function renderAlbum(me){
 trackRestored(me);
 const open=me.memories.filter(m=>!m.done),done=me.memories.filter(m=>m.done),now=Date.now();
 const slots=me.memories.map(m=>{
  const fresh=now-(freshRestored.get(m.key)||0)<4000;
  const visual=m.done
   ?`<span class="slot-art whole">${artImg(m.key)}</span>`
   :`<span class="slot-art half-a">${artImg(m.key,'A')}<span class="slot-label-a">A</span></span><span class="slot-art half-b"><span class="slot-want">#${esc(m.key)}-B</span><span class="slot-q">？</span></span>`;
  return `<button type="button" class="album-slot ${m.done?'done':'open'} ${fresh?'fresh':''}" data-action="slotOpen" data-key="${esc(m.key)}" aria-label="#${esc(m.key)} ${m.done?'復元済み':'#'+esc(m.key)+'-Bを探している'}"><span class="slot-frame">${visual}</span><span class="slot-cap"><b>#${esc(m.key)}</b><span>${m.done?'✓ 復元':'Bを探す'}</span></span></button>`;
 }).join('');
 return `<section class="album" aria-label="自分の記憶"><div class="album-head"><div><div class="eyebrow">YOUR MEMORY / PC${me.seat}</div><h2>自分の記憶</h2></div><div class="album-count" aria-label="復元 ${done.length} / ${me.memories.length}"><b>${done.length}</b><span>/ ${me.memories.length}</span><small>${open.length?'復元':'すべて復元'}</small></div></div><div class="album-grid">${slots}</div></section>`;
}
function renderHandCard(c){
 const kind=c.kind==='b'?'他の人の記憶 B':c.kind==='effect'?'効果カード':'読取不能データ';
 const sending=S.offers.some(o=>o.from===S.me.seat&&o.cardId===c.id);
 const thumb=c.kind==='b'?artImg(c.id.replace(/-B$/,''),'B'):`<span class="tile-glyph" aria-hidden="true">${c.kind==='effect'?'◆':'▒'}</span>`;
 const text=c.kind==='joker'?corruptedRecord.label:playerCopy(c.kind==='effect'?c.text:c.text);
 return `<button type="button" class="hand-tile kind-${c.kind}" data-action="open" data-id="${esc(c.id)}"><span class="tile-thumb">${thumb}</span><span class="tile-main"><span class="tile-kind">${kind}</span><b class="tile-no">${esc(cardLabel(c))}</b></span>${c.point?'<span class="tile-flag point-flag">気になる点</span>':''}${c.protected?'<span class="tile-flag guard">保護中</span>':''}${sending?'<span class="tile-flag sending">申し込み中</span>':''}</button>`;
}
function renderReturnLog(){
 if(!S.returnLog.length)return '';
 return `<article class="panel return-log"><h2>返却の記録</h2><p>プレイ時間が終わったとき、手元に残っていた記憶は持ち主へ返されました。最後に誰が持っていたかの記録です。</p><div class="table-wrap"><table><thead><tr><th>カード</th><th>最後に持っていた人</th></tr></thead><tbody>${S.returnLog.map(r=>`<tr><td>#${esc(r.id)}</td><td>PC${r.holder}</td></tr>`).join('')}</tbody></table></div></article>`;
}
function nowBar(me){
 const label='<div class="now-label">いまやること</div>';
 if(S.phase==='lobby')return `<section class="now-bar">${label}<p class="now-main">進行担当の合図を待つ</p><p class="now-sub">右上の「遊び方」で、自分の立場と遊び方を読み返せます。</p></section>`;
 if(S.phase==='play'){
  const want=me.memories.filter(m=>!m.done),have=me.hand.filter(c=>c.kind==='b').sort((a,b)=>a.id.localeCompare(b.id,undefined,{numeric:true}));
  return `<section class="now-bar">${label}<div class="now-grid"><div class="now-col"><h3>探している番号<small>声に出して聞く</small></h3><div class="chips">${want.map(m=>`<button type="button" class="chip want" data-action="slotOpen" data-key="${esc(m.key)}">#${esc(m.key)}</button>`).join('')||'<span class="chip-done">全部そろいました</span>'}</div></div><div class="now-col"><h3>持っている他人の番号<small>必要な人に渡す</small></h3><div class="chips">${have.map(c=>`<button type="button" class="chip have" data-action="open" data-id="${esc(c.id)}">#${esc(c.id.replace(/-B$/,''))}</button>`).join('')||'<span class="chip-done">ありません</span>'}</div></div></div></section>`;
 }
 return '';
}
function renderHand(){
 const me=S.me;
 const order={b:0,effect:1,joker:2};
 const cards=[...me.hand].sort((a,b)=>order[a.kind]-order[b.kind]||a.id.localeCompare(b.id,undefined,{numeric:true}));
 const notes=[...me.notices.map(n=>({...n,mine:true})),...S.announcements].sort((a,b)=>b.at-a.at).slice(0,30);
 const notePanel=`<details class="panel fold" data-disclosure="notes" ${disclosureState.get('notes')?'open':''}><summary>お知らせ・通知<span class="fold-count">${notes.length}</span></summary>${notes.map(n=>`<div class="notice ${n.mine?'mine':''}">${esc(playerCopy(n.text))}<time>${new Date(n.at).toLocaleTimeString('ja-JP',{hour:'2-digit',minute:'2-digit'})}</time></div>`).join('')||'<p class="muted">まだありません。</p>'}</details>`;
 return (S.reveal?renderReveal():'')+nowBar(me)+noteBox(me)+renderAlbum(me)
  +`<div class="hand-deck-heading" id="handDeck"><h2>手札 <span>${cards.length}枚</span></h2><span>タップで読む・渡す</span></div><div class="hand-list">${cards.map(renderHandCard).join('')||'<div class="empty">手札はありません。</div>'}</div>`
  +renderHandoutCard(me)+notePanel;
}
const gistLine=(label,text)=>text?`<p class="gist"><small>${label}</small>${esc(text)}</p>`:'';
const pointLine=text=>text?`<p class="point"><small>気になる点</small>${esc(text)}</p>`:'';
const readings=[['義体','ぎたい'],['研磨機','けんまき'],['応接間','おうせつま'],['遺留品','いりゅうひん'],['AKASHA','アカシャ']];
const ruby=text=>readings.reduce((t,[w,r])=>t.replace(w,`<ruby>${w}<rt>${r}</rt></ruby>`),esc(text));
const handoutItems=me=>`<dl class="handout-items">${me.handout.map(([k,v],i)=>`<div class="${i<2?'aloud':''}"><dt>${esc(k)}${i<2?'<small>声に出して読む</small>':i===3?'<small>話すかどうかは自分で決める</small>':''}</dt><dd>${ruby(v)}</dd></div>`).join('')}</dl>`;
function shareControls(u){return `<form data-form="share" data-key="${esc(u.key)}" class="row"><select name="to" aria-label="記憶の共有先"><option value="all">全員に見せる</option>${seats()}</select><button ${!['play','discuss','vote'].includes(S.phase)?'disabled':''}>この記憶を見せる</button></form>`;}
function afterExchange(me){
 if(!afterPlay())return '';
 const views=me.hand.filter(c=>c.kind==='effect');
 const vote=S.phase==='discuss'?'<p class="now-main">犯人を推理する</p><p class="now-sub">下のハンドアウトが完成しました。「事件資料」「現場」と合わせて、全員で話し合ってください。だれが、どこで死んだのかが分かると、残った一人が見えてきます。</p>':S.phase==='vote'?renderVote():(!S.reveal?'<p class="now-main">結果発表を待つ</p><p class="now-sub">投票を締め切りました。まもなくこの画面で結果が発表されます。</p>':'');
 const view=views.length?`<div class="view-panel"><h3>記憶の閲覧<small>ほかの人の記憶を読める・残り${views.length}枚</small></h3>${effectForm(views[0])}</div>`:'<p class="now-sub">記憶の閲覧カードは使い切りました。読んだ記憶は下に残っています。</p>';
 return `<section class="now-bar vote"><div class="now-label">いまやること</div>${vote}${view}</section>${noteBox(me)}`;
}
function noteBox(me){return me.note?`<section class="note-box" aria-label="自分だけが気づいたこと"><h3>自分だけが気づいたこと</h3><p><b>PC${me.note.seat}</b>${esc(me.note.line)}</p><small>#${esc(me.note.key)}の記憶から。この画面にだけ出ています。話すかどうかは自分で決められます。</small></section>`:'';}
const holdsJoker=me=>afterPlay()&&me.hand.some(c=>c.kind==='joker');
const restoredShown=me=>me.restored.length+(holdsJoker(me)?1:0);
function jokerPanel(me){
 if(!holdsJoker(me))return '';
 return `<article class="panel joker-record" aria-label="文字化けして読み取れないデータ"><div class="eyebrow">${esc(corruptedRecord.label)}</div><div class="joker-body" aria-hidden="true">${esc(corruptedRecord.text)}\n${esc(corruptedRecord.text.split('').reverse().join(''))}</div><p class="joker-note">このデータは読み取れません。</p></article>`;
}
function renderFullHandout(me){
 const row=(when,body,cls='')=>`<li class="fh-item ${cls}"><span class="fh-when">${when}</span><div class="fh-body">${body}</div></li>`;
 const meeting=(S.timeline||[]).find(x=>x.fixed&&x.time==='18:11');
 const memories=me.restored.map(u=>row('#'+esc(u.key),`<h3>${esc(u.title)}</h3>${gistLine('要点',u.gist)}<p>${esc(u.text)}</p>${u.reason?`<p class="excuse"><small>聞かれたときのために。本人にだけ見えている理由</small>${esc(u.reason)}</p>`:''}<details class="fh-more" data-disclosure="fh-${esc(u.key)}" ${disclosureState.get('fh-'+u.key)?'open':''}><summary>絵を見る・この記憶を見せる</summary>${memoryArtHtml(u.key)}${shareControls(u)}</details>`)).join('');
 return heading('COMPLETE HANDOUT','完成したハンドアウト','記憶がすべてそろいました。上から、出来事の順に並んでいます。')
  +`<article class="panel full-handout"><p class="fh-seat"><b>AX-0${me.seat}</b><span>PC${me.seat}</span></p>${handoutItems(me)}<ol class="fh-list">${row(esc(me.arrival),'<p>工場に到着。</p>','fh-fixed')}${meeting?row(esc(meeting.time),`<p>${esc(meeting.text.replace('（共通の記憶）',''))}</p>`,'fh-fixed'):''}${memories}</ol><p class="handout-note">各モデルは、自らが裏切り者かどうかを判別できません。</p></article>`+jokerPanel(me);
}
const othersMemories=me=>`<h2>他のPCから見せられた記憶</h2>${me.shared.map(u=>`<article class="panel"><span class="badge">PC${u.from}から</span><h2>${esc(u.title)}</h2>${memoryArtHtml(u.key)}${gistLine('要点',u.gist)}<p>${esc(u.text)}</p></article>`).join('')||'<p class="muted">見せられた記憶はありません。</p>'}<h2>記憶の閲覧で読んだ記憶</h2>${(me.viewed||[]).map(u=>`<article class="panel"><span class="badge">#${esc(u.key)}</span><h2>${esc(u.title)}</h2>${memoryArtHtml(u.key)}${gistLine('要点',u.gist)}<p>${esc(u.text)}</p></article>`).join('')||`<p class="muted">${afterPlay()?'まだ読んでいません。':'交換の時間が終わると「記憶の閲覧」が2枚配られます。番号を選んで読むと、ここに残ります。'}</p>`}`;
function renderRestored(){if(afterPlay())return (S.reveal?renderReveal():'')+afterExchange(S.me)+renderFullHandout(S.me)+othersMemories(S.me);return (S.reveal?renderReveal():'')+afterExchange(S.me)+heading('RESTORED MEMORIES','復元した記憶','見せるかどうかは、自分で決められます。見せると相手の画面にも残ります。')+`<p class="restore-total">復元 <b>${restoredShown(S.me)}</b><span>/ ${S.me.memories.length}</span></p>`+jokerPanel(S.me)+`<div class="stack">${S.me.restored.map(u=>`<article class="panel"><div class="eyebrow">#${esc(u.key)}</div><h2>${esc(u.title)}</h2>${memoryArtHtml(u.key)}${gistLine('要点',u.gist)}<p>${esc(u.text)}</p>${shareControls(u)}</article>`).join('')||'<div class="empty">まだ復元した記憶はありません。自分のBを集めてください。</div>'}</div>`+othersMemories(S.me);}
const sceneRooms={
 management:{name:'管理室',camera:'管理室',facts:[['内側からの退出の鍵は、管理室の端末から設定する。番号は設定した人物だけが知る。','出入り口のロック'],['18時26分、内側からの退出に鍵が設定された。','追加設定の記録']]},
 workshop:{name:'作業場',camera:'作業場',facts:[['プレス機付近：遺体 二人分','遺体の発見状況'],['研磨機付近：遺体 一人分','遺体の発見状況'],['プレス機付近：遺留品 義体の手','現場の遺留品'],['研磨機付近：遺留品 置き型の照明','現場の遺留品']]},
 assembly:{name:'組立プログラミング室',camera:'組立プログラミング室',facts:[]},
 reception:{name:'応接間',camera:'応接間',facts:[['遺留品：旧型端末 スマートフォン','現場の遺留品']]},
 stairs:{name:'階段',camera:null,facts:[]},
 store1:{name:'倉庫1',camera:'倉庫1',facts:[]},
 store2:{name:'倉庫2',camera:'倉庫2',facts:[['遺体 一人分','遺体の発見状況'],['遺留品：警察手帳とロケット','現場の遺留品'],['常設の照明は故障していて、調べるには別の明かりが必要だった。','倉庫2の照明']]},
};
let sceneRoom=null;
function renderCaseFiles(){
 const facts=[['遺体','4人分','1人は死亡が確認されていない','body','bodies'],['鍵','18:26','管理室の端末から内側の鍵を設定','key','lock-time'],['低い音','18:30','約3分後、残った4人が死亡','sound','hum'],['防犯カメラ','時刻なし','画像の順番は出来事の順ではない','cam','camera']];
 return heading('SHARED CASE FILES','事件資料','全員共通の資料です。タップすると全文が読めます。')+`<section class="case-key" aria-label="事件の要点"><h2>要点</h2><div class="key-grid">${facts.map(([k,v,t,c,id])=>`<button type="button" class="key-card ${c}" data-action="caseOpen" data-id="${id}"><span class="key-k">${k}</span><b class="key-v">${v}</b><span class="key-t">${t}</span></button>`).join('')}</div></section>
<section class="case-files" aria-label="事件資料"><div class="case-files-head"><h2>資料</h2><span>全${S.evidence.length}件</span></div><div class="case-tiles">${S.evidence.map((e,i)=>`<button type="button" class="case-tile" data-action="caseOpen" data-id="${esc(e.id)}"><span class="case-thumb">${caseArtHtml(e.id)}</span><span class="case-tile-title"><span class="case-no">${String(i+1).padStart(2,'0')}</span>${esc(e.title)}</span></button>`).join('')}</div></section>
<p class="case-to-scene"><button type="button" data-tab="scene">遺体・遺留品・防犯カメラの場所を3Dで見る →</button></p>`;
}
function renderSceneTop(){
 return `<p class="scene-legend"><span><i class="lg body"></i>遺体</span><span><i class="lg item"></i>遺留品</span><span><i class="lg cam"></i>防犯カメラ</span><small>3Dの印をタップすると中身が見られます。事件資料の全文は「事件資料」タブ。</small></p>`;
}
function openCase(id){
 const list=S.evidence,i=list.findIndex(e=>e.id===id);if(i<0)return;const e=list[i],prev=list[i-1],next=list[i+1];
 $('cardDetail').innerHTML=`<div class="eyebrow">CASE FILE ${String(i+1).padStart(2,'0')} / ${list.length}</div><h2>${esc(e.title)}</h2>${caseArtHtml(e.id)}${gistLine('ひとこと',e.gist)}<div class="dialog-text case-text">${esc(e.text)}</div><div class="case-nav">${prev?`<button type="button" data-action="caseOpen" data-id="${esc(prev.id)}">← ${esc(prev.title)}</button>`:'<span></span>'}${next?`<button type="button" data-action="caseOpen" data-id="${esc(next.id)}">${esc(next.title)} →</button>`:''}</div>`;
 if(!$('cardDialog').open)$('cardDialog').showModal();
 $('cardDialog').scrollTop=0;
}
const evidenceMarks={
 press:{place:'作業場のプレス機付近',bodies:'二人分',items:['義体の手']},
 grinding:{place:'作業場の研磨機付近',bodies:'一人分',items:['置き型の照明']},
 reception:{place:'応接間',bodies:'',items:['旧型端末 スマートフォン']},
 store2:{place:'二階の倉庫2',bodies:'一人分',items:['警察手帳とロケット']},
};
function openEvidenceMark(id){
 const m=evidenceMarks[id];if(!m)return;
 $('cardDetail').innerHTML=`<div class="eyebrow">CASE FILE / 現場の記録</div><h2>${esc(m.place)}</h2><ul class="room-facts">${m.bodies?`<li><b class="mark-body">遺体 ${esc(m.bodies)}</b><small>事件資料「遺体の発見状況」。身元はこの一覧では特定されていない</small></li>`:''}${m.items.map(x=>`<li><b class="mark-item">遺留品 ${esc(x)}</b><small>事件資料「現場の遺留品」</small></li>`).join('')}</ul><p class="muted">遺留品の持ち主と、その場所で死亡した人物が同じであるとは、事件資料では断定されていません。</p>`;
 if($('cardDialog').open)$('cardDialog').close();
 $('cardDialog').showModal();
}
function renderSceneInfo(){
 return `<p><button type="button" class="all-cams" data-action="cameraRoom" data-room="all">防犯カメラの画像をすべて見る（${cameraRecords.length}枚）</button></p>`;
}
function openCameraRoom(room){
 $('cardDetail').innerHTML=`<div class="eyebrow">SECURITY CAMERA / ${room==='all'?'ALL ROOMS':'ROOM'}</div><h2>${room==='all'?'防犯カメラ（すべて）':esc(room)+'の防犯カメラ'}</h2><div class="camera-room-dialog">${renderCameraRecords(room)}</div>`;
 if($('cardDialog').open)$('cardDialog').close();
 $('cardDialog').showModal();
}
function hintPanel(){return `<aside class="panel hint-panel" aria-label="推理の考え方"><div class="eyebrow">HINT / 推理の考え方</div><p><b>犯人は、仲間を閉じ込めて生き残った一人。</b></p><p>事件資料の遺体は四人分。<b>だれが、どこで死んだのか</b>を記憶から突き止めると、残った一人が見えてきます。</p></aside>`;}
function renderCase(){return heading('SHARED CASE FILES','事件資料','全員共通の資料です。ゲーム中いつでも読めます。')+hintPanel()+`<div class="grid case-grid">${S.evidence.map((e,i)=>`<article class="panel"><div class="eyebrow">CASE FILE ${String(i+1).padStart(2,'0')}</div><h2>${esc(e.title)}</h2>${caseArtHtml(e.id)}<p>${esc(e.text)}</p></article>`).join('')}</div>`;}
function renderPhotos(){const extra=S.photos.filter(p=>p.ready);return heading('SECURITY CAMERA / SHARED RECORDS','防犯カメラ','現場に残った23枚の画像。全員が最初から見られます。')+renderCameraRecords(cameraFilter)+(extra.length?`<h2>追加の共有画像</h2><div class="grid">${extra.map(p=>`<article class="panel photo"><a href="${esc(photoUrl(p))}" target="_blank" rel="noopener"><img src="${esc(photoUrl(p))}" alt="${esc(p.title)}" loading="lazy"></a><div class="caption"><h2>${esc(p.title)}</h2><p>${esc(p.caption)}</p></div></article>`).join('')}</div>`:'');}
function openCamera(id){const r=cameraRecords.find(r=>r.id===id);if(!r)return;$('cameraTitle').textContent=`${r.room} / 抽出画像 ${r.id}`;const img=$('cameraImage');img.src=r.src;img.alt=`${r.room}の防犯カメラ抽出画像 ${r.id}`;$('cameraOriginal').href=r.src;$('cameraImageFrame').classList.remove('zoomed');$('cameraZoom').textContent='原寸で見る';$('cameraZoom').setAttribute('aria-pressed','false');$('cameraDialog').showModal();}
function renderTutorial(){
 const me=S.me,first=me.memories.find(m=>!m.done)||me.memories[0],k=first?esc(first.key):'24';
 const steps=`<ol class="intro-steps" aria-label="遊び方の3ステップ">
<li><div class="step-visual"><span class="mini-slot"><span class="mini-a">A</span><span class="mini-b">#${k}-B</span></span></div><b>自分のAを見る</b><span>Aは最初から手元。番号を見れば、探すBが分かる。</span></li>
<li><div class="step-visual"><span class="mini-bubble">#${k}-B 持ってる人？</span></div><b>番号を伝えあう</b><span>持っている人に渡してもらう。手元の他人のBは、渡す前に読める。</span></li>
<li><div class="step-visual"><span class="mini-slot done"><span class="mini-a">A</span><span class="mini-b">B</span></span></div><b>そろうと復元</b><span>同じ番号のBが来た瞬間、1枚の記憶になる。交換が終わると、全員のハンドアウトが完成する。</span></li></ol>`;
 const check=`<article class="panel intro-check"><h2>自己紹介のあとに：共通の記憶を照合する</h2><p class="muted">二枚を選んで、組み合わせてください。</p><div class="tutorial-cards"><button data-action="tutorialPick" data-id="a" class="${tutorialSelected.has('a')?'selected':''}">全員が管理室に集まり、会議をした。</button><button data-action="tutorialPick" data-id="b" class="${tutorialSelected.has('b')?'selected':''}">それぞれが持つ情報をPC3へ手渡した。</button></div><p><button class="primary" data-action="tutorial" ${tutorialSelected.size!==2?'disabled':''}>共通の記憶として照合する</button></p>${me.tutorial?'<p class="intro-done">✓ 全員で管理室に集まり、各自の情報をPC3へ渡した。PC1は外部侵入を防ぐ暗号化を始め、会議後も残って仕上げた。この作業だけでは内側からの退出は妨げられない。</p>':''}</article>`;
 const rules=`<details class="panel intro-rules"><summary>くわしい遊び方</summary><p><b>1.</b> 自分の記憶の前半（A）は、最初から手元にあります。番号を見れば、探すBが分かります（例：#24-A なら #24-B）。</p><p><b>2.</b> Bは他の人の手札にあります。カードに持ち主は書かれていません。持っている人は、本人より先に中身を読めます。</p><p><b>3.</b> 「#24-B持ってる人？」と番号を伝えあい、持っている人に「渡す」で渡してもらいます。交換はありません。</p><p><b>4.</b> 自分のBが手元に来ると、その場で復元されます。</p><p><b>5.</b> 渡さないことも、読んだ内容を偽って話すこともできます。</p><p><b>6.</b> 記憶の交換は15分。終わると、残りの記憶がすべて持ち主へ返され、全員のハンドアウトが完成します。そのあと推理が25分、投票が5分です。事件資料と現場は、推理の時間から見られます。</p><p><b>7.</b> 推理の時間になると、各自に「記憶の閲覧」が2枚配られます。番号を1つ選ぶと、ほかの人の記憶の全文を読めます。</p><p class="muted">UZUの採点：誰よりも早く情報を集められたか／裏切り者を特定できたか／自分が裏切り者だった場合、特定されずに済んだか。</p></details>`;
 return `<section class="intro"><p class="intro-first"><b>まず、自己紹介。</b>PC1から順に「立場」と「今日の担当」を声に出して読んでください。</p><article class="handout"><div class="eyebrow">HANDOUT / 導入情報（PC${me.seat}）</div><div class="handout-seat">AX-0${me.seat}</div><p class="handout-arrival">到着：${esc(me.arrival)}</p>${handoutItems(me)}<p class="handout-note">各モデルは、自らが裏切り者かどうかを判別できません。</p></article>${check}${hintPanel()}${steps}<p class="intro-go"><button class="primary" data-tab="hand">手札へ進む</button></p>${rules}</section>`;
}
function renderVote(){return `<article class="panel"><h2>投票（5分）</h2><p>誰が仲間を閉じ込め、生き残ったと思いますか？</p><form data-form="vote" class="row"><select name="seat" aria-label="投票先">${S.players.map(p=>`<option value="${p.seat}" ${S.me.vote===p.seat?'selected':''}>PC${p.seat}</option>`).join('')}</select><button class="primary">投票する</button></form>${S.me.vote?`<p>現在の投票先：PC${S.me.vote}。締め切りまでは変えられます。</p>`:''}</article>`;}
function renderResults(){return `<article class="panel"><h2>第二テストの投票終了</h2><p>投票を締め切りました。まもなく、この画面で結果が発表されます。</p></article>`;}
const ax=s=>`AX-0${s}`;
function renderReveal(){
 const R=S.reveal;if(!R)return '';
 const block=(st,i)=>{
  const lines=st.kind==='traitor'?st.lines.map((l,j)=>`<p class="${j<2?'rv-big':''}">${esc(l)}</p>`).join(''):st.lines.map(l=>`<p>${esc(l)}</p>`).join('');
  let body=lines;
  if(st.kind==='votes'){const max=Math.max(1,...R.votes.map(v=>v.votes));body+=`<ul class="rv-votes">${R.votes.map(v=>`<li><span class="rv-who">${ax(v.seat)}<small>PC${v.seat}</small></span><span class="rv-bar" aria-hidden="true"><i style="width:${v.votes/max*100}%"></i></span><b>${v.votes}票</b></li>`).join('')}</ul>`;}
  if(st.kind==='reasoning')body+=`<ol class="rv-points">${st.points.map(p=>`<li class="${p.key?'key':''}"><b>${esc(p.head)}</b><span>${esc(p.body)}</span><span class="rv-refs">${p.key?'<em>決め手</em>':''}${p.refs.map(r=>`<code>${esc(r)}</code>`).join('')}</span></li>`).join('')}</ol>${st.closing?`<p class="rv-closing">${esc(st.closing)}</p>`:''}`;
  if(st.kind==='evaluation'&&R.evaluation){
   const E=R.evaluation,list=a=>a.length?a.map(ax).join('、'):'該当するモデルはありません';
   body+=`<dl class="rv-eval"><div><dt>裏切り者を特定したモデル</dt><dd>${esc(list(E.identifiers))}</dd></div><div><dt>${ax(R.traitor)}</dt><dd>${E.identified?'特定されました':'特定を免れました'}<small>（${E.traitorVotes}票）</small></dd></div><div><dt>情報を最も早く集めたモデル</dt><dd>${esc(list(E.fastest))}</dd></div></dl><div class="table-wrap"><table class="rv-table"><thead><tr><th>モデル</th><th>自分で復元した記憶</th><th>投票先</th></tr></thead><tbody>${E.gather.map(g=>`<tr><td>${ax(g.seat)}<small> PC${g.seat}</small></td><td>${g.own} / ${g.need}</td><td>${g.vote?'PC'+g.vote:'—'}</td></tr>`).join('')}</tbody></table></div><p class="rv-basis">基準（仮）：「特定された」は${E.identifiedVotes}票以上。「早く集めた」は、交換の時間の間に自分で集めて復元した割合が最も高いモデル（同じなら、最後の復元が早かったモデル）。</p>${st.closing?`<p class="rv-closing">${esc(st.closing)}</p>`:''}`;
  }
  return `<section class="rv-step rv-${st.kind} ${i===R.steps.length-1?'latest':''}" id="rv-${i}"><div class="eyebrow">${esc(st.eyebrow)}</div><h2>${esc(st.title)}</h2>${body}</section>`;
 };
 return `<article class="reveal" aria-label="結果発表" aria-live="polite"><div class="rv-head"><div class="eyebrow">UZU / SECOND TEST RESULT</div><h1>結果発表</h1></div>${R.steps.map(block).join('')}${R.step<R.total?'<p class="rv-wait">進行担当が次を表示するまで、お待ちください。</p>':''}</article>`;
}
function effectForm(c){
 const ready=afterPlay();
 const read=new Set((S.me.viewed||[]).map(v=>v.key));
 const options=(S.me.viewable||[]).filter(k=>!read.has(k)).map(k=>`<option value="${esc(k)}">#${esc(k)}</option>`).join('');
 return `<form data-form="effect" data-card="${esc(c.id)}" class="stack"><h3>記憶を読む</h3>${ready?'':'<p class="slot-hint">交換の時間が終わると使えます。</p>'}<label class="field">読む記憶の番号<select name="number" ${ready?'':'disabled'}>${options}</select></label><button class="primary" ${ready?'':'disabled'}>この番号を読む（1回で捨て札）</button></form>`;
}
function requestPicker(){
 const open=S.me.memories.filter(m=>!m.done);
 const chip=(value,label,cls='',checked=false)=>`<label class="pick-chip ${cls}"><input type="radio" name="requestPick" value="${esc(value)}" ${checked?'checked':''}><span>${label}</span></label>`;
 return `<fieldset class="field request-pick"><legend>返してほしいカード</legend><div class="pick-row">${chip('','相手に選んでもらう','',true)}${open.map(m=>chip(m.key+'-B','#'+esc(m.key)+'-B','want')).join('')}${chip('__other','その他')}</div><input name="requestOther" maxlength="6" placeholder="例：12-B" aria-label="返してほしいカードの番号" hidden></fieldset>`;
}
function openCard(id){
 const c=S.me.hand.find(c=>c.id===id);if(!c)return;const play=S.phase==='play';
 const action=c.kind==='effect'?`<section data-card-panel="effect">${effectForm(c)}</section>`:`<section data-card-panel="give"><form data-form="give" data-card="${esc(c.id)}" class="stack"><h3>このカードを渡す</h3><label class="field">渡す相手<select name="to" aria-label="カードを渡す相手">${seats()}</select></label><button class="primary" ${!play?'disabled':''}>渡す</button>${play?'':'<p class="muted">渡せるのは交換の時間中だけです。</p>'}</form></section>`;
 $('cardDetail').innerHTML=`<div class="eyebrow">${c.kind==='b'?'MEMORY FRAGMENT':c.kind==='effect'?'EFFECT CARD':'UNREADABLE DATA'}</div><h2 class="${c.kind==='joker'?'corrupted-label':''}">${esc(cardLabel(c))}</h2><div class="dialog-card-preview">${c.kind==='b'?memoryArtHtml(c.id.replace(/-B$/,''),'B'):''}<div class="dialog-text">${cardBody(c)}</div></div>${c.point?pointLine(c.point)+'<p class="muted">この文は、いま持っている人にだけ見えます。だれの記憶かは、渡すときに分かります。</p>':''}${action}`;
 memoryArt.hydrate($('cardDetail'));$('cardDialog').showModal();
}
function openSlot(key){
 const m=S.me.memories.find(m=>m.key===key);if(!m)return;
 const u=S.me.restored.find(u=>u.key===key);
 $('cardDetail').innerHTML=`<div class="eyebrow">YOUR MEMORY / #${esc(key)}</div><h2>${m.done?'復元した記憶':'自分の記憶（A）'}</h2>${u?`<div class="dialog-card-preview">${memoryArtHtml(key)}<div class="dialog-text"><b>${esc(u.title)}</b>${gistLine('要点',u.gist)}${esc(u.text)}</div></div><p class="muted">見せるかどうかは「復元」タブで選べます。</p>`:''}<div class="dialog-card-preview">${memoryArtHtml(key,'A')}<div class="dialog-text">${m.place?`<span class="place">場所：${esc(m.place)}</span><br>`:''}${esc(m.a)}</div></div>${m.done?'':`<p class="slot-hint">同じ番号の <b>#${esc(key)}-B</b> は、他の人の手札にあります。手元に来ると、その場で復元されます。</p>`}`;
 memoryArt.hydrate($('cardDetail'));$('cardDialog').showModal();
}
function renderHandoutCard(me){
 const open=disclosureState.get('handout')??false;
 return `<details class="panel fold my-handout" data-disclosure="handout" ${open?'open':''}><summary><span class="eyebrow">HANDOUT</span> AX-0${me.seat}（PC${me.seat}）<small>到着 ${esc(me.arrival)}</small></summary>${handoutItems(me)}<p class="handout-note">各モデルは、自らが裏切り者かどうかを判別できません。</p></details>`;
}
let timelineDraft={time:'',text:''};
function timelineItem(x,locked){
 if(x.fixed)return `<li class="tl-item tl-fixed"><span class="tl-time">${x.time?esc(x.time):'--:--'}</span><div class="tl-body"><p>${esc(x.text)}</p><small>最初から分かっている記録</small></div></li>`;
 return `<li class="tl-item"><span class="tl-time">${x.time?esc(x.time):'--:--'}</span><div class="tl-body"><p>${esc(x.text)}</p><small>${esc(x.by)}が追加${x.editedBy?`・${esc(x.editedBy)}が修正`:''}</small></div>${locked?'':`<div class="tl-tools"><button type="button" class="small-button" data-action="timelineEdit" data-id="${esc(x.id)}">直す</button><button type="button" class="small-button" data-action="timelineRemove" data-id="${esc(x.id)}">消す</button></div>`}</li>`;
}
function renderTimeline(){
 const locked=S.phase==='finished',items=S.timeline||[];
 const timed=items.filter(x=>x.time),untimed=items.filter(x=>!x.time);
 const form=locked?'':`<form data-form="timelineAdd" class="panel tl-form"><div class="tl-inputs"><label class="field tl-time-field">時刻<input type="time" name="time" value="${esc(timelineDraft.time)}" aria-label="時刻（分からなければ空欄）"></label><label class="field tl-text-field">出来事<input name="text" maxlength="200" required value="${esc(timelineDraft.text)}" placeholder="例：PC3が管理室に入った" aria-label="出来事"></label></div><div class="tl-form-foot"><small>時刻が分からなければ空欄で追加できます。</small><button class="primary">追加</button></div></form>`;
 const min=t=>{const [h,m]=t.split(':').map(Number);return h*60+m;};
 let prev=null;
 const rail=timed.map(x=>{const gap=prev===null?0:min(x.time)-prev;prev=min(x.time);return `${gap>=2?`<li class="tl-gap" style="height:${Math.min(72,gap*6)}px"><span>＋${gap}分</span></li>`:''}${timelineItem(x,locked)}`;}).join('');
 const list=items.length?`<ol class="tl-list tl-rail">${rail}</ol>${untimed.length?`<h2 class="tl-sub">時刻が分からない出来事</h2><ol class="tl-list">${untimed.map(x=>timelineItem(x,locked)).join('')}</ol>`:''}`:'<div class="empty">まだ何もありません。</div>';
 return heading('SHARED TIMELINE','時系列','全員が同じものを見ています。色の付いた行は最初から分かっている記録です。')+(form?`<details class="fold tl-add" data-disclosure="tlAdd" ${disclosureState.get('tlAdd')?'open':''}><summary>＋ 出来事を追加する</summary>${form}</details>`:'')+list;
}
function openTimelineEdit(id){
 const x=(S.timeline||[]).find(x=>x.id===id);if(!x)return;
 $('cardDetail').innerHTML=`<div class="eyebrow">SHARED TIMELINE</div><h2>出来事を直す</h2><form data-form="timelineEdit" data-id="${esc(x.id)}" class="stack"><label class="field">時刻<input type="time" name="time" value="${esc(x.time)}"></label><label class="field">出来事<input name="text" maxlength="200" required value="${esc(x.text)}"></label><button class="primary">直した内容で保存</button></form>`;
 $('cardDialog').showModal();
}
function renderHost(){
 const r=remaining();
 $('host').innerHTML=`<div class="host-head"><div class="eyebrow">FACILITATOR / PRIVATE CONTROL</div><h1>進行画面 / オンライン版</h1><p><b>この画面は最後まで開いたままにしてください。</b>全員のカード操作と時間のお知らせ・投票の締め切りを、この画面が処理しています。閉じても部屋は残り、同じブラウザで開き直すと再開します。</p><p><button type="button" data-action="copyHost">進行画面のURLをコピー</button> <button type="button" data-action="wake">スリープ防止を有効にする</button></p><p>部屋 ${esc(S.id)} ／ ${names[S.phase]} ／ 配る${S.cardCount}枚・記憶${S.pairCount}組 <span class="timer" data-timer hidden></span></p></div><div class="panel"><h2>参加リンク</h2><p>各PCには、自分のリンクだけを「コピー」して送ってください。この進行画面で参加リンクを開かないでください（開いた端末にそのPCが固定されます）。進行画面のURLは共有しないでください。</p>${S.invites.map(p=>{const link=makeLink(S.id,p.token);return `<div class="invite"><b>PC${p.seat}</b><input readonly value="${esc(link)}" aria-label="PC${p.seat}の参加リンク"><button type="button" data-action="copyInvite" data-seat="${p.seat}">コピー</button></div>`;}).join('')}</div><div class="panel"><h2>進行</h2><div class="host-controls"><button class="primary" data-host-action="begin" ${S.phase!=='lobby'?'disabled':''}>開始してカードを配る（交換15分）</button><button data-host-action="endExchange" ${S.phase!=='play'?'disabled':''}>交換を終えて推理へ（残りを返却・25分）</button><button data-host-action="votePhase" ${S.phase!=='discuss'?'disabled':''}>推理を終えて投票へ（5分）</button><button data-host-action="finish" ${S.phase!=='vote'?'disabled':''}>投票を締め切る</button><button class="primary" data-host-action="reveal" data-quick="1" ${S.phase!=='finished'||(S.reveal?.step||0)>=S.revealTotal?'disabled':''}>${S.reveal?'結果発表：次を表示する':'結果発表を始める'}（${S.reveal?.step||0}/${S.revealTotal}）</button><button data-host-action="twist" data-quick="1" ${S.phase!=='finished'||(S.reveal?.step||0)<S.revealTotal||S.twistState!=='none'?'disabled':''}>記録の乱れを起こす（1回だけ）${S.twistState==='running'?'：いま表示中':S.twistState==='done'?'：終わりました':''}</button></div>${(S.reveal?.step||0)>=S.revealTotal?'<p class="muted">「以上で、第二テストを終了します」を読み終えてから「記録の乱れ」を押してください。2秒後、全員の画面が同時に事件資料に変わり、合計の人数が11秒間だけ変わって元へ戻ります（全部で約20秒）。UZUは何も説明しません。押すと同時に部屋を暗くすると、見逃しにくくなります。</p>':''}<p>${S.progress.map(p=>`PC${p.seat}：${p.tutorial?'導入済':'導入前'} / 手札${p.hand}枚 / 復元${p.restored}/${p.needed}${p.vote?' / 投票済':''}`).join('<br>')}</p>${S.results?`<p><b>投票結果</b>：${S.results.map(r=>`PC${r.seat} ${r.votes}票`).join(' ／ ')}</p>`:''}<p class="muted">流れは、記憶の交換15分 → 推理25分 → 投票5分。<b>交換と推理は、時間が来ても自動では次へ移りません。</b>「交換を終えて推理へ」を押すと、残りの記憶が持ち主へ返され、全員のハンドアウトが完成し、事件資料と現場が開きます。「推理を終えて投票へ」で投票に移ります。投票は5分で自動的に締め切られます。この画面から先に締め切ることもできます。</p></div><details class="panel fold host-script" data-disclosure="hostScript" ${disclosureState.get('hostScript')??S.phase==='discuss'?'open':''}><summary>UZUの読み上げ：事件資料のひとこと（${S.evidence.length}件・約1分半）</summary><p class="muted">「交換を終えて推理へ」を押したら、すぐに読みます（推理の25分に含みます）。</p><ol>${S.evidence.map(e=>`<li><b>${esc(e.title)}</b><br>${esc(e.gist)}</li>`).join('')}</ol></details><details class="panel fold" data-disclosure="hostSus" ${disclosureState.get('hostSus')?'open':''}><summary>だれが、だれの不審な点を知っているか（進行担当だけ。読み上げない）</summary><p class="muted">それぞれの画面にだけ出ています。</p><ol>${S.suspects.map(x=>`<li><b>PC${x.holder} → PC${x.seat}</b>（#${esc(x.key)}）<br>${esc(x.line)}</li>`).join('')}</ol></details>${S.reveal?`<div class="panel host-reveal"><h2>参加者の画面に出ている結果発表（${S.reveal.step}/${S.revealTotal}）</h2>${renderReveal()}</div>`:S.phase==='finished'?'<div class="panel"><p class="muted">投票を締め切りました。「結果発表を始める」を押すと、全員の画面に1段ずつ結果が出ます（投票結果 → 事件記録 → 照合の手順 → 裏切り者 → 評価）。UZUの台詞は、画面の文をそのまま読みます。</p></div>':''}${S.returnLog.length?`<div class="panel"><h2>返却の記録</h2><p>${S.returnLog.map(r=>`#${esc(r.id)}→最後はPC${r.holder}`).join(' ／ ')}</p></div>`:''}<div class="panel"><h2>全員の時系列（${(S.timeline||[]).length}件）</h2>${(S.timeline||[]).length?`<ol class="tl-list">${S.timeline.map(x=>timelineItem(x,true)).join('')}</ol>`:'<p class="muted">まだ書き込みはありません。</p>'}</div><div class="panel"><h2>この試作のルール</h2><p>Wordの13章「記憶カード32組」をそのまま使用。各自のA（計32枚）は最初から手元にあり、奪われません。配るのはB32枚＋読取不能データ1枚の33枚（3人が7枚、2人が6枚）。<b>配り先は毎回同じ</b>ですが、参加者の画面ではシャッフルして見せます（参加者には言わないでください）。自分のBは自分に配られず、手元に来るとその場で復元されます。カードは「渡す」だけ（交換なし）。交換の時間が終わると各PCに「記憶の閲覧」2枚を配る（番号を選んで他の人の記憶を読む）。データはFirebaseに保存されます。進行画面を閉じている間は、操作が待機します。</p></div><h2>登録済みの防犯カメラ</h2>${renderCameraRecords(cameraFilter)}`;
}
document.addEventListener('click',async e=>{
 const cardMode=e.target.closest('[data-card-mode]');if(cardMode){$('cardDetail').querySelectorAll('[data-card-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b===cardMode)));$('cardDetail').querySelectorAll('[data-card-panel]').forEach(p=>p.hidden=p.dataset.cardPanel!==cardMode.dataset.cardMode);return;}
 const memoryButton=e.target.closest('[data-memory-open]');if(memoryButton){await memoryArt.open(memoryButton.dataset.memoryOpen);return;}
 const cameraButton=e.target.closest('[data-action="cameraOpen"],[data-action="cameraFilter"],[data-action="cameraZoom"]');
 if(cameraButton){if(cameraButton.dataset.action==='cameraOpen')openCamera(cameraButton.dataset.id);else if(cameraButton.dataset.action==='cameraFilter'){cameraFilter=cameraButton.dataset.room;render(true);}else{const zoomed=$('cameraImageFrame').classList.toggle('zoomed');$('cameraZoom').textContent=zoomed?'全体を表示':'原寸で見る';$('cameraZoom').setAttribute('aria-pressed',String(zoomed));}return;}
 const tabButton=e.target.closest('[data-tab]');if(tabButton){const next=tabButton.dataset.tab,same=tab===next;tabScroll.set(tab,window.scrollY);tab=next;render(true);window.scrollTo({top:same?0:tabScroll.get(tab)||0,behavior:'instant'});return;}
 const hostButton=e.target.closest('[data-host-action]');if(hostButton){if(!hostButton.dataset.quick&&!confirm('進行を変更しますか？'))return;await action({type:hostButton.dataset.hostAction,id:hostButton.dataset.id});return;}
 const b=e.target.closest('[data-action]');if(!b)return;const a=b.dataset.action;
 if(a==='copyHost'){try{await navigator.clipboard.writeText(location.href);toast('進行画面のURLをコピーしました。参加者には渡さないでください。');}catch{toast('アドレス欄のURLをコピーしてください。');}}
 else if(a==='copyInvite'){const p=S.invites.find(p=>p.seat===Number(b.dataset.seat));try{await navigator.clipboard.writeText(makeLink(S.id,p.token));toast('PC'+p.seat+'の参加URLをコピーしました。');}catch{toast('参加リンク欄を選択してコピーしてください。');}}
 else if(a==='wake'){try{window.uzuWakeLock=await navigator.wakeLock.request('screen');toast('スリープ防止を有効にしました。この画面を開いたままにしてください。');}catch{toast('この環境では使えません。パソコンの設定でスリープを止めてください。');}}
 else if(a==='open')openCard(b.dataset.id);
 else if(a==='slotOpen')openSlot(b.dataset.key);
 else if(a==='cameraRoom')openCameraRoom(b.dataset.room);
 else if(a==='caseOpen')openCase(b.dataset.id);
 else if(a==='timelineEdit')openTimelineEdit(b.dataset.id);
 else if(a==='timelineRemove'){if(confirm('この出来事を時系列から消しますか？　全員の画面から消えます。')&&await action({type:'timelineRemove',id:b.dataset.id}))toast('時系列から消しました。');}
 else if(a==='handFilter'){handFilter=b.dataset.kind;render(true);}
 else if(a==='decline')await action({type:'decline',offerId:b.dataset.offer});
 else if(a==='tutorialPick'){const id=b.dataset.id;tutorialSelected.has(id)?tutorialSelected.delete(id):tutorialSelected.add(id);render(true);}
 else if(a==='tutorial'){await action({type:'tutorial'});toast('共通の記憶を照合しました。手札を確認してください。');}
});
document.addEventListener('input',e=>{const form=e.target.closest('[data-form="timelineAdd"]');if(form&&(e.target.name==='time'||e.target.name==='text'))timelineDraft[e.target.name]=e.target.value;});
document.addEventListener('change',e=>{
 if(e.target.name!=='requestPick')return;
 const other=e.target.form?.querySelector('[name="requestOther"]');if(!other)return;
 other.hidden=e.target.value!=='__other';other.required=!other.hidden;if(!other.hidden)other.focus();
});
document.addEventListener('toggle',e=>{if(e.target.matches('details[data-disclosure]')&&e.target.isConnected)disclosureState.set(e.target.dataset.disclosure,e.target.open);},true);
window.addEventListener('message',e=>{
 const frame=$('sceneFrame');
 if(e.origin!==location.origin||e.source!==frame.contentWindow)return;
 const h=Number(e.data?.height);
 if(e.data?.type==='second-test-scene-height'&&Number.isFinite(h)&&h>=300&&h<=10000)frame.style.setProperty('--scene-height',`${Math.ceil(h)}px`);
 if(e.data?.type==='second-test-scene-room'){const id=e.data.room===null?null:String(e.data.room);if(id!==null&&!sceneRooms[id])return;sceneRoom=id;if(tab==='scene')$('sceneInfo').innerHTML=renderSceneInfo();}
 if(e.data?.type==='second-test-scene-mark')openEvidenceMark(String(e.data.id));
 if(e.data?.type==='second-test-scene-camera'){const r=sceneRooms[String(e.data.room)];if(r?.camera)openCameraRoom(r.camera);}
 if(e.data?.type==='second-test-scene-focus'&&tab==='scene'&&matchMedia('(max-width:760px)').matches){
  const y=Number(e.data.top);if(!Number.isFinite(y)||y<0||y>10000||!Number.isFinite(h)||h<1||h>2000)return;
  const top=frame.getBoundingClientRect().top+window.scrollY+y-Math.max(16,(window.innerHeight-90-h)/2);
  window.scrollTo({top:Math.max(0,top),behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
 }
});
document.addEventListener('submit',async e=>{
 const form=e.target.closest('[data-form]');if(!form)return;e.preventDefault();const f=new FormData(form),type=form.dataset.form;
 if(type==='effect'&&!confirm('この効果カードを使いますか？　使うと捨て札になります。'))return;
 const pick=f.get('requestPick'),request=pick==='__other'?f.get('requestOther'):pick;
 if(type==='offer'&&pick==='__other'&&!String(request||'').trim()){toast('返してほしいカードの番号を入力してください。');return;}
 const a={type,to:f.get('to'),cardId:form.dataset.card||f.get('cardId'),request,offerId:form.dataset.offer,key:form.dataset.key,seat:f.get('seat'),number:f.get('number'),keep:f.get('keep'),time:f.get('time'),text:f.get('text'),id:form.dataset.id};
 if(await action(a)){if($('cardDialog').open)$('cardDialog').close();if(type==='offer')toast('交換を申し込みました。');if(type==='vote')toast('投票を保存しました。');if(type==='share')toast('記憶を見せました。');if(type==='timelineAdd'){timelineDraft={time:'',text:''};render(true);toast('時系列に追加しました。');}if(type==='timelineEdit')toast('時系列を直しました。');}
});
const operator=new URLSearchParams(location.hash.slice(1)).get('operator');
if(!params.get('room')){
 $('soloStart').hidden=$('createRoom').hidden=true;
 if(operator){$('fileStartup').textContent='進行担当の確認中…';$('fileStartup').hidden=false;try{await unlockHost(operator);$('fileStartup').textContent='進行担当として開いています。「5人用の部屋を作る」で本番の部屋、「ひとりで確認する」で確認用の部屋を作れます。このURLは参加者に渡さないでください。';$('soloStart').hidden=$('createRoom').hidden=false;history.replaceState(null,'',location.pathname);}catch(e){$('fileStartup').textContent=e.message;}}
 else{$('fileStartup').textContent='参加者の方は、進行担当から受け取った「PC別のリンク」を開いてください。';$('fileStartup').hidden=false;}
}
if(params.get('room')&&params.get('key')){
 auth={room:params.get('room'),key:params.get('key')};
 try{accept(await request(`/api/rooms/${auth.room}`));if(!S.host){await action({type:'join'});tab=S.me.tutorial?'hand':'tutorial';}render(true);}catch(e){toast(e.message);}
 setInterval(poll,1200);
}else if(params.get('start')==='solo'){
 create(true);
}
