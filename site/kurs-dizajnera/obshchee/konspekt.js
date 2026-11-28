/* Конспект: сохранить кусок курса в личный конспект (хранится в этом браузере). */
(function(){
const KEY='kurs-konspekt-v1';
const load=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'[]')}catch(e){return []}};
const store=a=>{try{localStorage.setItem(KEY,JSON.stringify(a));return true}catch(e){alertBox('Не сохранилось: в браузере закончилось место.');return false}};
window.KONSPEKT={KEY,load,store};
const mod=document.body.dataset.mod;
const inMod=!!mod;
const root=inMod?'../':'';

/* ссылка «Конспект» в верхнем меню на всех страницах курса */
const nav=document.querySelector('.top nav nav')||document.querySelector('.top nav');
if(nav&&!nav.querySelector('.kn-nav')){const a=document.createElement('a');a.className='kn-nav';a.href=root+'konspekt/';a.innerHTML='★ Конспект';if(mod==='konspekt')a.classList.add('on');nav.appendChild(a);}
if(!inMod||mod==='konspekt') return;

const modName=((document.querySelector('.side .mod')||{}).textContent||document.title.split('·')[0]).trim();
const main=document.querySelector('main');
const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
let toastT;
function alertBox(t){let b=document.querySelector('.kn-toast');if(!b){b=document.createElement('div');b.className='kn-toast';document.body.appendChild(b);}
  b.innerHTML=t;b.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>b.classList.remove('show'),3200);}

function clean(node){
  node.querySelectorAll('.kn-btn,.donebtn,.num,.kn-sel,script,.plan,.ref-fab').forEach(x=>x.remove());
  node.querySelectorAll('[id]').forEach(x=>x.removeAttribute('id'));
  node.querySelectorAll('.on').forEach(x=>x.classList.remove('on'));
  return node;
}
function htmlOf(nodes){const d=document.createElement('div');nodes.forEach(n=>d.appendChild(clean(n.cloneNode(true))));return d.innerHTML;}
function save(entry,btn){
  const a=load();
  if(entry.key&&a.some(x=>x.key===entry.key)){alertBox('Это уже есть в конспекте. <a href="'+root+'konspekt/">Открыть конспект</a>');return;}
  a.push(Object.assign({id:newId(),mod,modName,createdAt:Date.now(),note:''},entry));
  if(store(a)){if(btn){btn.classList.add('done');btn.textContent='★ В конспекте';}
    alertBox('Сохранено в конспект. <a href="'+root+'konspekt/">Открыть конспект</a>');}
}
const has=k=>load().some(x=>x.key===k);
function mkBtn(label,key,onClick){const b=document.createElement('button');b.type='button';b.className='kn-btn';
  b.textContent=has(key)?'★ В конспекте':'☆ '+label;if(has(key))b.classList.add('done');
  b.title='Сохранить этот кусок в «Конспект»';b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();onClick(b);});return b;}

document.querySelectorAll('section.ch').forEach(ch=>{
  const chT=(ch.dataset.t||(ch.querySelector('h2')||{}).textContent||'').trim();
  const h2=ch.querySelector('h2');
  /* вся глава */
  if(h2){const k=mod+'/'+ch.id;const b=mkBtn('Вся глава в конспект',k,btn=>{
      const nodes=[...ch.children].filter(n=>!n.matches('.num,.donebtn,.plan,.kn-btn'));
      save({key:k,chId:ch.id,chTitle:chT,title:chT,kind:'Глава',html:htmlOf(nodes)},btn);});
    b.classList.add('kn-ch');h2.after(b);}
  /* подразделы: от h3 до следующего h3 (прямые дети главы) */
  [...ch.children].filter(n=>n.tagName==='H3').forEach((h3,i)=>{
    const k=mod+'/'+ch.id+'/h3-'+i;const t=h3.textContent.trim();
    const b=mkBtn('В конспект',k,btn=>{const nodes=[h3];let n=h3.nextElementSibling;
      while(n&&!/^H[23]$/.test(n.tagName)&&!n.matches('.donebtn')){if(!n.matches('.kn-btn'))nodes.push(n);n=n.nextElementSibling;}
      save({key:k,chId:ch.id,chTitle:chT,title:t,kind:'Раздел',html:htmlOf(nodes)},btn);});
    b.classList.add('kn-h3');h3.appendChild(b);});
  /* блоки шаблона: теория, практика, слова… */
  ch.querySelectorAll('.blk').forEach((blk,i)=>{const bh=blk.querySelector('.bh');if(!bh)return;
    const k=mod+'/'+ch.id+'/blk-'+i;const t=((bh.querySelector('span')||{}).textContent||'Блок').trim();
    const b=mkBtn('В конспект',k,btn=>save({key:k,chId:ch.id,chTitle:chT,title:t.charAt(0)+t.slice(1).toLowerCase()+' · '+chT,kind:'Блок',html:htmlOf([blk])},btn));
    b.classList.add('kn-blk');bh.appendChild(b);});
});

/* выделенный мышкой текст */
const sel=document.createElement('button');sel.type='button';sel.className='kn-sel';sel.textContent='☆ Выделенное в конспект';sel.hidden=true;document.body.appendChild(sel);
const BLK='p,li,tr,table,figure,h3,h4,dl,pre,blockquote,.blk,.tb,.ex,.why-box,.task,.card,.rc,.scr,div.keys';
function blockOf(n){const e=n.nodeType===1?n:n.parentElement;return e&&e.closest(BLK);}
function grab(){
  const s=getSelection();if(!s.rangeCount||s.isCollapsed)return null;const r=s.getRangeAt(0);
  if(!main.contains(r.commonAncestorContainer))return null;
  if(s.toString().trim().length<3)return null;
  const R=r.cloneRange();const a=blockOf(r.startContainer),b=blockOf(r.endContainer);
  if(a&&main.contains(a))R.setStartBefore(a.tagName==='TR'?a:a);
  if(b&&main.contains(b))R.setEndAfter(b);
  const frag=R.cloneContents();let wrap=document.createElement('div');wrap.appendChild(frag);
  /* если вырезали строки таблицы или пункты списка, вернуть им «родителя» */
  let anc=R.commonAncestorContainer.nodeType===1?R.commonAncestorContainer:R.commonAncestorContainer.parentElement;
  while(anc&&anc!==main&&/^(TBODY|THEAD|TR|TABLE|UL|OL|DL)$/.test(anc.tagName)){const c=anc.cloneNode(false);c.removeAttribute('id');while(wrap.firstChild)c.appendChild(wrap.firstChild);wrap=document.createElement('div');wrap.appendChild(c);anc=anc.parentElement;}
  const ch=r.startContainer.parentElement&&r.startContainer.parentElement.closest('section.ch');
  clean(wrap);
  return {html:wrap.innerHTML,ch,text:s.toString().trim()};
}
document.addEventListener('mouseup',e=>{if(e.target===sel)return;setTimeout(()=>{const s=getSelection();
  if(!s.rangeCount||s.isCollapsed||s.toString().trim().length<3||!main.contains(s.getRangeAt(0).commonAncestorContainer)){sel.hidden=true;return;}
  const rc=s.getRangeAt(0).getBoundingClientRect();sel.hidden=false;
  sel.style.top=(window.scrollY+rc.top-46)+'px';sel.style.left=Math.max(10,Math.min(window.scrollX+rc.left+rc.width/2-110,document.documentElement.clientWidth-240))+'px';},10);});
sel.addEventListener('mousedown',e=>e.preventDefault());
sel.addEventListener('click',()=>{const g=grab();sel.hidden=true;if(!g){alertBox('Сначала выдели кусок текста мышкой.');return;}
  const chT=g.ch?(g.ch.dataset.t||g.ch.querySelector('h2').textContent).trim():'';
  const t=g.text.replace(/\s+/g,' ');
  save({key:null,chId:g.ch?g.ch.id:'',chTitle:chT,title:t.length>70?t.slice(0,68)+'…':t,kind:'Выделенное',html:g.html});getSelection().removeAllRanges();});
})();
