const app=document.querySelector('#app'), sound=document.querySelector('#sound'), menu=document.querySelector('#menu');
const key='chicken-or-fish.seafood.v2';
let s=fresh();
try {
 const stored=JSON.parse(localStorage.getItem(key));
 if(stored?.version===2)s=stored;
 else {
  const old=JSON.parse(localStorage.getItem('chicken-or-fish.seafood.v1'));
  if(old?.version===1&&old.started){
   for(const name of ['started','score','correct','mistakes','listened','heardRight','orders','elapsed','text'])s[name]=old[name];
   s.season[0]=old.season[0];
   s.m=[0,1,1,2,3,3][old.m];
   s.screen='home';s.resume='brief';
   if([0,2,3].includes(old.m)){
    s.i=old.i;
    s.resume=old.screen==='home'?old.resume:old.screen;
    if(s.resume==='task'&&(old.m!==2||old.i<5)){
     for(const name of ['miss','basket','phase','done','options','played','transcript','exempt'])s[name]=old[name];
    }
   }
  }
 }
}catch{}
let last=Date.now(),audio=null,serial=0,auto=null,notice='',error=false,mark=null;
function save(){const now=Date.now();if(s.screen==='task'&&!document.hidden&&!s.review)s.elapsed+=Math.min(now-last,60000);last=now;try{localStorage.setItem(key,JSON.stringify(s))}catch{}}
setInterval(save,5000);window.addEventListener('pagehide',save);document.addEventListener('visibilitychange',save);
function quiet(){serial++;if(audio){audio.pause();audio=null}clearTimeout(auto)}
function play(files){
 quiet();if(s.text)return;
 const token=serial,queue=[...files];
 function step(){if(token!==serial||!queue.length)return;audio=new Audio('assets/voices/'+voiceFiles[queue.shift()]);audio.onended=step;
 function fail(){if(token!==serial)return;s.text=true;s.exempt=true;notice='Audio is unavailable. Text mode is on. Listening is not scored.';save();render()}
 audio.onerror=fail;audio.play().catch(fail)}
 step()
}
const btn=(label,action,cl='',attr='')=>`<button class="${cl}" data-action="${action}" ${attr}>${label}</button>`;
const mainBtn=(label,act)=>btn(label+' <span class="arrow" aria-hidden="true">→</span>',act,'primary');
const sequence=()=>s.review||s.season[s.m], item=()=>sequence()[s.i];
function resetTask(){Object.assign(s,{miss:false,hints:0,basket:{},phase:0,done:false,options:null,played:false,transcript:false,exempt:s.text,draft:''});notice='';error=false;mark=null}
function home(){
 const started=s.started;
 return `<section class="hero"><div><div class="over">Cabin Crew Challenge</div><h1>SEAFOOD<br><em>ON BOARD</em></h1><p>Your first international flight is about to begin.<br>Complete four missions and demonstrate your seafood knowledge.</p>${mainBtn(started?(s.m===missions.length&&!s.review?'View assessment':'Resume training'):'Start training','start')}</div></section>
 <section class="route"><div class="route-head"><h2>Your flight plan</h2><small>4 missions &nbsp; / &nbsp; 10–15 min</small></div><ol>${missions.map((m,i)=>`<li class="${i<s.m?'complete':i===s.m?'current':''}"><i>${String(i+1).padStart(2,'0')}</i><strong>${m}</strong></li>`).join('')}</ol></section>`
}
function status(){
 const sizes=s.season.map(q=>q.length), total=sizes.reduce((a,b)=>a+b,0);
 const n=s.review?total:sizes.slice(0,s.m).reduce((a,b)=>a+b,0)+s.i+Number(s.done);
 return `<div class="panel-head"><b>${s.review?'Review flight':'Mission '+(s.m+1)+' / '+missions.length+' · '+missions[s.m]}</b><span>${s.correct} correct &nbsp; · &nbsp; ${s.score} pts &nbsp; · &nbsp; ${Math.round(100*n/total)}%</span></div><div class="progress"><i style="width:${100*n/total}%"></i></div>`;
}
function brief(){return status()+`<section class="brief" style="--scene:url(assets/images/${['galley','galley','cabin','cabin'][s.m]}.webp)"><div class="eyebrow">Mission 0${s.m+1} / 04</div><h1>${missions[s.m]}</h1><p>${briefs[s.m]}</p>${mainBtn('Begin mission','begin')}</section>`}
function type(){return s.review?'find':['find','order','serve','dialogue'][s.m]}

function opts(){if(!s.options){const t=type(),id=item();if(t==='find'||t==='listen')s.options=recognition(id);
 else if(t==='order')s.options=choices(id.map(p=>p[0]),ids,Math.min(8,id.length+3));
 else if(t==='serve'){const p=people[id];s.options=choices([...p.items,...(p.alt===undefined?[]:[p.alt])],plates,4)}
 else if(t==='dialogue')s.options=shuffle([0,1,2]);else s.options=[]}return s.options}
function soundInfo(){const t=type(),id=item();
 if(t==='order')return [orderLine(id),['order-'+allOrders.findIndex(o=>JSON.stringify(o)===JSON.stringify(id))]];
 if(t==='dialogue')return [dialogue[id].crew,['crew-'+id]];
 if(t==='serve'){const p=people[id];return s.phase?[p.again,['again-'+id]]:[p.line,['p-'+id]]}
 return [words[id].name,['word-'+id]]
}
function playback(label){const [line]=soundInfo();return `<div class="actions">${s.text?'':btn(s.played?'↻ Replay':label,'play')}${type()==='order'&&s.i<2&&s.played&&!s.text&&!s.transcript?btn('Show transcript','transcript'):''}</div>${s.text||s.transcript?`<p class="listen">${line}</p>`:''}`}
function card(id,i,action,caption='',dish=false,sold=false){
 const named=caption||'Option '+String.fromCharCode(65+i);
 return `<button class="card ${mark===id?(s.done?'good':'bad'):''} ${s.basket[id]?'selected':''}" data-action="${action}" data-id="${id}" aria-label="${named}" ${sold||s.done?'disabled':''}><img src="${dish?'assets/images/plate-'+id+'.webp':words[id].img}" alt=""><span>${named}${sold?' · SOLD OUT':''}</span></button>`
}
function vocab(){
 return `<h1>Find the ${words[item()].name}.</h1>${btn('▷ Listen','play')}<div class="cards">${opts().map((v,i)=>card(v,i,'choose')).join('')}</div>`
}
function inventory(dish,p){
 return `<div class="cards inventory">${opts().map((id,i)=>card(id,i,'add',words[id].name,dish,dish&&p.alt!==undefined&&p.items.includes(id))).join('')}</div>`
}
function tray(dish){return `<h3>${dish?'Passenger tray':'Delivery count'}</h3><div class="tray">${Object.entries(s.basket).map(([id,n])=>`<div>${dish?'<img src="assets/images/plate-'+id+'.webp" alt="">':''}${words[id].name} ${dish?'':'× '+n} ${btn('−','minus','','data-id="'+id+'" aria-label="Remove '+words[id].name+'"')}${dish?'':btn('+','add','','data-id="'+id+'" aria-label="Add '+words[id].name+'"')}</div>`).join('')||'<span class="muted">Select items above to add them here.</span>'}</div><div class="actions">${btn(dish?'Serve':'Check delivery','checkBasket','primary',s.done?'disabled':'')}${btn('Clear order','clear','',s.done?'disabled':'')}</div>`}
function service(){
 const p=people[item()],sold=p.alt!==undefined&&!s.phase;
 const out=words[p.items[0]].name,alt=words[p.alt]?.name;
 const replies=sold?'<div class="reply-list">'+[
  [`Certainly. Here is your ${out}.`,0],
  [`I’m sorry, we’ve run out of ${out}. We still have ${alt}.`,1],
  [`I’m sorry, we’ve run out of ${alt}.`,0]
 ].map(([line,value])=>btn(line,'reply','','data-id="'+value+'"')).join('')+'</div>':'';
 return `<div class="passenger"><img class="person" src="assets/images/seat-${item()%6}.webp" alt="Business class passenger"><div><div class="eyebrow">Business class · Seat ${p.seat}</div><h1>${sold?'Offer an alternative':'Prepare the passenger’s tray'}</h1></div></div>${playback('▷ Play request')}${inventory(true,p)}${sold?replies:tray(true)}`
}
function conversation(){
 const d=dialogue[item()];
 const previous=s.i>0?`<p class="prior"><b>You</b> ${dialogue[s.i-1].replies[0]}</p>`:'';
 return `<div class="conversation"><div class="seat-view"><span class="tag">Business class · Seat 2K</span></div><div class="exchange"><div class="eyebrow">Your role · Passenger</div><h1>Order a cold dish</h1>${previous}<div class="crew-line"><b>Cabin crew</b><p>“${d.crew}”</p>${btn('▷ Hear the crew','play')}</div><p class="prompt">${d.tip}</p>${s.done?`<p class="prior"><b>You</b> ${d.replies[0]}</p>`:('<div class="reply-list">'+opts().map((idx,i)=>btn('<small>'+String.fromCharCode(65+i)+'</small>'+d.replies[idx],'dialogue','', 'data-id="'+idx+'"')).join('')+'</div>')}</div></div>`;
}
function task(){
 const t=type();let content,success,label;
 if(t==='dialogue'){content=conversation();label='Exchange';success=s.i===dialogue.length-1?'Cabin crew · '+farewell:'Response confirmed.'}
 else if(t==='serve'){content=service();label='Passenger';success='“That’s exactly what I ordered. Thank you!”'}
 else if(t==='order'){content='<h1>Check the catering delivery</h1>'+playback('▷ Play order')+inventory(false)+tray(false);label='Delivery';success='Delivery confirmed.'}
 else{content=vocab();label='Item';success='Correct · '+words[item()].name}
 return status()+`<section class="task work"><div class="flight-strip"><span>${s.review?'Review':missions[s.m]}</span><b>${label} ${String(s.i+1).padStart(2,'0')} / ${sequence().length}</b></div>${content}<div class="feedback ${error?'error':''}" role="status">${s.done?success:notice}</div>${s.done&&t==='dialogue'&&s.i===3&&!s.text?btn('▷ Replay conversation','replayDialogue'):''} ${s.done?mainBtn(t==='dialogue'&&s.i===3?'Flight debrief':'Continue','next'):''}</section>`
}
function results(){
 const accuracy=Math.round(100*Object.values(s.first).filter(Boolean).length/dialogue.length),pass=accuracy>=80;
 const stats=[['Total score',s.score],['Dialogue accuracy',accuracy+'%'],['Listening accuracy',s.listened?Math.round(s.heardRight*100/s.listened)+'%':'Unassessed'],['Orders completed',s.orders+' / 15'],['Words to review',s.mistakes.length],['Training time',Math.floor(s.elapsed/60000)+'m '+Math.floor(s.elapsed/1000)%60+'s']];
 return `<section class="results"><div class="results-banner" style="--scene:url(assets/images/horizon.webp)"><div class="eyebrow">Flight debrief</div><h1>${pass?'CABIN CREW ASSESSMENT — PASSED':'ADDITIONAL TRAINING REQUIRED'}</h1><p>${pass?'Congratulations! You have successfully completed your seafood training.':'You’re getting closer. Review the words and try again.'}</p></div><div class="stats">${stats.map(([k,v])=>'<div class="stat"><small>'+k+'</small><b>'+v+'</b></div>').join('')}</div>${s.mistakes.length?'<h2>Words to review</h2><div class="review">'+s.mistakes.map(id=>`<article><img src="${words[id].img}" alt=""><b>${words[id].name}</b><p lang="ru">${words[id].ru}</p>${btn('▷ Listen','word','','data-id="'+id+'"')}</article>`).join('')+'</div>':''}<div class="actions">${s.mistakes.length?mainBtn('Practise my mistakes','review'):''}${btn('Restart training','restart')}</div></section>`
}
function render(){menu.hidden=s.screen==='home';sound.textContent=s.text?'Sound off':'Sound on';sound.setAttribute('aria-pressed',String(!s.text));app.className=s.screen==='home'?'':'stage';app.innerHTML=s.screen==='home'?home():s.screen==='brief'?brief():s.screen==='result'?results():task();
 if(s.text&&s.screen==='task')app.insertAdjacentHTML('afterbegin','<p class="notice">Text mode · Listening is not assessed.</p>');

 save()
}
function fail(ids,msg='Try again. Check your selection.'){
 s.miss=true;if(!s.review)ids.forEach(id=>{if(!s.mistakes.includes(id))s.mistakes.push(id)});
 notice=msg;error=true;render()
}
function win(){
 if(s.done)return;
 const t=type();s.done=true;error=false;
 if(!s.review){s.score+=Math.max(2,10-(s.miss?4:0)-2*s.hints);if(!s.miss)s.correct++;
 if(t==='dialogue')s.first[item()]=!s.miss;
 if(['serve','order','listen'].includes(t)&&!s.exempt&&!s.text&&!s.transcript&&s.played){s.listened++;if(!s.miss)s.heardRight++}
 if(t==='order'||t==='serve')s.orders++}
 if(t==='dialogue')play(['guest-'+item(),...(s.i===dialogue.length-1?['farewell']:[])]);
 if(t==='find')play(['word-'+item()]);render();
 if(t==='find')auto=setTimeout(()=>{if(s.done&&s.screen==='task')next()},1700)
}
function next(){
 quiet();s.i++;if(s.i>=sequence().length){if(s.review){s.review=null;s.screen='result';s.i=0}
 else{s.m++;s.i=0;s.screen=s.m===missions.length?'result':'brief'}}
 resetTask();render();window.scrollTo(0,0);if(s.screen==='task'&&type()==='dialogue')play(soundInfo()[1])
}
function alternative(ok){
 const p=people[item()];if(!ok){fail(p.items,'Check which dish is sold out.');return}
 s.phase=1;s.draft='';s.played=true;error=false;notice='Alternative accepted. Listen to the new order.';s.basket={};render();play(soundInfo()[1])
}
function act(a,id){
 if(a==='start'){s.screen=s.m===missions.length&&!s.review?'result':s.started?(s.resume||'brief'):'brief';s.started=true}
 else if(a==='begin'){s.screen='task';resetTask();if(type()==='dialogue')play(soundInfo()[1])}
 else if(a==='restart'){quiet();s=fresh()}
 else if(a==='review'){s.review=shuffle(s.mistakes);s.screen='task';s.i=0;resetTask()}
 else if(a==='next'){if(s.done)next();return}
 else if(a==='replayDialogue'){play([...dialogue.flatMap((_,i)=>['crew-'+i,'guest-'+i]),'farewell']);return}
 else if(a==='word'){play(['word-'+id]);return}
 else if(a==='play'){s.played=true;play(soundInfo()[1])}
 else if(s.done)return;
 else if(a==='dialogue'){const d=dialogue[item()];if(id===0)win();else fail([d.word],d.tip+' Choose another reply.');return}
 else if(a==='transcript'){s.transcript=true;s.exempt=true}
 else if(a==='choose'){mark=id;if(id===item())win();else fail([item()],type()==='find'?fieldNotes[item()]+' Try again.':'Listen again and choose another item.');return}
 else if(a==='reply'){alternative(id===1);return}
 else if(a==='clear')s.basket={};
 else if(a==='add'||a==='minus'){
 if(type()==='serve'&&people[item()].alt!==undefined&&!s.phase){notice='Respond to the sold-out request first.'}
 else{const n=a==='minus'?(s.basket[id]||0)-1:type()==='serve'?1:Math.min(99,(s.basket[id]||0)+1);if(n>0)s.basket[id]=n;else delete s.basket[id]}}
 else if(a==='checkBasket'){
 const p=type()==='serve'?people[item()]:null;
 const expected=Object.fromEntries(p?(s.phase?[p.alt]:p.items).map(x=>[x,1]):item());
 const diff=[...new Set([...Object.keys(expected),...Object.keys(s.basket)])].filter(k=>expected[k]!==s.basket[k]).map(Number);
 if(diff.length)fail(diff,p?'“Could you check my order again, please?”':'Check the items and the number of portions.');else win();return
 }
 render();if(['start','begin','restart','review'].includes(a))window.scrollTo(0,0)
}
app.addEventListener('click',e=>{const b=e.target.closest('[data-action]');if(b&&!b.disabled)act(b.dataset.action,Number(b.dataset.id))});

menu.onclick=()=>{save();quiet();s.resume=s.screen;s.screen='home';render();window.scrollTo(0,0)};
sound.onclick=()=>{quiet();s.text=!s.text;if(s.text&&s.screen==='task')s.exempt=true;render()};
render();
