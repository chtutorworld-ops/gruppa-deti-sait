/* Тренажёр терминов: 4 уровня от простого к сложному.
   TRENER(el,{id,pics:[{src,w,h,pts:[[термин,x,y],…]}],terms:{термин:{en,syn:[…],d}},n})
   1 Узнай: точка на экране + 4 варианта. 2 Найди: нажми на экране, где термин.
   3 Назови сам: точка + ввод по памяти. 4 Без картинки: описание → термин. */
(function(){
const LS='kurs-trener';
const load=()=>{try{return JSON.parse(localStorage.getItem(LS)||'{}')}catch(e){return {}}};
const keep=o=>{try{localStorage.setItem(LS,JSON.stringify(o))}catch(e){}};
const norm=s=>String(s||'').toLowerCase().replace(/ё/g,'е').replace(/[«»"'.,!?()\-–—]/g,' ').replace(/\s+/g,' ').trim();
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]];}return a;};
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const LV=[
 ['Узнай','Выбери название из четырёх','Точка на экране, четыре варианта ответа.'],
 ['Найди','Нажми на экране','Название дано, найди эту деталь на картинке.'],
 ['Назови сам','Напиши по памяти','Точка на экране, название пишешь сама.'],
 ['Без картинки','Напиши по описанию','Только описание, без экрана. Самый трудный.']];
window.TRENER=function(el,D){
  const N=D.n||8;const T=D.terms;const names=Object.keys(T);
  const all=[];D.pics.forEach((p,pi)=>p.pts.forEach(([t,x,y])=>{if(T[t])all.push({t,x:x/p.w*100,y:y/p.h*100,pi});}));
  let lv=0,qs=[],k=0,score=0,locked=false;
  const ok=(ans,t)=>{const a=norm(ans);if(!a)return false;const syn=[t,T[t].en,...(T[t].syn||[])].map(norm);
    return syn.some(s=>s&&(a===s||a.includes(s)||(s.length>=5&&a.includes(s.slice(0,Math.max(5,s.length-2))))));};
  function head(){const best=load()[D.id]||{};
    return `<div class="tr-lv">${LV.map((l,i)=>`<button type="button" data-lv="${i}" class="${i===lv?'on':''}"><b>${i+1}. ${l[0]}</b><small>${l[1]}</small>${best[i]!=null?`<i>лучший: ${best[i]} из ${N}</i>`:''}</button>`).join('')}</div>`;}
  function start(l){lv=l;k=0;score=0;
    if(lv===3){qs=shuf(names.filter(n=>T[n].d)).slice(0,N).map(t=>({t}));}
    else if(lv===1){const seen=new Set();qs=shuf(all).filter(q=>{const key=q.pi+'|'+q.t;if(seen.has(key))return false;seen.add(key);return true;}).slice(0,N);}
    else{qs=shuf(all).slice(0,N);}
    draw();}
  function pic(q,mark){const p=D.pics[q.pi];
    return `<div class="tr-pic ${p.w>p.h?'wide':''}" data-pi="${q.pi}"><img src="${p.src}" alt="">${mark?`<i class="tr-dot" style="left:${q.x}%;top:${q.y}%"></i>`:''}</div>`;}
  function draw(){
    if(k>=qs.length)return fin();
    const q=qs[k];locked=false;let body='';
    if(lv===0){const opts=shuf([q.t,...shuf(names.filter(n=>n!==q.t)).slice(0,3)]);
      body=`<p class="tr-q">Как называется деталь, на которую показывает точка?</p><div class="tr-opts">${opts.map(o=>`<button type="button" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div>`;}
    if(lv===1) body=`<p class="tr-q">Нажми на картинке, где <b>«${esc(q.t)}»</b>.</p><p class="tr-hint">${esc(T[q.t].d||'')}</p>`;
    if(lv===2) body=`<p class="tr-q">Как называется деталь, на которую показывает точка? Напиши сама, по-русски или по-английски.</p><form class="tr-in"><input autocomplete="off" placeholder="Например: карточка"><button>Проверить</button></form>`;
    if(lv===3) body=`<p class="tr-q">Что это за деталь?</p><p class="tr-desc">${esc(T[q.t].d)}</p><form class="tr-in"><input autocomplete="off" placeholder="Название"><button>Проверить</button></form>`;
    el.innerHTML=head()+`<div class="tr-box ${lv===3?'nopic':''}">${lv===3?'':pic(q,lv!==1)}<div class="tr-side"><div class="tr-prog"><span>Вопрос ${k+1} из ${qs.length}</span><span>Верно: ${score}</span><div class="tr-bar"><i style="width:${k/qs.length*100}%"></i></div></div>${body}<button type="button" class="tr-idk">Не знаю</button><div class="tr-res" hidden></div></div></div>`;
    const inp=el.querySelector('.tr-in input');if(inp)inp.focus({preventScroll:true});
  }
  function result(good,given){if(locked)return;locked=true;const q=qs[k];if(good)score++;
    const r=el.querySelector('.tr-res');r.hidden=false;r.className='tr-res '+(good?'good':'bad');
    r.innerHTML=(good?'<b>Верно!</b> ':'<b>'+(given===null?'Ответ:':'Не совсем.')+'</b> ')+`Это <b>${esc(q.t)}</b> <span class="en">(${esc(T[q.t].en)})</span>. ${esc(T[q.t].d||'')}<button type="button" class="tr-next">${k+1<qs.length?'Дальше →':'Итог'}</button>`;
    el.querySelectorAll('.tr-opts button').forEach(b=>{b.disabled=true;if(b.dataset.o===q.t)b.classList.add('right');else if(b.dataset.o===given)b.classList.add('wrong');});
    const pc=el.querySelector('.tr-pic');if(pc&&lv===1&&!good)pc.insertAdjacentHTML('beforeend',`<i class="tr-dot ok" style="left:${q.x}%;top:${q.y}%"></i>`);
    const idk=el.querySelector('.tr-idk');if(idk)idk.hidden=true;
    el.querySelectorAll('.tr-in input,.tr-in button').forEach(x=>x.disabled=true);
    el.querySelector('.tr-next').focus({preventScroll:true});}
  function fin(){const b=load();b[D.id]=b[D.id]||{};if(b[D.id][lv]==null||score>b[D.id][lv])b[D.id][lv]=score;keep(b);
    const pct=score/qs.length;const msg=pct>=.85?(lv<3?'Отлично! Можно переходить на следующий уровень.':'Отлично! Термины ты знаешь по-настоящему.'):pct>=.6?'Хорошо. Пройди этот уровень ещё раз, вопросы будут другие.':'Пока трудно, это нормально. Посмотри ещё раз картинки со стрелками выше и попробуй снова.';
    el.innerHTML=head()+`<div class="tr-fin"><p class="tr-score">${score} из ${qs.length}</p><p>${msg}</p><div class="tr-fb"><button type="button" class="tr-again">Ещё раз этот уровень</button>${lv<3?`<button type="button" class="tr-up">Уровень ${lv+2}: ${LV[lv+1][0]} →</button>`:''}</div></div>`;}
  el.addEventListener('click',e=>{
    const L=e.target.closest('[data-lv]');if(L)return start(+L.dataset.lv);
    if(e.target.closest('.tr-again'))return start(lv);
    if(e.target.closest('.tr-up'))return start(lv+1);
    if(e.target.closest('.tr-next')){k++;return draw();}
    if(e.target.closest('.tr-idk'))return result(false,null);
    const o=e.target.closest('.tr-opts button');if(o&&!locked)return result(o.dataset.o===qs[k].t,o.dataset.o);
    const pc=e.target.closest('.tr-pic');if(pc&&lv===1&&!locked){const r=pc.getBoundingClientRect();const x=(e.clientX-r.left)/r.width*100,y=(e.clientY-r.top)/r.height*100;
      const p=D.pics[qs[k].pi];const ar=p.w/p.h;const tol=ar>1?7:13;
      const hit=all.some(a=>a.pi===qs[k].pi&&a.t===qs[k].t&&Math.hypot((a.x-x),(a.y-y)/ar)<tol);
      pc.insertAdjacentHTML('beforeend',`<i class="tr-dot ${hit?'ok':'no'}" style="left:${x}%;top:${y}%"></i>`);
      if(hit){qs[k].x=x;qs[k].y=y;}result(hit,'');}
  });
  el.addEventListener('submit',e=>{e.preventDefault();const v=el.querySelector('.tr-in input').value;if(!v.trim())return;result(ok(v,qs[k].t),v);});
  el.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.closest('.tr-next')){e.preventDefault();k++;draw();}});
  el.innerHTML=head()+`<div class="tr-intro"><p>Четыре уровня, от простого к сложному. В каждом ${N} вопросов, каждый раз новые. Начни с первого. Если набрала 7–8 из ${N}, переходи на следующий.</p><button type="button" class="tr-up0" data-lv="0">Начать с уровня 1 →</button></div>`;
};
})();
