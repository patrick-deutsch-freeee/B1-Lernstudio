(() => {
  const node=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=String(text);if(cls)e.className=cls;return e};
  const german=s=>String(s??'').replace(/\s*\([^()]*[\u0600-\u06ff][^()]*\)/g,'').trim();
  const rf={R:'Richtig',F:'Falsch'}, jn={Ja:'Ja',Nein:'Nein'};
  const canon=s=>({Richtig:'R',Falsch:'F'}[s]||String(s??''));
  const letters=a=>Object.fromEntries(a.map((v,i)=>[String.fromCharCode(65+i),german(v)]));
  function listening(item){
    if(Array.isArray(item)){
      if(item.length<8)return null;
      const qs=[{q:item[0],options:rf,correct:item[1]}];
      if(Array.isArray(item[7]))qs.push({q:item[5],options:letters(item[7].map(x=>x[0])),correct:String.fromCharCode(65+item[7].findIndex(x=>x[2]===1))});
      return {qs};
    }
    if(!item||typeof item!=='object')return null;
    if(item.blocks){
      const qs=[];
      for(const b of item.blocks)for(const p of b.pts||[])qs.push({q:p[1],options:letters(item.blocks.map(x=>x.who||'Sprecher')),correct:String.fromCharCode(65+item.blocks.indexOf(b)),note:'Zuordnung: '+(b.who||'Sprecher')+' · Nr. '+p[0]});
      return {qs};
    }
    if(!Array.isArray(item.items))return null;
    const qs=item.items.map(x=>{
      if(Array.isArray(x))return {q:x[0],options:rf,correct:x[1]};
      if(x.t==='RF')return {q:x.text,options:rf,correct:x.sol};
      if(x.t==='MC')return {q:x.text,options:letters(x.opts||[]),correct:String(x.sol).toUpperCase()};
      if(Array.isArray(x.o))return {q:x.q,options:letters(x.o),correct:Number.isInteger(x.c)?String.fromCharCode(65+x.c):null};
      return {q:x.q,solution:x.a||x.fa||x.nw};
    }).filter(q=>q.q);
    return {qs};
  }
  window.renderExercise=(section,item,panel)=>{
    if(section!=='lesen'&&section!=='hoeren')return false;
    if(!item)return false;
    let qs, solved=section==='hoeren';
    if(section==='lesen'){
      if(!Array.isArray(item.questions))return false;
      if(item.topic&&typeof item.topic==='string')panel.append(node('h2',item.topic));
      if(item.text)panel.append(node('div',item.text,'reading-text'));
      if(item.ads&&typeof item.ads==='object'){
        const ads=node('div',null,'ads');
        for(const [k,v] of Object.entries(item.ads)){const a=node('div',null,'ad');a.append(node('strong',k),node('p',v));ads.append(a)}
        panel.append(ads);
      }
      qs=item.questions.map(q=>({q:q.q,correct:q.correct,options:item.type==='RF'?rf:item.type==='JN'?jn:item.type==='MATCH'?Object.fromEntries([...Object.keys(item.ads||{}),'X'].map(k=>[k,k==='X'?'Keine passende Anzeige':k])):q.options, note:q.explanation,who:q.who}));
    }else{
      const result=listening(item);
      if(!result)return false;
      qs=result.qs;
      if(typeof item.de==='string'&&item.de){const transcript=node('details',null,'transcript');transcript.append(node('summary','Hörtext anzeigen'),node('div',item.de,'reading-text'));panel.append(transcript)}
    }
    if(!qs.length)return false;
    const toolbar=node('div',null,'quiz-toolbar'),mode=node('button','Selbst üben','secondary'),status=node('p','','quiz-status'),cards=node('div',null,'quiz-cards');
    status.setAttribute('aria-live','polite');
    const check=node('button','Antworten prüfen','primary'),reset=node('button','Zurücksetzen','secondary');
    let answers={},checked=false;
    const usable=q=>q.options&&Object.hasOwn(q.options,canon(q.correct));
    const fill=()=>{answers={};qs.forEach((q,i)=>{if(usable(q))answers[i]=canon(q.correct)})};
    if(solved)fill();
    function draw(){
      cards.replaceChildren();
      mode.textContent=solved?'Selbst üben':'Lösungen anzeigen';
      toolbar.hidden=section!=='hoeren';
      status.textContent=solved?'Lösungen sind vorausgewählt.':checked?'Ergebnis: '+qs.filter((q,i)=>usable(q)&&answers[i]===canon(q.correct)).length+' von '+qs.filter(usable).length+' richtig.':'Wähle deine Antworten und prüfe sie anschließend.';
      check.hidden=solved;reset.hidden=solved;
      qs.forEach((q,i)=>{
        const box=node('fieldset',null,'question-card');
        box.append(node('legend','Aufgabe '+(i+1)),node('p',q.q,'question-text'));
        if(q.who)box.append(node('p',q.who,'hint'));
        if(usable(q)){
          const opts=node('div',null,'choices');
          for(const [key,value] of Object.entries(q.options)){
            const lab=node('label',null,'choice'),input=node('input');input.type='radio';input.name='answer-'+i;input.value=key;input.checked=answers[i]===key;input.disabled=solved;
            if(input.checked)lab.classList.add('selected');
            input.addEventListener('change',()=>{answers[i]=key;checked=false;box.querySelectorAll('.choice').forEach(l=>l.classList.toggle('selected',l.querySelector('input').checked));cards.querySelectorAll('.feedback').forEach(f=>f.remove());status.textContent='Antworten geändert. Bitte erneut prüfen.'});
            lab.append(input,node('span',(Object.keys(q.options).length>2?key+' · ':'')+german(value)));opts.append(lab);
          }
          box.append(opts);
          if(solved||checked){
            const right=answers[i]===canon(q.correct),f=node('p',solved?'Lösung: '+german(q.options[canon(q.correct)]):right?'Richtig!':'Richtige Antwort: '+german(q.options[canon(q.correct)]),'feedback '+(right?'correct':'incorrect'));
            if(!solved&&q.note)f.append(node('span',' '+german(q.note)));
            box.append(f);
          }
        }else box.append(node('p',q.solution? 'Antwort: '+german(q.solution):'Für diese Aufgabe ist keine eindeutige Lösung hinterlegt.','hint'));
        cards.append(box);
      });
    }
    mode.onclick=()=>{solved=!solved;checked=false;if(solved)fill();else answers={};draw()};
    check.onclick=()=>{checked=true;draw();status.scrollIntoView({block:'nearest',behavior:'smooth'})};
    reset.onclick=()=>{answers={};checked=false;draw()};
    toolbar.append(mode);panel.append(toolbar,status,cards);
    const actions=node('div',null,'quiz-actions');actions.append(check,reset);panel.append(actions);
    draw();return true;
  };
})();
