(() => {
 'use strict';
 const D=window.NEXUS_DATA,P=window.NEXUS_PORTALS?.sites||[],C=window.NexusCore,$=id=>document.getElementById(id),p=new URLSearchParams(location.search);
 const review=location.pathname.endsWith('/review.html');
 for(const [id,label] of [['phaseFilter','公開段階'],['pcFilter','閲覧対象'],['sourceFilter','掲載元']])$(id).setAttribute('aria-label',label);
 const state={review,pixel:p.get('mode')!=='real',pc:/^[1-5]$/.test(p.get('pc')||'')?Number(p.get('pc')):null,phase:review?2:(p.get('phase')==='2'?2:1),unlocked:p.get('phase')==='1b'||p.get('phase')==='2'};
 let query=p.get('q')||'',all=p.get('view')==='all',hasResults=!!query||all,grid=false,left=1200,selectedPc=state.pc||1,tick=null;
 const blank=()=>Array(D.questions[1].length).fill(false),WAIT=30000;let done=blank(),phaseFilter='all',pcFilter='all',sourceFilter='all';
 const stored=(k,fallback)=>{try{return JSON.parse(sessionStorage.getItem(k))??fallback;}catch{return fallback;}};
 const save=(k,v)=>{try{sessionStorage.setItem(k,JSON.stringify(v));}catch{}};
 const clock=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');
 function log(type,value){if(review||!state.pc)return;try{const items=JSON.parse(localStorage.getItem('uzu_search_log')||'[]');items.push({pc:state.pc,phase:String(state.phase),type,value,at:Date.now(),seq:items.length+1});localStorage.setItem('uzu_search_log',JSON.stringify(items));}catch{}}
 function toast(message){$('toast').textContent=message;$('toast').hidden=false;setTimeout(()=>$('toast').hidden=true,3200);}
 function restore(){if(!state.pc)return;done=blank().map((_,i)=>Boolean(stored('uzu_done_pc'+state.pc,[])[i]));state.unlocked=state.unlocked||done[1]||stored('uzu_unlocked_pc'+state.pc,false);const deadline=stored('nexus_deadline_pc'+state.pc,null);if(deadline)left=Math.max(0,Math.ceil((deadline-Date.now())/1000));}
 function accessible(){let list=[...C.available(D,state),...P];if(review){if(phaseFilter!=='all')list=list.filter(a=>String(a.phase??1)===phaseFilter);if(pcFilter==='common')list=list.filter(a=>!a.audience);else if(pcFilter!=='all')list=list.filter(a=>a.audience?.includes(Number(pcFilter)));}if(sourceFilter!=='all')list=list.filter(a=>a.source===sourceFilter);return list;}
 function unlock(){if(state.unlocked)return;state.unlocked=true;save('uzu_unlocked_pc'+state.pc,true);const f=document.createElement('div');f.className='glitch';document.body.append(f);setTimeout(()=>f.remove(),750);renderSuggestions();if(hasResults)renderResults();renderQuestions();}
 function startClock(){if(review||state.phase!==1||tick)return;const key='nexus_deadline_pc'+state.pc;if(!stored(key,null))save(key,Date.now()+left*1000);const update=()=>{left=Math.max(0,Math.ceil((stored(key,Date.now())-Date.now())/1000));$('testClock').textContent=clock(left);updateWait();if(!state.unlocked&&left<=600)unlock();if(!left){clearInterval(tick);tick=null;renderQuestions();}};update();if(left)tick=setInterval(update,1000);}
 // 5問目（人を選ぶ問題）は、まちがえると30秒待つ。待ち時間は開き直しても続く。
 const waitKey=()=>'uzu_wait_pc'+state.pc;
 function updateWait(){const note=$('waitNote');if(!note)return;const s=Math.ceil((stored(waitKey(),0)-Date.now())/1000),wait=s>0;$('questions').querySelectorAll('[data-pick]').forEach(b=>b.disabled=wait);if(wait)note.textContent='その個体ではありません。ほかの個体の記事を聞いてみてください。あと'+s+'秒で答え直せます。';else if(note.textContent)note.textContent='もう一度、選べます。';}
 function solve(i){done[i]=true;save('uzu_done_pc'+state.pc,done);if(i===1)unlock();renderQuestions();}
 function questionHint(q,i){
  if(q.kind==='seat')return '◆ 誰が持っているか、ほかの個体に聞いてください。';
  if(q.kind==='sum')return '◆ 五人で数字を出しあってください。';
  if(q.cross)return '◆ '+C.esc(q.cross)+'に聞いてください。';
  if(i===2&&!state.unlocked)return '◆ 自分だけの記事は、2問目に正解するか、10分たつと開きます。';
  return '';
 }
 function answerForm(q,i){
  if(done[i])return '<p class="answer-status">✓ CLEARED</p>';
  if(left<=0)return '<p class="answer-status">回答時間は終了しました。</p>';
  if(q.kind==='seat')return '<div class="pick-row" role="group" aria-label="設問'+(i+1)+'の答え">'+[1,2,3,4,5].filter(n=>n!==state.pc).map(n=>'<button type="button" data-pick="'+n+'" data-index="'+i+'">PC'+n+'<small>'+C.esc(D.pcLabels[n])+'</small></button>').join('')+'</div><p class="answer-status" id="waitNote" role="status"></p>';
  return '<form class="answer-row" data-question="'+i+'"><input name="answer" aria-label="設問'+(i+1)+'の答え" placeholder="'+(q.kind==='sum'?'数字を入力':'答えを入力')+'" '+(q.kind==='sum'?'inputmode="numeric" ':'')+'autocomplete="off"><button>回答</button></form><p class="answer-status" id="answerStatus'+i+'" role="status"></p>';
 }
 function renderQuestions(){
  if(review||!state.pc||state.phase!==1)return;
  const qs=D.questions[state.pc],n=done.filter(Boolean).length;$('cleared').textContent=n+'/'+qs.length;
  $('questions').innerHTML=(n===qs.length?'<p class="all-clear"><b>すべて一致しました。</b>まだ終わっていない個体に、持っている記事の内容を伝えてください。</p>':'')+qs.map((q,i)=>{const hint=done[i]?'':questionHint(q,i);return '<section class="question"><span class="question-number">QUESTION '+String(i+1).padStart(2,'0')+'</span><p>'+C.ruby(q.text)+'</p>'+(q.kind==='sum'?'<ul class="sum-parts">'+D.sumParts.map(([pc,label])=>'<li'+(pc==='PC'+state.pc?' class="mine"':'')+'><b>'+pc+'</b>'+C.esc(label)+'</li>').join('')+'</ul>':'')+(hint?'<p class="cross">'+hint+'</p>':'')+answerForm(q,i)+'</section>';}).join('');
  $('questions').querySelectorAll('[data-question]').forEach(form=>form.onsubmit=e=>{e.preventDefault();const i=Number(form.dataset.question),v=form.elements.answer.value;if(!v.trim())return;if(C.correct(qs[i],v))solve(i);else $('answerStatus'+i).textContent='答えが一致しません。もう一度確認してください。';});
  $('questions').querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>{const i=Number(b.dataset.index);if(stored(waitKey(),0)>Date.now())return;if(qs[i].answers.includes('PC'+b.dataset.pick))solve(i);else{save(waitKey(),Date.now()+WAIT);updateWait();}});
  updateWait();
 }
 function renderSuggestions(){const words=review?D.commonQueries:state.phase===2?D.phase2Queries:state.unlocked?D.commonQueries.slice(0,3).concat(D.pcQueries[state.pc]||[]):D.commonQueries;$('suggestions').innerHTML=words.slice(0,7).map(w=>'<button data-query="'+C.esc(w)+'">'+C.esc(w)+'</button>').join('');$('suggestions').querySelectorAll('[data-query]').forEach(b=>b.onclick=()=>search(b.dataset.query));}
 function updateUrl(){const next=new URLSearchParams(location.search);next.delete('q');next.delete('view');if(query)next.set('q',query);else if(all)next.set('view','all');history.replaceState(null,'',location.pathname+'?'+next);}
 function renderResults(){
  const list=C.search(accessible(),query),homes=list.filter(a=>a.kind==='portal').length;
  $('resultHeading').textContent=query?'「'+query+'」の検索結果':'アクセスできるサイトと記事';
  $('resultCount').textContent=list.length+'件 ／ 記事 '+(list.length-homes)+'・ホーム '+homes+(review?' ／ 投票前のみ':'');
  $('results').className=grid?'image-grid':'';$('listView').setAttribute('aria-pressed',String(!grid));$('gridView').setAttribute('aria-pressed',String(grid));
  $('results').innerHTML=list.length?list.map(a=>{
   const s=C.profile(a),url=C.siteLink(a,state,query),picture='<img src="'+C.image(a,state.pixel)+'" width="768" height="432" alt="'+C.esc(a.title)+'のイメージ" loading="lazy">';
   return grid?'<a class="image-result" href="'+url+'">'+picture+'<div><small>'+C.esc(s.name)+(a.kind==='portal'?'　ホームページ':'')+'</small><h2>'+C.esc(a.title)+'</h2><small>'+C.esc(s.host)+'</small></div></a>':'<article class="result"><div><a href="'+url+'"><div class="result-brand"><span class="favicon" style="--accent:'+s.accent+'">'+C.esc(s.mark)+'</span><div><div class="publisher-name">'+C.esc(s.name)+(a.kind==='portal'?' <span class="home-result-label">ホームページ</span>':'')+'</div><div class="result-url">'+C.esc(s.host)+' › '+C.esc(a.section)+'</div></div></div><h2>'+C.esc(a.title)+'</h2></a><p class="one-liner">'+(a.kind==='portal'?C.esc(a.summary):C.ruby(a.summary))+'</p><p class="result-meta">'+C.esc(a.date)+(a.notice?'　·　'+C.esc(a.notice):'')+'</p></div><a class="result-image" href="'+url+'" tabindex="-1" aria-hidden="true">'+picture+'</a></article>';
  }).join(''):'<div class="empty"><h2>一致する公開情報が見つかりませんでした。</h2><p>別の言葉に変えるか、検索範囲を確認してください。</p><button class="solid-button" id="emptyAll">閲覧できるサイトを一覧で見る</button></div>';
  if($('emptyAll'))$('emptyAll').onclick=()=>search('',true);
 }
 function render(){document.body.classList.toggle('has-results',hasResults);$('resultsPanel').hidden=!hasResults;$('homeContent').hidden=hasResults;$('query').value=query;if(hasResults)renderResults();renderSuggestions();}
 function search(value,showAll=false){query=value.trim();all=showAll;hasResults=!!query||all;log('search',query||'[公開索引一覧]');updateUrl();render();window.scrollTo({top:0,behavior:'smooth'});}
 function begin(){state.pc=selectedPc;restore();const u=new URLSearchParams(location.search);u.set('pc',state.pc);history.replaceState(null,'',location.pathname+'?'+u);$('introDialog').close();$('testStrip').hidden=state.phase!==1;$('testIdentity').textContent='PC-'+String(state.pc).padStart(2,'0')+' / '+D.pcLabels[state.pc];$('pcBadge').textContent=String(state.pc).padStart(2,'0');renderQuestions();startClock();render();}
 document.body.classList.toggle('pixel',state.pixel);document.title=review?'NEXUS｜投票前サイト確認':'NEXUS｜第一・第二テスト検索';$('staffBadge').hidden=!review;$('reviewFilters').hidden=!review;$('homeNote').textContent=review?'制作確認用：投票前37記事＋4サービス。回答・待ち時間なしで確認できます。':'検索結果のサイト名を選ぶと、そのサイトへ移動します。';
 const captions=['OFFICIAL / AKASHA','VIDEO / LIVE','COMMUNITY / SNS','PUBLIC SERVICE'];
 $('explore').innerHTML=P.map((a,i)=>'<a class="explore-card" href="'+C.siteLink(a,state,query)+'"><img src="'+C.image(a,state.pixel)+'" width="768" height="432" alt=""><span class="card-label"><span><small>'+captions[i]+'</small><strong>'+C.esc(a.source)+'</strong></span><b>→</b></span></a>').join('');
 const sources=[...new Set([...D.articles,...P].map(a=>a.source))];$('sourceFilter').innerHTML+='<option disabled>────────</option>'+sources.map(s=>'<option value="'+C.esc(s)+'">'+C.esc(s)+'</option>').join('');
 $('searchForm').onsubmit=e=>{e.preventDefault();search($('query').value);};$('home').onclick=()=>{query='';all=false;hasResults=false;updateUrl();render();window.scrollTo(0,0);};$('browseAll').onclick=()=>search('',true);$('listView').onclick=()=>{grid=false;renderResults();};$('gridView').onclick=()=>{grid=true;renderResults();};$('imageSearch').onclick=()=>{grid=true;search($('query').value,true);};$('settings').onclick=()=>$('filters').hidden=!$('filters').hidden;$('closeFilters').onclick=()=>$('filters').hidden=true;
 for(const id of ['phaseFilter','pcFilter','sourceFilter'])$(id).onchange=()=>{phaseFilter=$('phaseFilter').value;pcFilter=$('pcFilter').value;sourceFilter=$('sourceFilter').value;hasResults=true;all=!query;render();};
 $('resetFilters').onclick=()=>{$('phaseFilter').value='all';$('pcFilter').value='all';$('sourceFilter').value='all';phaseFilter=pcFilter=sourceFilter='all';render();};$('closeQuestions').onclick=()=>$('questionsDialog').close();$('showQuestions').onclick=()=>{renderQuestions();$('questionsDialog').showModal();};$('identity').onclick=()=>{if(review){$('filters').hidden=false;return;}if(state.phase===1&&state.pc){renderQuestions();$('questionsDialog').showModal();}else toast(state.pc?'PC-'+state.pc+' / '+D.pcLabels[state.pc]:'個体を選択してください。');};
 $('seats').innerHTML=[1,2,3,4,5].map(pc=>'<button class="'+(pc===selectedPc?'selected':'')+'" data-seat="'+pc+'">PC-'+String(pc).padStart(2,'0')+'<br>'+D.pcLabels[pc]+'</button>').join('');$('seats').querySelectorAll('[data-seat]').forEach(b=>b.onclick=()=>{selectedPc=Number(b.dataset.seat);$('seats').querySelectorAll('[data-seat]').forEach(x=>x.classList.toggle('selected',x===b));});$('startTest').onclick=begin;
 if(review){render();}else{restore();if(!state.pc||state.phase===1&&!stored('nexus_deadline_pc'+state.pc,null)){$('introDialog').showModal();render();}else{selectedPc=state.pc;begin();}}
 // 旧確認画面の記事リンクも、新しい掲載元ページへ引き継ぐ。
 const legacyId=decodeURIComponent(location.hash.slice(1));const legacy=D.articles.find(a=>a.id===legacyId);if(legacy&&accessible().some(a=>a.id===legacyId))location.replace(C.siteLink(legacy,state,query));
})();
