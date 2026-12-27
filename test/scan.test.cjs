const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'), os=require('node:os'), path=require('node:path');
const {execFileSync}=require('node:child_process');
const {pathToFileURL}=require('node:url');
const {scan}=require('../scan.cjs');

function fixture(t){
  const tmp=fs.realpathSync(os.tmpdir());
  const dir=fs.mkdtempSync(path.join(tmp,'todo-fixture-'));
  t.after(()=>{
    const target=fs.realpathSync(dir);
    assert.equal(path.dirname(target),tmp);
    assert.equal(target,dir);
    assert.match(path.basename(target),/^todo-fixture-[a-zA-Z0-9]{6}$/);
    fs.rmSync(target,{recursive:true,maxRetries:3});
  });
  const git=(args,date='2019-01-03T10:00:00Z')=>execFileSync('git',args,{cwd:dir,windowsHide:true,
    env:{...process.env,GIT_AUTHOR_DATE:date,GIT_COMMITTER_DATE:date,
      GIT_AUTHOR_NAME:'Fixture',GIT_COMMITTER_NAME:'Fixture',
      GIT_AUTHOR_EMAIL:'test@example.invalid',GIT_COMMITTER_EMAIL:'test@example.invalid',
      GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:process.platform==='win32'?'NUL':'/dev/null'}});
  const put=(f,s)=>fs.writeFileSync(path.join(dir,f),s);
  git(['init','-q']);
  return {dir,git,put};
}

test('oldest three markers at HEAD, no source data in export', t=>{
  const {dir,git,put}=fixture(t);
  fs.mkdirSync(path.join(dir,'vendor'));
  put('vendor/ignore.js','// TODO: ignored\n');
  put('保密 文件.ts','// TODO: private example\nlet t = "TODO";\n');
  git(['add','.']);git(['commit','-q','-m','first']);
  put('app.py','# HACK: private\n# FIXME: private\n# TODO: private\n# TODOLIST\n');
  git(['add','.']);git(['commit','-q','-m','next'],'2021-01-01T23:00:00Z');
  put('保密 文件.ts','// A working copy change must not affect the report.\n');
  const {report,locations}=scan(dir);
  assert.deepEqual(report,{version:1,shallow:false,skipped:0,items:[
    {tag:'TODO',day:'2019-01-03'},{tag:'HACK',day:'2021-01-01'},{tag:'FIXME',day:'2021-01-01'}]});
  assert.equal(locations[0],'保密 文件.ts:1');
  const file=path.join(dir,'data.json');
  const args=[path.resolve(__dirname,'../scan.cjs'),dir,file];
  execFileSync(process.execPath,args);
  assert.deepEqual(JSON.parse(fs.readFileSync(file,'utf8')),report);
  assert.throws(()=>execFileSync(process.execPath,args,{stdio:'pipe'}));
});

test('exhibition counts the whole inventory but embeds at most 100 anonymized entries', t=>{
  const {dir,git,put}=fixture(t);
  put('private-filename.py','print(0)\n\n# FIXME: test-secret\nprint(1)\n# TODO test-secret\n');
  git(['add','.']);git(['commit','-qm','private-subject'],'2018-12-31T23:59:59Z');
  put('screen.html','<!-- HACK: test-secret -->\n'.repeat(105));
  git(['add','.']);git(['commit','-qm','private-subject'],'2025-01-15T10:00:00Z');
  const {report,locations}=scan(dir,{full:true,today:'2026-01-01'});
  assert.deepEqual(locations.slice(0,2),['private-filename.py:3','private-filename.py:5']);
  assert.equal(report.total,107);
  assert.deepEqual(report.tags,{TODO:1,FIXME:1,HACK:105});
  assert.deepEqual(report.years,{'2018':2,'2025':105});
  assert.equal(report.items.length,100);
  const dest=path.join(dir,'gallery');
  const args=[path.resolve(__dirname,'../scan.cjs'),dir,'--out',dest];
  execFileSync(process.execPath,args);
  const read=name=>fs.readFileSync(path.join(dest,name),'utf8');
  for(const file of ['collection.json','index.html','report.md','badge.svg']){
    assert.doesNotMatch(read(file),/test-secret|private-filename|private-subject|test@example[.]invalid|screen[.]html/);
  }
  const data=JSON.parse(read('collection.json'));
  assert.deepEqual(JSON.parse(read('index.html').match(/id="snapshot">([\s\S]*?)<\/script>/)[1]),data);
  assert.match(read('badge.svg'),/oldest FIXME/);
  assert.match(read('report.md'),/2025 \| 105/);
  assert.throws(()=>execFileSync(process.execPath,args,{stdio:'pipe'}));
});

test('empty museum, misleading markers and future timestamps', t=>{
  const {dir,git,put}=fixture(t);
  put('file.c','int valid; // TODO\n// TODOLIST\n// hack\n');
  put('lib.min.js','// TODO ignored\n');
  git(['add','.']);git(['commit','-qm','empty']);
  const {report}=scan(dir,{full:true});
  assert.equal(report.total,0);
  assert.equal(report.skipped,0);
  put('empty.go','// TODO future\n');
  git(['add','.']);git(['commit','-qm','future'],'2030-01-01T01:00:00Z');
  const next=scan(dir,{full:true,today:'2023-01-01'}).report;
  assert.equal(next.invalidDates,1);
  assert.deepEqual(next.items,[]);
  const {writeExhibition}=require('../exhibit.cjs');
  const dest=path.join(dir,'empty');
  writeExhibition(dest,next);
  assert.match(fs.readFileSync(path.join(dest,'badge.svg'),'utf8'),/no markers \*/);
  assert.match(fs.readFileSync(path.join(dest,'report.md'),'utf8'),/部分数据/);
});

test('a shallow local clone marks the visible history as partial', t=>{
  const {dir,git,put}=fixture(t);
  put('a.ts','// TODO old\n');
  git(['add','.']);git(['commit','-qm','first']);
  put('a.ts','// TODO old\nlet n = 0;\n');
  git(['add','.']);git(['commit','-qm','second'],'2020-02-01T10:00:00Z');
  const clone=path.join(dir,'partial');
  git(['clone','-q','--depth=1',pathToFileURL(dir).href,clone]);
  const {report}=scan(clone,{full:true});
  assert.equal(report.shallow,true);
  assert.equal(report.items.length,1);
  assert.equal(report.items[0].day,'2020-02-01');
});

test('one-command CLI works from another repository and never overwrites a gallery',t=>{
  const {dir,git,put}=fixture(t);
  put('private.ts','// TODO: never-export\n');
  git(['add','.']);git(['commit','-qm','first']);
  const cli=path.resolve(__dirname,'..',require('../package.json').bin.todoseum);
  const run=(...args)=>execFileSync(process.execPath,[cli,'--no-open',...args],{cwd:dir,encoding:'utf8',stdio:'pipe'});
  assert.match(run('--locate'),/private\.ts:1/);
  assert.doesNotMatch(run(),/private\.ts|never-export/);
  for(const folder of ['museum','museum-2']) {
    const html=fs.readFileSync(path.join(dir,folder,'index.html'),'utf8');
    assert.doesNotMatch(html,/private\.ts|never-export|src="web\//);
    assert.match(html,/"oneYear": 1/);
  }
  assert.throws(()=>run('--out','museum'));
});
