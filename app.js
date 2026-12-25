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
 if(key==='hoeren')return Object.entries(data.listening.parts).filter(([k,v])=>!k.startsWith('__')&&Array.isArray(v)).map(([p,a])=>[p==='t1s'?'Teil 1 · Zusatz':p.replace(/^t/,'Teil '),a]);
 if(key==='schreiben')return [...Object.entries(data.writing.parts).map(([p,a])=>['Teil '+p,a]),['Redemittel',data.writing.referencePatterns]];
 if(key==='sprechen')return [['Situationen',data.speaking.topics.t1],['Themen',data.speaking.topics.cat2.flatMap(c=>c.topics.map(t=>({title:t,category:c.cat,model:data.speaking.presentations[t]})))],['Gesprächsleitfäden',[...data.speaking.topics.guide1,...data.speaking.topics.guide2,...data.speaking.topics.guide3]],['Musterlösungen',Object.entries(data.speaking_answers.dialogs).map(([k,v])=>({title:v.title||k,...v}))]];
 if(key==='wortschatz')return [['Themen',data.flashcards.topics],['Lesen',data.flashcards.readingReferenceVocabulary]];
 if(key==='pruefung')return [['Leseprüfungen',data.readingMockExams.exams.map(x=>({title:'Leseprüfung '+x.number,...x}))]];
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
function route(key,part=null,lesson=null){
 const path=[key];if(part!==null)path.push('teil-'+(part+1));if(lesson!==null)path.push('aufgabe-'+(lesson+1));
 return '#'+path.join('/');
}
function go(key,part=null,lesson=null){
 const hash=route(key,part,lesson);
 if(location.hash!==hash)history.pushState(null,'',hash);
 renderRoute();window.scrollTo(0,0);
}
function partSwitch(part){
 const bar=el('nav',null,'part-switch');bar.setAttribute('aria-label','Teile');
 groups.forEach(([name],i)=>{
  const b=el('button',name,'secondary');if(i===part)b.setAttribute('aria-current','page');
  b.onclick=()=>go(section,i);bar.append(b);
 });return bar;
}
function showLesson(part,index){
 const [group,items]=groups[part],item=items[index],name=titleOf(item,'Aufgabe '+(index+1));
 $('main').replaceChildren();
 const back=el('button','← Zurück zu '+group,'back');back.onclick=()=>go(section,part);
 function lessonNav(){
  const bar=el('nav',null,'lesson-navigation');bar.setAttribute('aria-label','Themen wechseln');
  const prev=el('button','← Vorherige','secondary'),next=el('button','Nächste →','primary');
  prev.disabled=index===0;next.disabled=index===items.length-1;
  prev.onclick=()=>go(section,part,index-1);next.onclick=()=>go(section,part,index+1);
  bar.append(prev,el('span',(index+1)+' / '+items.length,'lesson-position'),next);return bar;
 }
 $('main').append(back,el('p',sections.find(x=>x[0]===section)[1]+' · '+group,'sub'),el('h1',name));
 if(section!=='pruefung')$('main').append(partSwitch(part));
 $('main').append(lessonNav());
 const p=el('section',null,'panel');
 if(section==='pruefung')window.renderReadingExam(item,p,data.readingMockExams);
 else if(!window.renderExercise(section,item,p))renderValue(item,p);
 $('main').append(p,lessonNav());
}
function showParts(){
 if(section==='pruefung'){showList(0);return}
 $('main').replaceChildren(el('h1',sections.find(x=>x[0]===section)[1]),el('p','Wähle einen Teil.','sub'));
 const grid=el('div',null,'part-grid');
 groups.forEach(([name,items],i)=>{
  if(!Array.isArray(items))return;
  const b=el('button',null,'part-card');
  b.append(el('span',name,'part-title'),el('span',items.length+' Themen','part-count'),el('span','Öffnen →','part-open'));
  b.onclick=()=>go(section,i);grid.append(b);
 });$('main').append(grid);
}
function showList(part){
 const [group,items]=groups[part];
 const back=el('button','← Alle Teile','back');back.onclick=()=>go(section);
 if(section==='pruefung')$('main').replaceChildren(el('h1',group),el('p',items.length+' Prüfungen · Lesen','sub'));
 else $('main').replaceChildren(back,el('p',sections.find(x=>x[0]===section)[1],'sub'),el('h1',group),partSwitch(part));
 const panel=el('section',null,'panel'),search=el('input',null,'search');search.type='search';search.placeholder='Thema suchen';search.setAttribute('aria-label','Thema suchen');
 const result=el('div',null,'lesson-grid'),tools=el('div',null,'list-tools');
 let revealAll=false;
 const reveal=el('button','Alle Antworten anzeigen','secondary');
 if(['lesen','hoeren','pruefung'].includes(section)){
  reveal.onclick=()=>{revealAll=!revealAll;reveal.textContent=revealAll?'Antworten ausblenden':'Alle Antworten anzeigen';update()};tools.append(reveal);
 }
 tools.append(search);panel.append(tools,result);$('main').append(panel);
 function update(){
  result.replaceChildren();let count=0;
  items.forEach((item,i)=>{
   const title=titleOf(item,'Aufgabe '+(i+1));if(!String(title).toLowerCase().includes(search.value.toLowerCase()))return;
   count++;const card=el('article',null,'lesson-tile'),b=el('button',null,'lesson-card');b.append(el('span',title),el('span','›','lesson-arrow'));
   b.onclick=()=>go(section,part,i);card.append(b);
   if(['lesen','hoeren','pruefung'].includes(section)){
    const answers=window.exerciseAnswers(section,item);
    if(answers.length){
     const details=el('details',null,'answer-list');details.append(el('summary','Antworten'));
     const list=el('ol');answers.forEach(a=>{const li=el('li');li.append(el('span',a.question||''),el('strong',a.answer??'Keine eindeutige Lösung'));list.append(li)});
     details.append(list);details.open=revealAll;card.append(details);
    }
   }
   result.append(card);
  });if(!count)result.append(el('p','Keine Treffer.','empty'));
 }
 search.oninput=update;update();
}
function renderRoute(){
 if(!data)return;
 const [key,p,l]=location.hash.slice(1).split('/');
 section=valid(key)?key:'lesen';groups=makeGroups(section);
 for(const b of document.querySelectorAll('#nav button,#extra button')){
  if(b.dataset.key===section)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
 }
 const part=/^teil-\d+$/.test(p||'')?Number(p.slice(5))-1:-1;
 const lesson=/^aufgabe-\d+$/.test(l||'')?Number(l.slice(8))-1:-1;
 if(part>=0&&Array.isArray(groups[part]?.[1])){
  if(lesson>=0&&lesson<groups[part][1].length)showLesson(part,lesson);else showList(part);
 }else showParts();
}
function navigate(key){go(key)}
for(const [i,[key,name,icon]] of sections.entries()){
 const b=el('button');b.dataset.key=key;b.append(el('span',icon,'symbol'),el('span',name));b.onclick=()=>navigate(key);$(i<4?'nav':'extra').append(b);
}
$('theme').onclick=()=>{document.documentElement.classList.toggle('dark');try{localStorage.setItem('theme',document.documentElement.classList.contains('dark')?'dark':'light')}catch{}};
try{if(localStorage.getItem('theme')==='dark')document.documentElement.classList.add('dark')}catch{}
window.addEventListener('hashchange',renderRoute);
window.addEventListener('popstate',renderRoute);
fetch('data.json').then(r=>{if(!r.ok)throw Error();return r.json()}).then(d=>{data=d;renderRoute()}).catch(()=>{$('main').replaceChildren(el('p','Die Lerninhalte konnten nicht geladen werden. Bitte lade die Seite neu.'))});
