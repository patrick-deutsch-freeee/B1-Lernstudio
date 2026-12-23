const $=id=>document.getElementById(id);
const sections=[
 ['lesen','Lesen','▤'],['hoeren','Hören','♫'],['schreiben','Schreiben','✎'],['sprechen','Sprechen','◌'],
 ['wortschatz','Wortschatz','W'],['pruefung','Probeprüfung','✓']
];
const labels={text:'Text',questions:'Fragen',q:'Frage',correct:'Lösung',explanation:'Erklärung',ads:'Anzeigen',intro:'Einleitung',points:'Aufgaben',opinion:'Meinung',de:'Deutsch',ar:'Arabisch',qa:'Übersetzung',items:'Aufgaben',sum:'Zusammenfassung',title:'Titel',type:'Aufgabentyp',goals:'Lernziele',review:'Wiederholung',grammar:'Grammatik',reading:'Lesen',writing:'Schreiben',speaking:'Sprechen',listening:'Hören',answerKey:'Lösungen',instructions:'Anweisungen',rule:'Regel',task:'Aufgabe',lines:'Beispiele',front:'Frage',back:'Antwort',sections:'Teile',body:'Text',sit:'Situation',topic:'Thema',cards:'Karten',ex:'Beispiel'};
const el=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt!=null)n.textContent=txt;if(cls)n.className=cls;return n};
const label=k=>labels[k]||k.replaceAll('_',' ').replace(/^./,c=>c.toUpperCase());
let data,section='lesen',groups=[],active=null;
const valid=v=>sections.some(([k])=>k===v);
function titleOf(x,fallback){return Array.isArray(x)?String(x[0]||fallback):typeof x==='object'&&x?x.title||x.topic||x.sit||x.q||x.front||fallback:typeof x==='string'?x:fallback}
function makeGroups(key){
 if(key==='lesen')return Object.entries(data.reading.parts).map(([p,a])=>[p.replace('teil','Teil '),a]);
 if(key==='hoeren')return Object.entries(data.listening.parts).filter(([k,v])=>!k.startsWith('__')&&Array.isArray(v)).map(([p,a])=>[p.replace(/^t/,'Teil '),a]);
 if(key==='schreiben')return [...Object.entries(data.writing.parts).map(([p,a])=>['Teil '+p,a]),['Redemittel',data.writing.referencePatterns]];
 if(key==='sprechen')return [['Situationen',data.speaking.topics.t1],['Themen',data.speaking.topics.cat2.flatMap(c=>c.topics.map(t=>({title:t,category:c.cat,model:data.speaking.presentations[t]})))],['Gesprächsleitfäden',[...data.speaking.topics.guide1,...data.speaking.topics.guide2,...data.speaking.topics.guide3]],['Musterlösungen',Object.entries(data.speaking_answers.dialogs).map(([k,v])=>({title:v.title||k,...v}))]];
 if(key==='wortschatz')return [['Themen',data.flashcards.topics],['Lesen',data.flashcards.readingReferenceVocabulary]];
 if(key==='pruefung')return [['Lesen',data.readingMockExams.exams.map(x=>({title:'Leseprüfung '+x.number,...x}))]];
 return [];
}
function renderValue(value,parent,depth=0){
 if(value==null||value===''||depth>12)return;
 if(Array.isArray(value)){
  const list=el('ul');parent.append(list);
  for(const x of value){const li=el('li');list.append(li);if(typeof x==='object'&&x!==null)renderValue(x,li,depth+1);else li.textContent=String(x)}
 }else if(typeof value==='object'){
  for(const [k,v] of Object.entries(value)){
   if(['id','source','icon'].includes(k)||v==null||v==='')continue;
   if(['correct','explanation','answerKey','model'].includes(k)){
    const d=el('details');d.append(el('summary',label(k)));renderValue(v,d,depth+1);parent.append(d);continue;
   }
   const block=el('div',null,'block');block.append(el(depth<2?'h3':'strong',label(k)));renderValue(v,block,depth+1);parent.append(block);
  }
 }else parent.append(el('p',String(value),'prose'));
}
function showLesson(item,name){
 active=item;$('main').replaceChildren();
 const back=el('button','← Zur Übersicht','back');back.onclick=()=>{showList();window.scrollTo(0,0)};
 const lessons=groups.flatMap(([,items])=>Array.isArray(items)?items.map((v,i)=>[v,titleOf(v,'Aufgabe '+(i+1))]):[]);
 const index=lessons.findIndex(([v])=>v===item);
 function lessonNav(){
  const bar=el('nav',null,'lesson-navigation');bar.setAttribute('aria-label','Themen wechseln');
  const prev=el('button','← Vorherige','secondary'),next=el('button','Nächste →','primary');
  prev.disabled=index<=0;next.disabled=index<0||index>=lessons.length-1;
  prev.onclick=()=>{if(index>0)showLesson(...lessons[index-1])};
  next.onclick=()=>{if(index>=0&&index<lessons.length-1)showLesson(...lessons[index+1])};
  bar.append(prev,el('span',(index+1)+' / '+lessons.length,'lesson-position'),next);return bar;
 }
 $('main').append(back,el('h1',name),el('p',sections.find(x=>x[0]===section)[1],'sub'),lessonNav());
 const p=el('section',null,'panel');
 if(!window.renderExercise(section,item,p))renderValue(item,p);
 $('main').append(p,lessonNav());window.scrollTo(0,0);history.replaceState(null,'','#'+section);
}
function showList(query=''){
 active=null;groups=makeGroups(section);$('main').replaceChildren();
 const title=sections.find(x=>x[0]===section)[1];$('main').append(el('h1',title),el('p','Wähle ein Thema zum Lesen und Üben.','sub'));
 const panel=el('section',null,'panel'),search=el('input',null,'search');search.type='search';search.placeholder='Thema suchen';search.setAttribute('aria-label','Thema suchen');search.value=query;
 const result=el('div');panel.append(search,result);$('main').append(panel);
 function update(){
  result.replaceChildren();let count=0;
  for(const [group,items] of groups){
   if(!Array.isArray(items))continue;
   const matches=items.map((v,i)=>[v,titleOf(v,'Aufgabe '+(i+1))]).filter(([,t])=>String(t).toLowerCase().includes(search.value.toLowerCase()));
   if(!matches.length)continue;
   const d=el('details',null,'group');d.open=true;d.append(el('summary',group+' · '+matches.length));const list=el('div',null,'entries');
   matches.forEach(([item,t])=>{count++;const b=el('button',null,'entry');b.append(el('span',t),el('span','›'));b.onclick=()=>showLesson(item,t);list.append(b)});d.append(list);result.append(d);
  }
  if(!count)result.append(el('p','Keine Treffer.','empty'));
 }
 search.oninput=update;update();
}
function navigate(key){section=valid(key)?key:'lesen';history.replaceState(null,'','#'+section);
 for(const b of document.querySelectorAll('nav button')){if(b.dataset.key===section)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')}
 showList();window.scrollTo(0,0);
}
for(const [i,[key,name,icon]] of sections.entries()){
 const b=el('button');b.dataset.key=key;b.append(el('span',icon,'symbol'),el('span',name));b.onclick=()=>navigate(key);$(i<4?'nav':'extra').append(b);
}
$('theme').onclick=()=>{document.documentElement.classList.toggle('dark');try{localStorage.setItem('theme',document.documentElement.classList.contains('dark')?'dark':'light')}catch{}};
try{if(localStorage.getItem('theme')==='dark')document.documentElement.classList.add('dark')}catch{}
window.addEventListener('hashchange',()=>{if(data)navigate(location.hash.slice(1))});
fetch('data.json').then(r=>{if(!r.ok)throw Error();return r.json()}).then(d=>{data=d;navigate(location.hash.slice(1))}).catch(()=>{$('main').replaceChildren(el('p','Die Lerninhalte konnten nicht geladen werden. Bitte lade die Seite neu.'))});
