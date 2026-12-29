'use strict';

(() => {
  const $=id=>document.getElementById(id);
  const all=selector=>Array.from(document.querySelectorAll(selector));
  const today=Museum.today();
  const examples=[
    {tag:'TODO',day:'2016-11-03'},
    {tag:'FIXME',day:'2019-07-18'},
    {tag:'HACK',day:'2021-03-08'}
  ];
  const sample={items:examples,full:true,asOf:today,...Museum.inventory(examples,today)};
  const custom=[{tag:'TODO',day:today}];
  const drafts=new WeakMap();
  const seenPlates=new Set();
  let t=copy.zh, catalog=null, items=examples, current=0, view='tickets', restored=false;
  let toastTimer;
  try { if(localStorage.getItem('todoseum-language')==='en')t=copy.en; } catch {}
  $('day').max=today;
  function element(type,content,style) {
    const node=document.createElement(type);
    if(content!==undefined)node.textContent=content;
    if(style)node.className=style;
    return node;
  }
  function toast(message) {
    clearTimeout(toastTimer);
    $('toast').textContent=message;
    $('toast').hidden=false;
    toastTimer=setTimeout(()=>$('toast').hidden=true,3400);
  }
  function scope() {
    if(!catalog)return t.demo;
    return [catalog.full?t.originals:t.legacy,catalog.limited?t.limited:''].filter(Boolean).join(' · ');
  }
  function renderView() {
    for(const panel of ['tickets','report','awards'])$(panel).hidden=view!==panel;
    for(const link of all('nav a')){
      if(link.dataset.i===view)link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    }
    $('heading').textContent=view==='tickets'?t.heading:t[view];
    $('subtitle').textContent=({tickets:t.intro,report:t.reportIntro,awards:t.awardIntro})[view];
    const notes=[];
    if(catalog?.limited)notes.push(t.partial);
    if(catalog && !catalog.full)notes.push(t.legacyNote);
    if(view==='tickets' && catalog) {
      if(!catalog.total && items===examples)notes.push(t.empty);
      if(items===catalog.items && catalog.total>100)notes.push(t.truncated);
    }
    $('notice').textContent=notes.join(' ');
    $('notice').hidden=!notes.length;
    if(view==='report')renderReport();
    if(view==='awards')renderAwards();
  }
  function route() {
    const target=location.hash.slice(2);
    view=['tickets','report','awards'].includes(target)?target:catalog?'report':'tickets';
    renderView();
    window.scrollTo(0,0);
  }
  function go(panel) {
    if(location.hash==='#/'+panel)route();
    else location.hash='/'+panel;
  }
  window.addEventListener('hashchange',route);

  function translate() {
    document.documentElement.lang=t===copy.zh?'zh-CN':'en';
    document.title='TODOseum · '+t.heading;
    for(const el of all('[data-i]'))el.textContent=t[el.dataset.i];
    for(const el of all('[data-label]')){
      el.title=t[el.dataset.label];
      el.setAttribute('aria-label',el.title);
    }
    for(const el of all('[data-hint]'))el.placeholder=t[el.dataset.hint];
    $('guide').setAttribute('aria-label',t.scan);
    $('guide').title=t.scan;
    document.body.dataset.drop=t.drop;
    $('retire-day').textContent=t.retireDay+' '+today+' UTC';
    $('lang').setAttribute('aria-label',t===copy.zh?'English':'切换到中文');
    $('toast').hidden=true;
    renderPlates();
    shelf(items,current);
    renderView();
  }
  $('lang').onclick=()=>{
    t=t===copy.zh?copy.en:copy.zh;
    try {localStorage.setItem('todoseum-language',t===copy.zh?'zh':'en');} catch {}
    translate();
  };

  function makePlate(id, size=240) {
    const canvas=element('canvas');
    canvas.width=canvas.height=size;
    const context=canvas.getContext('2d');
    context.imageSmoothingQuality='high';
    context.drawImage(Plates.plate(id),0,0,size,size);
    return canvas;
  }
  function renderPlates() {
    $('plates').replaceChildren(...t.labels.map((name,id)=>{
      const button=element('button',undefined,'plate');
      button.title=Plates.latin[id];
      button.append(makePlate(id),element('span',name));
      const check=document.createElementNS('http://www.w3.org/2000/svg','svg');
      const mark=document.createElementNS(check.namespaceURI,'use');
      mark.setAttribute('href','#check');
      check.setAttribute('aria-hidden','true');
      check.append(mark);
      button.append(check);
      button.onclick=()=>{
        update({plate:id});
        if(!seenPlates.has(id)){
          seenPlates.add(id);
          if(seenPlates.size===t.labels.length)toast(t.unlocked+' · '+t.naturalist);
        }
      };
      return button;
    }));
  }

  const sourceKey=list=>list===examples?'examples':list===custom?'blank':'originals';
  const originalTitle=(list,index)=>list===examples?t.examplesText[index]:'';
  const active=()=>drafts.get(items[current])||{};
  function ticketAt(list,index) {
    const item=list[index];
    return Museum.ticket(item,drafts.get(item)||{},{
      number:index+1, source:sourceKey(list), caption:originalTitle(list,index),
      now:today, asOf:catalog?.asOf, limited:list===catalog?.items && catalog.limited
    });
  }
  function update(change) {
    drafts.set(items[current],{...active(),...change});
    paint();
  }
  function paint() {
    const item=items[current], draft=active(), ticket=ticketAt(items,current);
    const valid=ticket.age!==null;
    $('length').textContent=$('title').value.length+' / 64';
    $('save').disabled=!valid;
    $('error').textContent=valid?'':t.badDate;
    $('undo').disabled=!drafts.has(item);
    $('auto').disabled=draft.plate==null;
    $('auto').textContent=draft.plate==null?t.matched:t.auto;
    $('farewell').hidden=!ticket.retired;
    for(const [id,button] of Array.from($('plates').children).entries()){
      button.setAttribute('aria-pressed',String(ticket.plate===id));
    }
    $('legend').textContent=Printer.ticket($('ticket'),$('imprint'),ticket,t);
    $('zoom').setAttribute('aria-label',t.zoom+' · '+$('ticket').getAttribute('aria-label'));
  }
  function animate(name) {
    const canvas=$('ticket');
    canvas.classList.remove('press','flip');
    void canvas.offsetWidth;
    canvas.classList.add(name);
  }
  function choose(index,animateFlip=false) {
    current=index;
    const item=items[index],draft=active();
    for(const radio of all('input[name="tag"]'))radio.checked=radio.value===(draft.tag??item.tag);
    $('day').value=draft.day??item.day;
    $('title').value=draft.title??originalTitle(items,index);
    $('retired').checked=Boolean(draft.retired);
    $('signature').value=draft.signature??'';
    $('tribute').value=draft.tribute??'';
    $('collection').value=String(index);
    const digits=items.length===100?3:2;
    $('counter').textContent=String(index+1).padStart(digits,'0')+' / '+String(items.length).padStart(digits,'0');
    paint();
    if(animateFlip)animate('flip');
  }
  function shelf(list,index=0) {
    items=list;
    const sources=catalog?.total?['originals','examples','blank']:['examples','blank'];
    $('source').replaceChildren(...sources.map(key=>new Option(t[key],key)));
    $('source').value=sourceKey(items);
    $('collection').replaceChildren(...list.map(({tag,day},i)=>
      new Option(String(i+1).padStart(3,'0')+'　'+tag+'　'+day,i)));
    $('prev').disabled=$('next').disabled=$('collection').disabled=items.length===1;
    choose(index);
  }
  $('prev').onclick=()=>choose((current+items.length-1)%items.length,true);
  $('next').onclick=()=>choose((current+1)%items.length,true);
  $('collection').onchange=e=>choose(Number(e.target.value),true);
  $('source').onchange=e=>{
    shelf(({examples,blank:custom,originals:catalog?.items})[e.target.value]);
    renderView();
  };
  const openBook=createBook({makePlate,download,edit:(list,index)=>{
    if(items===list)choose(index,true);
    else shelf(list,index);
    if(view!=='tickets')go('tickets');
    else $('zoom').focus({preventScroll:true});
  }});
  function browse(list) {
    const scanned=list===catalog?.items;
    openBook({
      source:list, tickets:list.map((_,i)=>ticketAt(list,i)), current:list===items?current+1:null,
      scope:scanned?scope():t[sourceKey(list)], truncated:scanned && catalog.total>list.length,
      date:today, t
    });
  }
  $('browse').onclick=()=>browse(items);
  $('browse-report').onclick=()=>browse((catalog??sample).items);
  $('undo').onclick=()=>{drafts.delete(items[current]);choose(current);};
  $('auto').onclick=()=>update({plate:null});
  for(const input of all('input[name="tag"]'))input.onchange=()=>update({tag:input.value});
  for(const key of ['day','title','signature','tribute'])$(key).oninput=e=>update({[key]:e.target.value});
  $('retired').onchange=e=>{
    const retired=e.target.checked;
    update({retired});
    if(retired) {
      animate('press');
      if(!restored)toast(t.unlocked+' · '+t.achievementNames[3]);
      restored=true;
    }
  };
  document.addEventListener('keydown',e=>{
    if(view!=='tickets'||e.altKey||e.ctrlKey||e.metaKey||e.isComposing||document.querySelector('dialog[open]'))return;
    if(e.target.closest('input,textarea,select,[contenteditable]'))return;
    if(e.key==='ArrowLeft')$('prev').click();
    if(e.key==='ArrowRight')$('next').click();
  });

  function renderReport() {
    const data=catalog??sample, {total,items:entries,tags,years,milestones,asOf}=data;
    const clean=total===0&&!data.limited;
    $('overview').textContent=total?t.overview:clean?t.clean:t.noData;
    $('scope').textContent=scope()+' · '+asOf;
    const numbers=[total,total?Museum.days(entries[0].day,asOf):null,milestones?.oneYear,milestones?.fiveYears];
    $('metrics').replaceChildren(...numbers.map((n,i)=>{
      const metric=element('div');
      metric.append(element('strong',n==null?'—':Printer.format(n)),element('span',t.metrics[i]));
      return metric;
    }));
    $('counts').replaceChildren(...Museum.tags.map(k=>element('span',k+' × '+Printer.format(tags[k]))));
    $('time-heading').hidden=!total;
    const peak=Math.max(1,...Object.values(years));
    $('years').replaceChildren(...Object.entries(years).map(([year,n])=>{
      const row=element('div',undefined,'year'), bar=element('i');
      bar.style.setProperty('--size',(100*n/peak)+'%');
      row.append(year,bar,Printer.format(n));
      return row;
    }));
    $('notes').textContent=[total?t.reportNote:t.clearNote,!milestones?t.missing:'',total>100?t.truncated:''].filter(Boolean).join(' ');
    $('to-tickets').textContent=catalog?.total?t.seeTickets:t.make;
    $('browse-report').hidden=!total;
    $('poster-button').textContent=clean?t.certificate:t.poster;
    Printer.poster($('poster'),data,scope(),t);
  }
  $('to-tickets').onclick=()=>{
    shelf(catalog?.total?catalog.items:custom);
    go('tickets');
  };
  function renderAwards() {
    const unlocked=catalog?Museum.achievements(catalog,restored):[false,false,false,restored,false];
    const naturalist=seenPlates.size===t.labels.length;
    unlocked.push(naturalist);
    $('award-source').textContent=catalog?scope():t.noScan;
    $('progress').textContent=t.progress+' '+unlocked.filter(Boolean).length+' / '+unlocked.length;
    $('badges').replaceChildren(...unlocked.map((earned,i)=>{
      const badge=element('article',undefined,'badge card'+(earned?' earned':''));
      const medallion=element('div');
      medallion.append(makePlate([3,6,0,7,2,5][i]));
      const name=t.achievementNames[i]??(naturalist?t.naturalist:t.secret);
      const rule=t.rules[i]??(naturalist?t.explored:t.hint);
      badge.append(medallion,element('h3',name),element('p',rule),
        element('span',earned?'✓  '+t.unlocked:t.locked));
      return badge;
    }));
  }

  function show(canvas) {
    const viewer=$('viewer'), image=$('large');
    image.onload=()=>{
      const scroll=viewer.querySelector('.scroll');
      scroll.scrollTop=0;
      scroll.scrollLeft=Math.max(0,scroll.scrollWidth*.57-scroll.clientWidth/2);
    };
    image.src=canvas.toDataURL('image/png');
    image.alt=canvas.getAttribute('aria-label');
    image.classList.toggle('portrait',canvas===$('poster'));
    viewer.showModal();
  }
  $('zoom').onclick=()=>show($('ticket'));
  $('zoom-poster').onclick=()=>show($('poster'));
  $('zoom-sheet').onclick=()=>show($('sheet'));
  $('viewer').onclose=()=>$('large').removeAttribute('src');
  $('dismiss').onclick=()=>$('viewer').close();
  $('guide').onclick=()=>$('instructions').showModal();
  $('close').onclick=()=>$('instructions').close();
  for(const dialog of all('dialog'))dialog.onclick=e=>{
    if(e.target!==dialog)return;
    const box=dialog.getBoundingClientRect();
    if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)dialog.close();
  };
  $('copy').onclick=async()=>{
    const icon=$('copy').querySelector('use');
    try {
      await navigator.clipboard.writeText($('command').textContent);
      icon.setAttribute('href','#check');
      setTimeout(()=>icon.setAttribute('href','#copy-icon'),1800);
    } catch {
      const range=document.createRange();
      range.selectNodeContents($('command'));
      window.getSelection().removeAllRanges();window.getSelection().addRange(range);
    }
  };
  function download(canvas,name) {
    canvas.toBlob(blob=>{
      if(!blob){toast(t.failed);return;}
      const link=element('a');
      link.href=URL.createObjectURL(blob);link.download=name+'.png';link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    },'image/png');
  }
  $('save').onclick=()=>{
    const tag=active().tag??items[current].tag;
    download($('ticket'),'todoseum-'+String(current+1).padStart(3,'0')+'-'+tag+(active().retired?'-retired':''));
  };
  $('save-poster').onclick=()=>{
    const data=catalog??sample;
    download($('poster'),'todoseum-'+(!data.total&&!data.limited?'certificate':'report')+'-'+data.asOf);
  };
  async function importReport(file) {
    if(!file)return;
    try {
      if(file.size>65536)throw Error();
      catalog=Museum.readCatalog(JSON.parse((await file.text()).replace(/^\uFEFF/,'')),today);
    } catch {toast(t.badFile);return;}
    for(const dialog of all('dialog[open]').reverse())dialog.close();
    shelf(catalog.total?catalog.items:examples);
    go('report');
  }
  $('import').onclick=()=>$('file').click();
  $('file').onchange=e=>{const file=e.target.files[0];e.target.value='';importReport(file);};
  document.addEventListener('dragover',e=>{
    e.preventDefault();document.body.classList.add('drag');
  });
  document.addEventListener('dragleave',e=>{if(!e.relatedTarget)document.body.classList.remove('drag');});
  document.addEventListener('drop',e=>{
    e.preventDefault();document.body.classList.remove('drag');importReport(e.dataTransfer.files[0]);
  });

  let invalid=false;
  try {
    const snapshot=JSON.parse($('snapshot').textContent);
    if(snapshot)catalog=Museum.readCatalog(snapshot,today);
  }catch {invalid=true;}
  if(catalog?.total)items=catalog.items;
  translate();
  route();
  if(invalid)toast(t.badFile);
})();
