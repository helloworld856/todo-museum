'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {inventory}=require('./web/museum.js');

// "found" is already sorted by committed date. Never spread a source record
// into public data: Git paths and line numbers belong in the terminal only.
function makeCatalog(found,{today,shallow,skipped,invalidDates}){
  return {
    version:2, asOf:today, shallow, skipped, invalidDates,
    ...inventory(found,today),
    items:found.slice(0,100).map(({tag,day})=>({tag,day}))
  };
}

function age(report,day) {
  return (Date.parse(report.asOf)-Date.parse(day))/86400000;
}
function limited(report) {
  return report.shallow || report.skipped>0 || report.invalidDates>0;
}
function badge(report) {
  const oldest=report.items[0];
  const summary=oldest ? 'oldest '+oldest.tag+' · '+age(report,oldest.day)+'d' : 'no markers';
  const text=summary+(limited(report)?' *':'');
  const w=80+Math.ceil(6.9*text.length)+18;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="24" role="img" aria-label="TODOseum · ${text}">
  <title>TODOseum · ${text} · ${report.asOf}${limited(report)?' · partial data':''}</title>
  <rect width="${w}" height="24" rx="4" fill="#193e34"/>
  <path d="M80 0h${w-84}q4 0 4 4v16q0 4-4 4H80z" fill="#a33c23"/>
  <g fill="#fff5d9" text-anchor="middle" font-family="Verdana,Arial,sans-serif" font-size="12">
    <text x="40" y="16.5" font-weight="bold">TODOseum</text>
    <text x="${(80+w)/2}" y="16.5">${text}</text>
  </g>
</svg>\n`;
}
function markdown(report) {
  const rows=['# TODOseum 扫描记录','',
    '![最久未改的标记](./badge.svg)','',
    report.asOf+'（UTC）扫描了当前提交，找到 '+report.total+' 条注释。','',
    Object.entries(report.tags).map(([tag,count])=>tag+' × '+count).join('　·　'),''];
  if(limited(report)){
    const reasons=[];
    if(report.shallow)reasons.push('仓库是浅克隆');
    if(report.skipped)reasons.push(report.skipped+' 个文件没能读取');
    if(report.invalidDates)reasons.push(report.invalidDates+' 行的日期超出范围');
    rows.push('> '+reasons.join('，')+'。本页只列出能确认的部分数据。','');
  }
  if(report.items.length){
    rows.push('## 最久没改的注释','','| 编号 | 标记 | 该行上次修改 | 相隔天数 |','| --- | --- | --- | ---: |');
    report.items.slice(0,10).forEach(({day,tag},i)=>{
      rows.push('| '+String(i+1).padStart(3,'0')+' | '+tag+' | '+day+' | '+age(report,day)+' |');
    });
    rows.push('','## 按最后修改年份分组','','| 年份 | 当前仍存在的标记数 |','| --- | ---: |');
    for(const [year,n] of Object.entries(report.years))rows.push('| '+year+' | '+n+' |');
  }else rows.push('这次没有找到符合条件的 TODO、FIXME 或 HACK。');
  rows.push('','年份取自 `git blame`。这里统计的是现在还留在代码里的注释，删掉的不会再出现。','',
    '打开同目录的 `index.html` 可以看票根。原始统计见 [collection.json](./collection.json)。','');
  return rows.join('\n');
}
// Bundle only our local source assets, before injecting the data snapshot.
function renderPage(report=null) {
  const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8');
  const template=read('index.html')
    .replace(/<link rel="stylesheet" href="(web\/[\w-]+\.css)">/g,(_,file)=>'<style>\n'+read(file)+'\n</style>')
    .replace(/<script src="(web\/[\w-]+\.js)"><\/script>/g,(_,file)=>'<script>\n'+read(file)+'\n</script>');
  const placeholder='<script type="application/json" id="snapshot">null</script>';
  if(!template.includes(placeholder))throw Error('找不到网页中的数据占位符，请检查 index.html。');
  const json=JSON.stringify(report,null,2);
  return template.replace(placeholder,()=>placeholder.replace('null',()=>json.replaceAll('<','\\u003c')));
}
function writeExhibition(dest,report) {
  const files={'index.html':renderPage(report),'collection.json':JSON.stringify(report,null,2)+'\n',
    'badge.svg':badge(report),'report.md':markdown(report)};
  fs.mkdirSync(dest);
  for(const [file,data] of Object.entries(files))fs.writeFileSync(path.join(dest,file),data,{flag:'wx'});
}
if(require.main===module){
  fs.mkdirSync('dist',{recursive:true});
  fs.writeFileSync('dist/index.html',renderPage());
}
module.exports={makeCatalog,writeExhibition,renderPage};
