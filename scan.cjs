#!/usr/bin/env node
// The public report is constructed from an allowlist. Keep locations separate.
'use strict';
const {spawnSync}=require('node:child_process');
const fs=require('node:fs');
const path=require('node:path');
const {makeCatalog, writeExhibition}=require('./exhibit.cjs');

function scan(directory, {full=false, today=new Date().toISOString().slice(0,10)}={}) {
  let cwd=path.resolve(directory);
  function git(args, noMatch=false){
    const p=spawnSync('git',args,{
      cwd,encoding:'utf8',windowsHide:true,maxBuffer:64*1024*1024,
      env:{...process.env,GIT_NO_LAZY_FETCH:'1',GIT_TERMINAL_PROMPT:'0'}
    });
    if(p.error)throw p.error;
    if(noMatch && p.status===1)return '';
    if(p.status!==0)throw Error('读不到提交记录。检查一下仓库路径，并确认至少有一次提交。');
    return p.stdout;
  }
  cwd=git(['rev-parse','--show-toplevel']).trimEnd();
  const head=git(['rev-parse','--verify','HEAD']).trim();
  const shallow=git(['rev-parse','--is-shallow-repository']).trim()==='true';
  const rule='^[[:space:]]*(//+|#|--|/[*]+|[*]|<!--)[[:space:]]*(TODO|FIXME|HACK)([^a-zA-Z0-9_]|$)';
  const types='js jsx ts tsx mjs cjs vue py rb php java c cpp cc hpp cs h go rs swift kt sql sh scala css scss html svelte dart lua'.split(' ');
  // git grep -z -n separates the file, line number, and contents with NULs.
  // Only the matching line numbers are needed for git blame.
  const matches=git(['grep','--no-color','-n','-z','-I','-E',rule,head,'--',...types.map(x=>'*.'+x)],true);
  const files=new Map();
  const rows=/([^\0]+)\0(\d+)\0[^\n]*\n/g;
  for(const [,qualified,number] of matches.matchAll(rows)){
    const name=qualified.slice(head.length+1);
    if(/(^|\/)(dist|build|coverage|vendor|node_modules|target|\.next|\.venv|third_party|generated)\//.test(name))continue;
    if(/[.]min[.](js|css)$/.test(name))continue;
    if(!files.has(name))files.set(name,[]);
    files.get(name).push(Number(number));
  }
  if(matches && !matches.includes('\0'))throw Error('无法解析本地 Git 的输出。');
  const found=[];
  let skipped=0, invalidDates=0;
  for(const [file,lines] of files){
    let data;
    // Bound command-line length on platforms with small argv limits.
    const ranges=lines.length>300?[]:lines.flatMap(n=>['-L',n+','+n]);
    try{ data=git(['blame','--line-porcelain','--root',...ranges,head,'--',file]); }
    catch { skipped++;continue; }
    let day, number=0;
    for(const row of data.split('\n')){
      const header=row.match(/^[0-9a-f]{40,64} \d+ (\d+)(?: \d+)?$/);
      if(header)number=Number(header[1]);
      else if(row.startsWith('committer-time ')) {
        const t=Number(row.slice(15));
        const date=new Date(1000*t);
        day=Number.isFinite(date.getTime())?date.toISOString().slice(0,10):null;
      } else if(row.startsWith('\t')){
        const m=row.slice(1).match(/^\s*(?:\/{2,}|#|--|\/\*+|\*|<!--)\s*(TODO|FIXME|HACK)\b/);
        if(m){
          if(!day || day<'1970-01-01' || day>today)invalidDates++;
          else found.push({tag:m[1],day,file,number});
        }
        day=null;
      }
    }
  }
  found.sort((a,b)=>a.day.localeCompare(b.day));
  const picks=found.slice(0,full?100:3);
  const items=picks.map(({tag,day})=>({tag,day}));
  const report=full?makeCatalog(found,{today,shallow,skipped,invalidDates}):{version:1,shallow,skipped,items};
  return {report,locations:picks.map(p=>p.file+':'+p.number)};
}

function main(argv, {quick=false}={}){
  if(argv.includes('--help')||argv.includes('-h')){
    console.log(quick?'todoseum [仓库] [--out 新目录] [--locate] [--no-open]\n默认在当前目录生成 museum 并打开展厅。':
      'node scan.cjs [仓库] --out <新目录> [--locate]\nnode scan.cjs [仓库] [collection.json] [--locate]');
    return;
  }
  const args=argv.filter(a=>a!=='--locate' && !(quick && a==='--no-open'));
  let out;
  const i=args.indexOf('--out');
  if(i>=0){
    out=args[i+1];
    if(!out || out.startsWith('-'))throw Error('--out 后需要指定一个新目录。');
    args.splice(i,2);
  }
  if(quick && !out){
    out='museum';
    for(let n=2;fs.existsSync(out);n++)out='museum-'+n;
  }
  if(args.length>(out?1:2) || args.some(a=>a.startsWith('-')))throw Error('参数不正确，请运行 node scan.cjs --help。');
  if(quick)console.log('TODOseum  ·  正在发掘 HEAD 中的注释…');
  const {report,locations}=scan(args[0]||'.',{full:Boolean(out)});
  if(report.shallow)console.warn('这是浅克隆，较早的修改可能查不到。');
  if(report.skipped)console.warn('跳过 '+report.skipped+' 个无法完整读取的文件。');
  if(report.invalidDates)console.warn('有 '+report.invalidDates+' 条记录超出日期范围。');
  if(out){
    writeExhibition(out,report);
    const entry=path.join(out,'index.html').split(path.sep).join('/');
    console.log('找到 '+report.total+' 条注释。用浏览器打开 '+JSON.stringify(entry)+' 查看票根。');
    if(quick && !argv.includes('--no-open') && !process.env.CI){
      const file=path.resolve(entry);
      const viewer=process.platform==='win32'?path.join(process.env.SystemRoot||'C:/Windows','explorer.exe'):
        process.platform==='darwin'?'open':'xdg-open';
      const opened=spawnSync(viewer,[file],{windowsHide:true,stdio:'ignore',timeout:10000});
      if(opened.error || (process.platform!=='win32' && opened.status!==0)){
        console.warn('未能自动打开浏览器，请手动打开上面的 HTML 文件。');
      }
    }
  }else{
    if(!report.items.length)throw Error('没找到匹配的注释。仍要生成报告，可以加 --out 和一个新目录名。');
    fs.writeFileSync(args[1]||'collection.json',JSON.stringify(report,null,2)+'\n',{flag:'wx'});
    console.log('已写入 '+report.items.length+' 条记录。点页面上的「导入报告」选择这个 JSON 文件。');
  }
  if(argv.includes('--locate'))locations.forEach((where,i)=>console.log(i+1,JSON.stringify(where)));
}
function run(options){
  try{
    main(process.argv.slice(2),options);
  }catch(err){
    console.error(err.code==='EEXIST'?'输出位置已存在，请指定新目录或文件名。':err.message);
    process.exitCode=1;
  }
}
if(require.main===module)run();
module.exports={scan,run};
