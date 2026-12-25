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
  window.exerciseAnswers=(section,item)=>{
    let qs=[];
    if(section==='lesen'&&Array.isArray(item?.questions)){
      qs=item.questions.map(q=>({q:q.q,correct:q.correct,options:item.type==='RF'?rf:item.type==='JN'?jn:item.type==='MATCH'?{'0':'Keine passende Anzeige',...Object.fromEntries(Object.keys(item.ads||{}).map(k=>[k,k]))}:q.options}));
    }else if(section==='hoeren')qs=listening(item)?.qs||[];
    return qs.map(q=>({question:q.q,answer:q.options?.[canon(q.correct)]??q.solution??null}));
  };
  window.renderExercise=(section,item,panel)=>{
    if(!['lesen','hoeren'].includes(section)||!item)return false;
    const reading=section==='lesen';
    let qs;
    const layout=node('div',null,'exercise-layout');
    const passage=node('section',null,'exercise-pane passage-pane');
    const questions=node('section',null,'exercise-pane questions-pane');
    passage.setAttribute('aria-label','Lesetext');questions.setAttribute('aria-label','Fragen');
    passage.tabIndex=0;questions.tabIndex=0;
    let hasPassage=false;
    if(reading){
      if(!Array.isArray(item.questions))return false;
      qs=item.questions.map(q=>({q:q.q,correct:q.correct,options:item.type==='RF'?rf:item.type==='JN'?jn:item.type==='MATCH'?Object.fromEntries([...Object.keys(item.ads||{}),'0'].map(k=>[k,k==='0'?'Keine passende Anzeige':k])):q.options,note:q.explanation,who:q.who}));
      if(item.text||item.topic||item.ads){
        hasPassage=true;
        passage.append(node('h4',item.ads?'Anzeigen':'Lesetext'));
        if(item.topic&&typeof item.topic==='string')passage.append(node('p',item.topic,'passage-topic'));
        if(item.text)passage.append(node('div',item.text,'passage-text'));
        if(item.ads)for(const [k,v] of Object.entries(item.ads)){
          const ad=node('div',null,'passage-ad');ad.append(node('strong',k),node('p',v));passage.append(ad);
        }
      }
    }else{
      const result=listening(item);if(!result)return false;qs=result.qs;
      if(typeof item.de==='string'&&item.de){
        hasPassage=true;passage.setAttribute('aria-label','Hörtext');
        passage.append(node('h4','Hörtext'),node('div',item.de,'passage-text'));
      }
    }
    if(!qs.length)return false;
    let solved=!reading,answers={},checked=false;
    const usable=q=>q.options&&Object.hasOwn(q.options,canon(q.correct));
    const fill=()=>{answers={};qs.forEach((q,i)=>{if(usable(q))answers[i]=canon(q.correct)})};
    if(solved)fill();
    const mode=node('button','Alle Antworten anzeigen','secondary'),modeBottom=node('button','Alle Antworten anzeigen','secondary'),status=node('p','','quiz-status');
    status.setAttribute('role','status');
    const cards=node('div',null,'quiz-cards');
    const check=node('button','Antworten prüfen','primary'),reset=node('button','Wiederholen','secondary');
    questions.append(node('h4','Fragen'),cards);
    const actions=node('div',null,'quiz-actions');actions.append(check,reset,modeBottom);
    questions.append(status,actions);
    if(hasPassage){
      const jumps=node('div',null,'reading-jumps');
      for(const [label,pane] of [[reading?'Zum Text':'Zum Hörtext',passage],['Zu den Fragen',questions]]){
        const b=node('button',label,'secondary');
        b.onclick=()=>{pane.focus({preventScroll:true});pane.scrollIntoView({block:'nearest',behavior:'smooth'})};jumps.append(b);
      }
      panel.append(jumps);layout.append(passage);
    }else layout.classList.add('single-pane');
    layout.append(questions);panel.append(layout);
    const bar=node('div',null,'quiz-toolbar');bar.append(mode);panel.prepend(bar);
    function mark(box,q,i){
      const chosen=answers[i],correct=canon(q.correct);
      for(const lab of box.querySelectorAll('.choice')){
        const input=lab.querySelector('input');
        lab.classList.toggle('selected',input.checked);
        lab.classList.toggle('answer-correct',(solved||checked)&&input.value===correct);
        lab.classList.toggle('answer-incorrect',checked&&chosen===input.value&&chosen!==correct);
        input.disabled=solved||checked;
      }
    }
    function updateStatus(){
      const total=qs.filter(usable).length,completed=qs.filter((q,i)=>usable(q)&&answers[i]!=null).length;
      status.textContent=solved?'Lösungen sind vorausgewählt.':checked?
        qs.filter((q,i)=>usable(q)&&answers[i]===canon(q.correct)).length+' von '+total+' richtig':
        completed+' von '+total+' beantwortet';
      check.disabled=completed!==total||!total;
      check.hidden=solved||checked||!total;reset.hidden=solved||!total;
    }
    function draw(){
      cards.replaceChildren();mode.textContent=modeBottom.textContent=solved?'Selbst üben':'Alle Antworten anzeigen';
      qs.forEach((q,i)=>{
        const box=node('fieldset',null,'question-card');
        box.append(node('legend',String(i+1)),node('p',q.q,'question-text'));
        if(q.who)box.append(node('p',q.who,'hint'));
        if(usable(q)){
          const opts=node('div',null,'choices'+(Object.keys(q.options).length===2?' choices-pair':''));
          for(const [key,value] of Object.entries(q.options)){
            const lab=node('label',null,'choice'),input=node('input');
            input.type='radio';input.name='answer-'+i;input.value=key;input.checked=answers[i]===key;
            input.onchange=()=>{answers[i]=key;mark(box,q,i);updateStatus()};
            lab.append(input,node('span',(Object.keys(q.options).length>2?key+' · ':'')+german(value)));opts.append(lab);
          }
          box.append(opts);mark(box,q,i);
          if((checked||solved)&&q.note){
            const detail=node('details',null,'answer-note');
            detail.append(node('summary','Erklärung'),node('p',german(q.note)));box.append(detail);
          }
        }else box.append(node('p',q.solution?'Antwort: '+german(q.solution):'Keine eindeutige Lösung hinterlegt.','hint'));
        cards.append(box);
      });
      updateStatus();
    }
    const toggleMode=()=>{solved=!solved;checked=false;if(solved)fill();else answers={};draw();questions.scrollTop=0};
    mode.onclick=modeBottom.onclick=toggleMode;
    check.onclick=()=>{checked=true;draw()};
    reset.onclick=()=>{answers={};checked=false;draw();questions.scrollTop=0};
    draw();return true;
  };
})();
