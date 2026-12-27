'use strict';

// Reuse the same ink plates for the gallery, tickets and report posters.
const Plates = (() => {
const ink='#19392f', cream='#f5ecd3';
let c;
function line(x,y,a,b,w=1,color=ink){
  c.beginPath();c.strokeStyle=color;c.lineWidth=w;c.moveTo(x,y);c.lineTo(a,b);c.stroke();
}
function ring(x,y,r,w,color){
  c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.lineWidth=w;c.strokeStyle=color;c.stroke();
}
function box(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
function rnd(s) {
  return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296};
}
// A logarithmic shell with hand-plotted septa and growth lines.
function ammonite(x,y) {
  const random=rnd(5480);
  c.save();c.translate(x,y);c.scale(1.11,1.11);
  const PI=Math.PI, rate=.179;
  const outer=theta=>195*Math.exp(rate*theta);
  const overlap=Math.exp(-2*PI*rate);
  function pt(theta,u){
    const radius=outer(theta)*(overlap+(1-overlap)*u);
    const a=theta-.27+.16*Math.sin(u*PI*1.4)-.022*Math.sin(u*PI*4);
    return [Math.cos(a)*radius,Math.sin(a)*radius];
  }
  c.translate(-22,26);c.rotate(.72);
  const lo=-PI*7.5;
  c.beginPath();
  for(let a=lo;a<=0;a+=.008)c.lineTo(...pt(a,1));
  for(let u=1;u>=0;u-=.01)c.lineTo(...pt(0,u));
  c.fillStyle='#f2e3bf';c.fill();
  for(let i=0;i<=170;i++){
    const u=i/170;
    c.beginPath();
    for(let j=0;j<=630;j++){
      const a=lo*(1-j/630);
      c.lineTo(...pt(a,u+.0025*(random()-.5)));
    }
    c.lineWidth=i%15===0?1.15:.55;
    c.strokeStyle=ink;c.globalAlpha=.10+.53*(1-u)**3+.16*Math.sin(u*26)**2;
    c.stroke();
  }
  c.globalAlpha=1;
  for(let k=0;k<104;k++){
    const angle=-.225*k;
    const thickness=Math.max(.4,outer(angle)*.014);
    for(let j=0;j<13;j++){
      c.beginPath();
      const d=j===0?0:j*.008;
      const end=j===0?1:.93-j*.055;
      for(let n=0;n<=90;n++)c.lineTo(...pt(angle-d,n*end/90));
      c.lineWidth=j===0?thickness:thickness*.32;
      c.strokeStyle=ink;c.stroke();
    }
  }
  c.beginPath();for(let i=0;i<=2000;i++)c.lineTo(...pt(lo*(1-i/2000),1));
  c.lineWidth=2.2;c.strokeStyle=ink;c.stroke();
  c.restore();
}
function trilobite(){
  c.rotate(.28);
  const oval=(x,y,a,b,fill,w=2)=>{
    c.beginPath();c.ellipse(x,y,a,b,0,0,2*Math.PI);c.fillStyle=fill;c.fill();
    c.strokeStyle=ink;c.lineWidth=w;c.stroke();
  };
  oval(0,0,108,175,ink);
  for(let j=18;j>=0;j--){
    const y=-94+13.1*j, w=111*Math.sqrt(1-(y/176)**2);
    const a=w*.34;
    for(const s of [-1,1]){
      c.save();c.scale(s,1);c.beginPath();
      c.moveTo(a-4,y);c.bezierCurveTo(w*.76,y-3,w,y+7,w+7,y+33);
      c.bezierCurveTo(w-12,y+19,w*.7,y+17,a-4,y+18);c.closePath();
      c.fillStyle='#ecdab3';c.fill();c.lineWidth=2.7;c.strokeStyle=ink;c.stroke();
      for(let k=1;k<=7;k++){
        c.beginPath();c.moveTo(a,y+k*1.9);c.bezierCurveTo(w*.6,y-4+k*2,w*.9,y+3+k*1.4,w+4,y+30);
        c.lineWidth=k*.22;c.stroke();
      }
      c.restore();
    }
    oval(0,y+6,a+3,13,cream);
    for(let k=0;k<8;k++)line(-a+1,y+9+k,a-2,y+9+k,.8,k%2?ink:'#8d9782');
  }
  for(let i=0;i<12;i++)oval(0,-92-i*.9,113-i*2,82-i*3,i%2?cream:'#c7c6a0',1.5);
  for(const s of [-1,1]){
    oval(60*s,-89,21,28,ink);
    for(let j=-3;j<=3;j++)for(let k=-2;k<=2;k++) {
      if(j*j+k*k<10)box(60*s+k*5,-89+j*6,2,2,cream);
    }
    for(let j=0;j<12;j++)line(80*s,-122+j*3,112*s,-55+j*4,.9);
  }
  for(let i=0;i<9;i++)oval(0,-98,42-i*2,59-i,cream,1.2);
  for(let i=0;i<34;i++)line(-26,-131+i*2,26,-131+i*2,i%4?.6:1.8);
}
function ginkgo(){
  c.rotate(-.22);
  for(let i=0;i<12;i++){
    c.strokeStyle=ink;c.lineWidth=i%3===0?1.4:.6;c.beginPath();
    c.moveTo(-32+i*.7,181);c.quadraticCurveTo(-2+i*.7,128,-3+i*.5,81);c.stroke();
  }
  const r=rnd(582);
  for(const s of [-1,1]){
    c.save();c.scale(s,1);
    for(let i=0;i<355;i++){
      const a=.94*i/355,theta=a*1.54+.035;
      const radius=243-91*a**2+Math.sin(18*a)*6+Math.sin(61*a)*3+r()*5-54*Math.exp(-a*35);
      const x=radius*Math.sin(theta),y=83-radius*Math.cos(theta);
      c.strokeStyle=ink;c.lineWidth=i%15===0?2.4:.77;c.globalAlpha=i%15===0?1:.6;
      c.beginPath();c.moveTo(0,84);
      c.bezierCurveTo(x*.21,28+49*a,x*.88,y*.37+44+r()*5,x,y);c.stroke();
      c.globalAlpha=1;line(x,y,x+.45,y+3,1.3);
    }
    c.restore();
  }
}


const sand = '#dfd0a6', moss = '#758977';
function path(d, fill = cream, w = 2, color = ink) {
  const p = new Path2D(d);
  if (fill) { c.fillStyle = fill; c.fill(p); }
  if (w) { c.strokeStyle = color; c.lineWidth = w; c.stroke(p); }
  return p;
}
function oval(x,y,rx,ry,fill = ink,rotation = 0) {
  c.fillStyle = fill;
  c.beginPath(); c.ellipse(x,y,rx,ry,rotation,0,Math.PI*2); c.fill();
}
function hatch(d, fill = cream, angle = .5, spacing = 5) {
  const p = path(d,fill,3);
  c.save();
  c.clip(p);
  c.rotate(angle);
  for (let i=-300;i<=300;i+=spacing) line(-300,i,300,i,1.15,moss);
  c.restore();
  return p;
}
function amber() {
  c.rotate(.18);
  const resin = 'M-148 65 Q-160 -7 -100 -132 Q-76 -185 -18 -182 L60 -161 Q141 -121 150 -22 L124 107 Q84 172 8 180 Q-110 169 -148 65Z';
  const g=c.createRadialGradient(-50,-38,36,0,0,190);
  g.addColorStop(0,'#ffdd80');g.addColorStop(.65,'#e3a538');g.addColorStop(1,'#a45117');
  const p=path(resin,g,4,'#87410c');
  c.save(); c.clip(p);
  const r=rnd(42);
  for (let i=0;i<950;i++) {
    const x=r()*300-150,y=r()*380-190;
    c.globalAlpha=.4*r();
    oval(x,y,.4+r()*2,.5+r()*3,'#8c4316',.3);
  }
  for (let i=0;i<25;i++){
    c.scale(.99,.99);c.rotate(.003);
    path(resin,null,1.3,i%3?'#9f490c':'#ffe694');
  }
  c.restore();
  path('M-140 35 Q-105 -112 -63 -139 Q-20 -175 46 -145 Q-45 -153 -74 -83Z','#ffe9a7',0);
  path('M125 -51 L90 91 L27 151 L105 107Z','#f3be5c',1,'#cd762f');
  c.rotate(.46);
  for (const s of [-1,1]) {
    c.save(); c.scale(s,1);
    for(let j=0;j<3;j++){
      const h=j*37-32;
      path('M0 -19 Q42 '+h+' 58 '+(h-23)+' l20 12 m-20 -12 l10 -26',null,2.6);
    }
    hatch('M0 -18 C42 -111 104 -99 108 -68 C126 -13 57 -19 0 -10Z','#fce29b',-.5,4);
    path('M0 -11 Q91 -20 108 -68 M3 -18 Q29 -70 89 -84 M1 -39 Q22 -103 52 -108',null,2);
    hatch('M0 -16 C69 -33 101 8 82 28 Q63 49 0 -16Z','#ffe7a9',.5,4);
    c.restore();
  }
  oval(0,-43,15,14);oval(0,-12,23,30);oval(0,45,17,49);
  for(let j=0;j<7;j++)oval(0,12+11*j,11+4*Math.sin(j/6*Math.PI),2.6,'#ecac49');
}
function skull() {
  c.rotate(-.15);
  const r=rnd(88);
  const bone=hatch('M-173 -16 Q-181 -50 -162 -106 L-144 -99 L-102 -138 Q-49 -153 -6 -123 Q6 -137 33 -120 L74 -98 Q156 -73 186 -40 Q196 -18 179 3 L117 14 L31 3 L-10 19 L-73 5 L-123 48 L-156 33Z',sand,-.9,4);
  c.save();c.clip(bone);
  for(let j=0;j<1200;j++)oval(r()*360-170,r()*200-145,r()*1.8,r()*1.6,ink);
  c.restore();
  for(const d of ['M-134 -84 Q-83 -125 -84 -59 L-101 -26 Q-144 16 -151 -36Z',
    'M-59 -106 C-22 -125 -6 -85 -26 -59 Q-52 -10 -69 -59 Q-81 -86 -59 -106',
    'M1 -88 Q21 -114 97 -26 Q-9 19 1 -88','M96 -59 Q172 -50 151 -19 L123 -19Z']){
    path(d,ink,7,cream);path(d,null,2);
  }
  path('M-150 28 L-89 -14 L-39 10 L-82 40 L-120 60Z',ink);
  for(let j=0;j<17;j++){
    const x=171-j*11.9,y=2+Math.sin(j*.31)*8,h=19+r()*24;
    path('M'+x+' '+y+' q3 16 -10 '+h+' l-3 -'+h+'Z',cream,2);
    const z=76-(x/5);
    path('M'+x+' '+z+' l-6 -'+(h*.65)+' l-5 '+(h*.65)+'Z',sand,2);
  }
  hatch('M-155 29 Q-101 0 -65 53 Q-18 96 175 39 Q199 69 145 90 Q-11 176 -106 84 Q-162 89 -155 29Z',cream,.4,3);
  path('M-118 48 Q-53 54 -39 97 Q-131 92 -118 48Z',ink);
  for(let j=0;j<10;j++)path('M-45 '+(104+j*2)+' Q37 '+(121+j)+' 151 '+(65+j*2),null,1.3);
}
function coelacanth() {
  c.rotate(-.22);
  function fin(x,y,a,s) {
    c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);
    path('M0 0 Q30 -46 95 -54 Q116 -12 95 50 Q17 41 0 0Z',sand,3);
    for(let j=-19;j<=19;j++) {
      const k=j/19;
      path('M0 0 Q48 '+(k*31-10)+' '+(103-9*k*k)+' '+(k*50),null,j%3?1:2);
    }
    c.restore();
  }
  fin(133,0,0,.72);fin(113,-14,-.6,.83);fin(113,14,.6,.83);
  fin(-32,-37,-.79,.85);fin(70,-27,-.5,.52);fin(27,38,.83,.78);fin(90,29,.6,.55);
  const body=path('M-197 7 C-170 -79 -52 -98 89 -42 L152 -26 L152 25 Q80 36 27 60 Q-131 98 -192 25Z',sand,4);
  c.save();c.clip(body);
  for(let j=9;j>=-9;j--)for(let k=-5;k<=11;k++) {
    const x=k*17+Math.abs(j%2)*9,y=j*12;
    oval(x,y,12,10,ink);oval(x-2,y+1,10,9,j<-1?moss:cream);
    path('M'+(x+1)+' '+(y-7)+'q10 7 1 15',null,1.3);
  }
  c.restore();
  hatch('M-197 7 Q-170 -57 -96 -65 Q-38 -15 -96 70 Q-150 66 -192 25L-131 18Z',cream,-.14,4);
  path('M-93 -42Q-127 4 -97 48 M-192 25L-127 17',null,4);
  oval(-143,-18,17,17);oval(-143,-18,13,13,sand);oval(-141,-18,9,9);oval(-144,-22,3,3,cream);
  fin(-85,21,.82,.92);
}


function mammoth() {
  c.scale(.94,.94);
  const hide=hatch('M-109 49 Q-182 21 -151 -90 Q-112 -155 -72 -144 Q-56 -199 -5 -192 Q41 -199 66 -149 Q131 -147 156 -86 Q172 24 107 47 L62 11 L45 81 L-34 79 L-54 20Z',sand,-1.2,3);
  const r=rnd(63);
  c.save();c.clip(hide);
  for(let i=0;i<2600;i++) {
    const x=r()*320-160,y=r()*300-205;
    line(x,y,x+r()*5+x/13,y+16*r(),r()*2);
  }
  c.restore();
  for (const s of [-1,1]) {
    c.save();c.scale(s,1);
    path('M21 -122 Q114 -108 89 -40 L60 0 L13 -6Z',moss,3);
    oval(62,-50,13,9);oval(59,-51,4,4,cream);
    path('M41 -31 Q90 -37 88 29 C82 194 234 182 197 9 C280 212 47 263 28 30Z',cream,3.5);
    for (let j=0;j<9;j++) {
      path('M'+(35+j*3)+' 6 C'+(47+j*3)+' 205 '+(270-j*3)+' 211 197 9',null,1.5,moss);
    }
    hatch('M27 -4 Q57 -44 84 -31 L88 12 Q61 -2 27 22Z',sand,.4,2.4);
    c.restore();
  }
  hatch('M-46 -82 Q0 -116 46 -82 C10 -18 45 169 -12 183 Q-52 184 -58 125 Q-33 132 -27 113Z',sand,0,3);
  for(let i=0;i<34;i++){
    const y=-62+i*6;
    path('M'+(-40+i*.48)+' '+y+'q'+(39-i*.45)+' 17 '+(80-i*1.38)+' 0',null,i%4?1.1:3);
  }
}
function dodo() {
  for(const x of [-15,57]) {
    hatch('M'+x+' 79 l-4 89 -39 14 27 -1 -18 12 51 -10 14 3 -18 -19 21 -73Z',sand,.6,3);
  }
  for(let j=0;j<6;j++) {
    c.save();c.translate(118,32);c.rotate(j*.25-.8);
    hatch('M0 0 C-20 -98 62 -98 51 -45 Q25 -62 0 0',cream,-.78,4);
    c.restore();
  }
  const body=hatch('M-118 -124 Q-92 -185 -36 -141 L-7 -89 Q3 -64 70 -42 Q170 -5 133 61 Q95 150 -35 104 Q-112 87 -93 1 Q-73 -62 -118 -124Z',cream,.98,3.5);
  c.save();c.clip(body);
  for(let j=0;j<17;j++)for(let k=-6;k<10;k++){
    const x=k*15+j%2*8,y=j*10-54;
    path('M'+x+' '+y+'q10 12 17 4',null,1.7);
  }
  c.restore();
  hatch('M-109 -123 C-140 -122 -215 -91 -174 -41 Q-174 -76 -138 -71 Q-95 -63 -81 -89Z',sand,-.27,3);
  path('M-179 -70 Q-162 -98 -90 -97 M-139 -106 Q-125 -84 -134 -75',null,3);
  oval(-77,-126,10,10);oval(-79,-128,3,3,cream);
  for(let j=0;j<12;j++) {
    c.save();c.translate(-43,0);c.rotate(j*.069-.22);
    hatch('M0 0 Q10 -52 '+(130-j*5)+' 36 Q6 19 0 0',sand,.25,3);
    c.restore();
  }
}
const artists = [ammonite,trilobite,ginkgo,amber,skull,coelacanth,mammoth,dodo];
const latin = ['Ammonoidea','Trilobita','Ginkgo biloba','Succinum','Tyrannosaurus rex',
  'Latimeria','Mammuthus','Raphus cucullatus'];
const layers = new Map();
function plate(id) {
  if (layers.has(id)) return layers.get(id);
  const canvas = document.createElement('canvas');
  canvas.width=canvas.height=480;
  c=canvas.getContext('2d');
  c.translate(240,240);
  c.lineJoin='round';
  c.lineCap='round';
  if (id===1 || id===2) c.scale(1.06,1.06);
  artists[id](0,0);
  layers.set(id,canvas);
  return canvas;
}
return {plate, latin, rnd};
})();
