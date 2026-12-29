'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const {rank, days, readCatalog, achievements, ticket, findTickets} = require('../web/museum.js');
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

test('editing a scanned ticket preserves its source, serial number and scan date',()=>{
  const item=Object.freeze({tag:'TODO',day:'2020-03-15'});
  const settings={source:'originals',caption:'',asOf:'2021-03-15',now:'2022-03-15',number:39};
  const original=ticket(item,{title:'  temporary  ',plate:5},settings);
  assert.equal(original.number,39);
  assert.equal(original.title,'temporary');
  assert.equal(original.plate,5);
  assert.equal(original.mark,'record');
  assert.equal(original.age,365);
  const changed=ticket(item,{tag:'HACK',plate:null},settings);
  assert.equal(changed.age,730);
  assert.equal(changed.plate,2);
  assert.equal(changed.mark,'manual');
  const retired=ticket(item,{retired:true,signature:' A ',tribute:' Done '},{...settings,limited:true});
  assert.equal(retired.mark,'limited');
  assert.equal(retired.age,730);
  assert.equal(retired.signature,'A');
  assert.equal(retired.tribute,'Done');
  assert.equal(ticket(item,{day:'2022-01-01'},settings).age,73);
  assert.equal(ticket(item,{day:''},settings).age,null);
});

test('sample captions and custom tickets stay independent of any imported report',()=>{
  const item={tag:'TODO',day:'2025-01-01'};
  const settings={number:1,source:'examples',caption:'Next week',now:options.today};
  const sample=ticket(item,{},settings);
  assert.equal(sample.mark,'sample');
  assert.equal(sample.age,365);
  assert.equal(ticket(item,{title:'Tomorrow'},settings).mark,'manual');
  const blank=ticket(item,{}, {...settings,source:'blank',caption:''});
  assert.equal(blank.mark,'manual');
  assert.equal(blank.title,'');
  assert.equal(blank.end,options.today);
});

test('catalog filters and sorts edited tickets without renumbering or mutating them',()=>{
  const list=Object.freeze(['2020-10-01','2018-02-01','2018-02-01',''].map((day,i)=>
    ticket({tag:'TODO',day},{tag:i===1?'HACK':'TODO',title:i===2?'修复 IE':''},
      {source:'originals',caption:'',number:i+1,asOf:options.today,now:options.today})));
  const numbers=filters=>findTickets(list,filters).map(t=>t.number);
  assert.deepEqual(numbers({}),[2,3,1,4]);
  assert.deepEqual(numbers({newest:true}),[1,2,3,4]);
  assert.deepEqual(numbers({query:'  #003 '}),[3]);
  assert.deepEqual(numbers({query:'2'}),[2]);
  assert.deepEqual(numbers({query:'2018-02',tag:'TODO'}),[3]);
  assert.deepEqual(numbers({query:'修复 ie'}),[3]);
  assert.deepEqual(numbers({query:'hack'}),[2]);
  assert.deepEqual(numbers({query:'IE',tag:'HACK'}),[]);
  assert.deepEqual(numbers({query:'['}),[]);
  assert.equal(list[0].number,1);
});

test('static demo is self-contained, bilingual and separate from scan snapshots',()=>{
  const html=renderPage();
  assert.doesNotMatch(html,/<script src=|<link rel="stylesheet"/);
  assert.match(html,/id="snapshot">null<\/script>/);
  const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
  assert.equal(scripts.length,6);
  assert.match(html,/function createBook\(/);
  for (const source of scripts) new vm.Script(source);
  const strings=vm.runInNewContext(scripts.find(source=>source.includes('const copy ='))+'\ncopy');
  assert.deepEqual(Object.keys(strings.zh).sort(),Object.keys(strings.en).sort());
  for(const [,key] of html.matchAll(/data-(?:i|hint|label)="(\w+)"/g)){
    assert.ok(strings.zh[key] && strings.en[key],key);
  }
  const injected=renderPage({text:'</script><b>unsafe</b>'});
  assert.doesNotMatch(injected,/<b>unsafe/);
});
