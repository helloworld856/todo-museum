'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const {rank, days, readCatalog, achievements} = require('../web/museum.js');
const {makeCatalog, renderPage} = require('../exhibit.cjs');
const options = {today:'2026-01-01',shallow:false,skipped:0,invalidDates:0};
const catalog = dates => makeCatalog(dates.map(day => ({tag:'TODO', day})),options);
const read = report => readCatalog(report,options.today);

test('levels use UTC days and calendar anniversaries',()=>{
  assert.equal(days('2024-02-28','2024-03-01'),2);
  for (const [date,expected] of [
    ['2026-01-01',0],['2025-12-03',0],['2025-12-02',1],['2025-07-06',1],
    ['2025-07-05',2],['2025-01-02',2],['2025-01-01',3],['2023-01-01',4],
    ['2021-01-01',5],['2016-01-02',5],['2016-01-01',6]
  ]) assert.equal(rank(date,options.today),expected,date);
  assert.equal(rank('2024-02-29','2025-02-28'),2);
  assert.equal(rank('2024-02-29','2025-03-01'),3);
});

test('milestones and discoveries include records outside the oldest hundred',()=>{
  const data=catalog([...Array(119).fill('2010-01-01'),'2023-04-07','2025-01-01','2025-12-30']);
  assert.equal(data.items.length,100);
  assert.deepEqual(data.milestones,{oneYear:121,fiveYears:119,thousand:1});
  assert.deepEqual(achievements(read(data),false),[true,true,true,false,false]);
  delete data.milestones;
  assert.equal(read(data).milestones,null);
  assert.deepEqual(achievements(read(data),true),[false,true,true,true,false]);
});

test('only complete empty scans earn the pristine site certificate',()=>{
  const data=catalog([]);
  assert.deepEqual(achievements(read(data),false),[false,false,false,false,true]);
  for(const key of ['skipped','invalidDates','shallow']){
    const partial=read({...data,[key]:1});
    assert.equal(partial.limited,true);
    assert.equal(achievements(partial,false)[4],false);
  }
});

test('v1 and older v2 imports still work and ignore any extra source fields',()=>{
  const data=catalog(['2020-01-01','2025-12-31']);
  delete data.milestones;
  data.items[0].title='must not load';
  const legacy=read({version:1,items:data.items});
  assert.equal(legacy.full,false);
  assert.deepEqual(legacy.items[0],{tag:'TODO',day:'2020-01-01'});
  assert.deepEqual(read(data).milestones,{oneYear:1,fiveYears:1,thousand:0});
});

test('reject malformed, impossible and future report values',()=>{
  const data=catalog(['2025-04-01']);
  for (const bad of [
    {total:2},{years:{2023:1}},{tags:{TODO:0,FIXME:1,HACK:0}},
    {items:[{tag:'TODO',day:'2025-02-29'}]}, {asOf:'2026-01-02'},
    {milestones:{oneYear:0,fiveYears:1,thousand:0}}, {items:[{tag:'X',day:'2025-04-01'}]}
  ]) assert.throws(()=>read({...data,...bad}));
});

test('static demo is self-contained, bilingual and separate from scan snapshots',()=>{
  const html=renderPage();
  assert.doesNotMatch(html,/<script src=|<link rel="stylesheet"/);
  assert.match(html,/id="snapshot">null<\/script>/);
  const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
  assert.equal(scripts.length,5);
  for (const source of scripts) new vm.Script(source);
  const strings=vm.runInNewContext(scripts.find(source=>source.includes('const copy ='))+'\ncopy');
  assert.deepEqual(Object.keys(strings.zh).sort(),Object.keys(strings.en).sort());
  for(const [,key] of html.matchAll(/data-(?:i|hint|label)="(\w+)"/g)){
    assert.ok(strings.zh[key] && strings.en[key],key);
  }
  const injected=renderPage({text:'</script><b>unsafe</b>'});
  assert.doesNotMatch(injected,/<b>unsafe/);
});
