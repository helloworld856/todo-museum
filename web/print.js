'use strict';

const Printer = (() => {
  const ink='#1d3c32', red='#a43c24', cream='#f6ecd4', sand='#e5d7b4';
  const serif='Georgia, "Songti SC", SimSun, serif';
  const mono='Consolas, "SFMono-Regular", monospace';
  const format=n=>n.toLocaleString('en-US');
  const short=day=>day.replaceAll('-','.');
  const mid={align:'center'};
  let c;

  function line(x,y,x2,y2,width=1.4,color=ink) {
    c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.lineWidth=width;c.strokeStyle=color;c.stroke();
  }
  function text(value,x,y,size,width,color=ink,{weight=700,font=serif,align='left'}={}) {
    c.font=weight+' '+size+'px '+font;
    c.textAlign=align;
    c.textBaseline='middle';
    c.fillStyle=color;
    c.fillText(value,x,y,width);
    return Math.min(width,c.measureText(value).width);
  }
  function disc(x,y,r,fill) {
    c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
  }
  function circle(x,y,r,color=ink,width=1.5) {
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  function frame(x,y,w,h,color,width=1.5) {
    c.strokeStyle=color;c.lineWidth=width;c.strokeRect(x,y,w,h);
  }
  function paper(width,height) {
    const base=document.createElement('canvas');
    base.width=width;base.height=height;
    c=base.getContext('2d');
    c.fillStyle=cream;c.fillRect(0,0,width,height);
    c.fillStyle=ink;
    if(width===1440)c.fillRect(1176,0,264,height);
    else c.fillRect(0,0,width,206);
    const data=c.getImageData(0,0,width,height), random=Plates.rnd(343);
    for(let i=0;i<data.data.length;i+=4){
      const grain=Math.round((random()-.5)*8);
      for(let j=0;j<3;j++)data.data[i+j]+=grain;
    }
    c.putImageData(data,0,0);
    return base;
  }
  function compass(x,y,r) {
    c.save();c.translate(x,y);
    c.setLineDash([4,8]);circle(0,0,r,'#738875');c.setLineDash([]);
    line(-r-19,0,r+19,0,1,'#8c9a89');line(0,-r-19,0,r+19,1,'#8c9a89');
    for(let i=0;i<120;i++){
      c.rotate(Math.PI/60);line(0,r+3,0,r+(i%10?8:17),i%10?1:2);
    }
    c.restore();
  }
  function ticketStock() {
    const stock=paper(1440,752);
    c.save();c.globalCompositeOperation='destination-out';
    for(const x of [0,1440])for(let y=15;y<752;y+=18)disc(x,y,4.6,ink);
    for(let y=36;y<735;y+=16)disc(1176,y,2.8,ink);
    disc(1176,0,23,ink);disc(1176,752,23,ink);c.restore();
    frame(30,30,1115,692,ink,1.7);frame(1205,30,203,692,sand);
    for(const x of [54,1122])for(const y of [53,699]){
      line(x-8,y,x+8,y);line(x,y-8,x,y+8);
    }
    c.setLineDash([4,8]);line(533,72,533,680,1.4,'#889288');c.setLineDash([]);
    line(1230,156,1383,156,1,sand);line(1230,596,1383,596,1,sand);
    c.save();c.translate(1309,374);c.rotate(-Math.PI/2);
    text('TODOseum',0,0,71,381,cream,mid);c.restore();
    compass(282,334,207);
    return stock;
  }
  function stamp(imprint,label,english) {
    const front=c;
    c=imprint.getContext('2d');
    c.clearRect(0,0,200,130);
    c.save();c.translate(100,63);c.rotate(-.16);
    c.globalAlpha=.89;
    frame(-81,-39,162,78,red,4.4);frame(-74,-32,148,64,red,1.6);
    text(label,0,2,english?33:44,132,red,{...mid,font:english?serif:'KaiTi, STKaiti, SimSun, serif'});
    const r=Plates.rnd(4438);c.globalAlpha=.6;c.fillStyle=cream;
    for(let i=0;i<590;i++)c.fillRect(r()*165-83,r()*84-42,.4+r()*2,.4+r()*1.6);
    c.restore();
    c=front;
    c.drawImage(imprint,912,55);
  }

  // Prefer breaks at punctuation, then between words. Preserve combined glyphs.
  function caption(value) {
    const glyphs=typeof Intl.Segmenter==='function' ?
      Array.from(new Intl.Segmenter('zh',{granularity:'grapheme'}).segment(value),s=>s.segment) : Array.from(value);
    let lines;
    let size=46;
    for(;size>=22;size-=2){
      c.font='700 '+size+'px '+serif;
      lines=[];
      let start=0;
      while(start<glyphs.length) {
        let end=start,cut=start,pause=start;
        while(end<glyphs.length && c.measureText(glyphs.slice(start,end+1).join('')).width<=510) {
          end++;
          if(/[，。！？、,.!?]$/.test(glyphs[end-1]))pause=end;
          if(!/^[，。！？、,.!?)）”]/.test(glyphs[end]||'') &&
             !(/[0-9A-Za-z]/.test(glyphs[end-1]) && /[0-9A-Za-z]/.test(glyphs[end]||'')))cut=end;
        }
        if(end<glyphs.length) {
          const threshold=start+(end-start)*.48;
          if(pause>threshold)end=pause;
          else if(cut>threshold)end=cut;
        }
        end=Math.max(start+1,end);
        lines.push(glyphs.slice(start,end).join('').trim());
        start=end;
      }
      if(lines.length<=2 || (size<=32 && lines.length<=3))break;
    }
    const step=Math.min(size*1.29,119/lines.length);
    lines.forEach((s,i)=>text(s,582,235+(i-(lines.length-1)/2)*step,size,510));
  }

  let stock, posterStock;
  function ticket(canvas,imprint,item,t) {
    stock ??= ticketStock();
    c=canvas.getContext('2d');
    c.clearRect(0,0,1440,752);
    c.drawImage(stock,0,0);
    const {tag,day,end,title,retired,signature,tribute,plate,number,age}=item;
    const mark=t[item.mark];
    const valid=age!==null;
    const rank=valid?Museum.rank(day,end):null;
    const en=t===copy.en;
    c.drawImage(Plates.plate(plate),42,94);
    text(t.labels[plate],282,609,36,405,ink,mid);
    if(retired && signature) {
      text(signature,282,661,32,401,ink,{...mid,weight:'italic',font:'"Segoe Script",KaiTi,cursive'});
    }else text(Plates.latin[plate],282,661,27,405,ink,{...mid,weight:'italic'});
    text('// '+tag,582,title?117:205,title?51:72,title?323:472,ink,{font:mono});
    stamp(imprint,retired?t.retired:t.kept,en);
    if(title)caption(title);
    line(581,314,1096,314,1.4);
    text(retired?t.toRetire:t.since,583,359,28,504,ink,{weight:500});
    const width=text(valid?format(age):'—',575,454,141,en?366:411,red,{font:'"Times New Roman",serif'});
    text(t.days,591+width,482,en?40:46,en?118:80,red);
    const level=valid?t.levels[rank]:'—';
    const quip=/下周|next week/i.test(title)&&age>=7?t.week(format(Math.floor(age/7))):t.quips[rank];
    const note=retired ? (tribute||t.tributeHint) : (valid?quip:'');
    const label=retired?t.retiredTitle:level;
    const w=text(label,583,565,29,en?180:143,ink);
    line(599+w,550,599+w,580,1.6,'#897f65');
    c.font='500 26px '+serif;
    if(retired && c.measureText(note).width>600-w) {
      const units=Array.from(note);
      const half=Math.ceil(units.length/2);
      text(units.slice(0,half).join(''),616+w,550,24,478-w,ink,{weight:500});
      text(units.slice(half).join(''),616+w,581,24,478-w,ink,{weight:500});
    }else text(note,616+w,565,26,478-w,ink,{weight:500});
    line(581,611,1096,611);
    text(valid?short(day):'—',583,663,29,201,ink,{font:mono});
    line(800,661,873,661,2);
    text(short(end),1096,663,29,201,ink,{font:mono,align:'right'});
    text('Nº '+String(number).padStart(3,'0'),1307,95,38,166,cream,{...mid,font:'"Times New Roman",serif'});
    text(mark,1307,659,32,164,cream,mid);
    const description=[mark,t.labels[plate],tag,title,retired?t.retired:t.kept,valid?day+' — '+end:t.badDate,
      valid?age+' '+t.days:'',label,note,retired?signature:''].filter(Boolean);
    canvas.setAttribute('aria-label',description.join(' · '));
    return valid?label+' · '+note:'';
  }

  // Print at the same resolution as individual tickets, without touching
  // the editor's canvas, stamp animation or currently displayed ticket.
  function sheet(canvas, tickets, scope, date, t) {
    canvas.width=1600;
    canvas.height=320+tickets.length*800;
    const page=canvas.getContext('2d'), h=canvas.height;
    c=page;
    c.fillStyle='#295243';
    c.fillRect(0,0,1600,h);
    frame(32,32,1536,h-64,'#adac83',2);
    for(const x of [32,1568])for(const y of [32,h-32]){
      disc(x,y,7,sand);
      disc(x,y,3,ink);
    }
    // Museum pediment and columns, echoing the mark in the site header.
    c.save();
    c.translate(79,72);
    c.lineJoin='round';
    c.lineCap='round';
    const logo=new Path2D('M2 28L44 5L86 28ZM5 79H83M12 68H76M24 39L14 59M41 39L31 59M57 39L47 59M74 39L64 59');
    c.lineWidth=6;
    c.strokeStyle=cream;
    c.stroke(logo);
    c.restore();
    text('TODOseum',194,119,70,570,cream);
    text(t.sheetTitle,1520,120,48,680,cream,{align:'right'});

    const leaf=document.createElement('canvas'), imprint=document.createElement('canvas');
    leaf.width=1440;leaf.height=752;
    imprint.width=200;imprint.height=130;
    const labels=[];
    page.save();
    page.shadowColor='#0b251b70';
    page.shadowOffsetY=8;
    page.shadowBlur=18;
    tickets.forEach((item,i)=>{
      ticket(leaf,imprint,item,t);
      labels.push(leaf.getAttribute('aria-label'));
      page.drawImage(leaf,80,200+i*800);
    });
    page.restore();
    c=page;
    const days=tickets.reduce((sum,item)=>sum+item.age,0);
    const summary=t.sheetTotal(tickets.length,format(days));
    const printed=scope+'  ·  '+short(date);
    const y=h-91;
    const left=text(summary,80,y,37,680,cream);
    const right=text(printed,1520,y,32,615,sand,{align:'right',weight:500});
    for(let x=left+120,i=0;x<1480-right;x+=12,i++){
      const length=i%5?4:11;
      line(x,y-length,x,y+length,2,'#adac83');
    }
    canvas.setAttribute('aria-label',[t.sheetTitle,summary,printed,...labels].join(' · '));
  }

  function poster(canvas,data,scope,t) {
    posterStock ??= paper(1080,1350);
    c=canvas.getContext('2d');c.drawImage(posterStock,0,0);
    const first=data.items[0], clean=!first&&!data.limited;
    frame(35,35,1010,136,cream,2);
    text('TODOseum',78,104,65,421,cream);
    text(clean?t.confirmed:t.report,1004,104,47,450,cream,{align:'right'});
    frame(35,243,1010,1071,ink,2);
    let title;
    if(first) {
      const age=Museum.days(first.day,data.asOf);
      const level=Museum.rank(first.day,data.asOf);
      title=t.honor[[0,0,1,1,2,3,4][level]];
      compass(311,545,207);
      c.drawImage(Plates.plate(Museum.tags.indexOf(first.tag)),71,305);
      text(t.oldest,591,406,36,390);
      text('// '+first.tag,591,469,52,380,ink,{font:mono});
      text(format(age),583,592,153,396,red,{font:'"Times New Roman",serif'});
      text(t.days+'  ·  '+t.levels[level],593,705,40,391);
      text(title,540,859,67,881,ink,mid);
      line(105,932,975,932);
      const counts=[data.total,data.milestones?.oneYear,data.milestones?.fiveYears];
      counts.forEach((n,i)=>{
        const x=235+305*i;
        text(n===undefined?'—':format(n),x,1013,67,260,red,mid);
        text(t.metrics[[0,2,3][i]],x,1081,31,267,ink,mid);
      });
      text(Museum.tags.map(tag=>tag+' × '+format(data.tags[tag])).join('    '),540,1168,30,863,ink,{...mid,font:mono});
    }else{
      title=clean?t.clean:t.noData;
      compass(540,626,277);
      c.drawImage(Plates.plate(2),230,316,620,620);
      text(title,540,1006,79,885,ink,mid);
      text(t.clearNote,540,1125,32,889,ink,mid);
    }
    line(105,1216,975,1216);
    text(t.asOf+'  '+short(data.asOf)+'  UTC',105,1265,26,478);
    text(scope,975,1265,28,375,data.limited?red:ink,{align:'right'});
    canvas.setAttribute('aria-label',[title,scope,data.asOf,data.total+' '+t.total].join(' · '));
  }
  return {ticket, sheet, poster, format};
})();
