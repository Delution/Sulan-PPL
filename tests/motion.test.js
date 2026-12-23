import test from 'node:test';
import assert from 'node:assert/strict';
import {motionAllowed,animate,cancelMotion,togglePanel,rollWeight} from '../release-1.4.2/motion.js';
import {readFileSync} from 'node:fs';
const read=n=>readFileSync(new URL('../release-1.4.2/'+n,import.meta.url),'utf8');

test('reduced motion and unsupported animation use immediate functional state',()=>{
  globalThis.matchMedia=()=>({matches:true});
  let played=false,finished=false;
  const el={animate(){played=true},open:false,textContent:'100 kg'};
  assert.equal(motionAllowed(),false);
  assert.equal(animate(el,[],{},()=>finished=true),null);
  togglePanel(el,true);assert.equal(el.open,true);
  togglePanel(el,false);assert.equal(el.open,false);
  rollWeight(el,'90 kg');assert.equal(el.textContent,'100 kg');
  assert.equal(played,false);assert.equal(finished,true);
  delete globalThis.matchMedia;
});
test('replaying an effect cancels previous animation and ignores stale completion',async()=>{
  let settled=[],cancelled=[];
  const el={animate(){let resolve,reject;const id=settled.length,finished=new Promise((a,b)=>{resolve=a;reject=b});settled.push(resolve);return {finished,cancel(){cancelled.push(id);reject(Error('Cancelled'))}}}};
  let completed=[];
  animate(el,[],{},()=>completed.push(0));animate(el,[],{},()=>completed.push(1));
  assert.deepEqual(cancelled,[0]);settled[0]();settled[1]();await Promise.resolve();
  assert.deepEqual(completed,[1]);animate(el,[],{},()=>completed.push(2));cancelMotion(el);
  await Promise.resolve();assert.deepEqual(cancelled,[0,2]);assert.deepEqual(completed,[1]);
});
test('all animation surfaces present; no external dependencies; reduced motion CSS',()=>{
  const css=read('styles.css'),work=read('workouts.js'),timer=read('timer.js'),panels=read('panels.js'),stats=read('statistics.js'),pro=read('progression.js'),motion=read('motion.js');
  assert.match(work,/completedSet\(l,c.checked\)/);
  assert.match(work,/moveNext\(work,before,after\)/);
  assert.match(css,/#session-progress-fill\{[^}]*transition:width/);
  assert.match(panels,/animate\(summary/);
  assert.match(timer,/stroke-dashoffset/);assert.match(timer,/iterations:3/);
  assert.match(work,/translateX/);assert.match(panels,/mountFold/);assert.match(work,/rollWeight/);
  assert.match(pro,/celebrate\('record'/);assert.match(work,/celebrate\('complete'/);
  assert.match(css,/button:active:not\(:disabled\)/);
  assert.match(stats,/history-segment/);assert.match(css,/dialog\[open\]\{animation:dialog-in/);
  assert.match(css,/\.app-header \.brand\{animation:brand-in 1\.2s ease-in-out both/);
  assert.match(css,/prefers-reduced-motion:reduce/);
  assert.match(motion,/prefers-reduced-motion: reduce/);
});
