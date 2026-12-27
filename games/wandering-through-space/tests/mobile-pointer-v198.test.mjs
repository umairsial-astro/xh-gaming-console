// Native source event handlers and actual core `input`; deterministic touch
// fixture, not hardware browser emulation. Source root override tests baseline.
import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {resolve} from 'node:path';
const source=readFileSync(resolve(process.env.WTS_SOURCE_ROOT||new URL('..',import.meta.url).pathname,'src/surface-world-core-mars-v125.mjs'),'utf8');
const joystickBlock=source.slice(source.indexOf("  const joystick=$('joystick');"),source.indexOf('\n }\n release(){',source.indexOf("  const joystick=$('joystick');")));
assert(joystickBlock.includes("for(const b of root.querySelectorAll('[data-hold]'))"));
const input=source.split('\n').find(l=>l.startsWith(' input(){')),release=source.split('\n').find(l=>l.startsWith(' release(){'));assert(input&&release);
const n=new Map();function node(id,dataset={}){const o={id,dataset,style:{},hidden:false,disabled:false,rect:{left:122,top:273,width:94,height:94},events:{},capture:new Set(),classList:{add(k){o.held=k;},remove(k){if(o.held===k)o.held=null;}},getBoundingClientRect(){return this.rect;},setPointerCapture(id){this.capture.add(id);},releasePointerCapture(id){this.capture.delete(id);},fire(k,e){for(const fn of this.events[k]||[])fn(e);}};n.set(id,o);return o;}
const joy=node('joystick'),stick=node('stick'),boost=node('boost',{hold:'ShiftLeft'}),cruise=node('cruise',{hold:'Space'}),host=node('world-host'),root={querySelectorAll:q=>q==='.held'?[boost,cruise].filter(x=>x.held):[boost,cruise]},doc={hidden:false};
const W=new Function('$','root','document','bound',`return class {constructor(){this.keys=new Set;this.keyboardKeys=new Set;this.holdPointers=new Map;this.joystick=null;this.touch={forward:0,right:0};this.overlay=null;this.root=root;}listen(o,event,handler){(o.events[event]??=[]).push(handler);} bind(){${joystickBlock}}${input}${release}}`)(id=>n.get(id),root,doc,(x,a,b)=>Math.min(b,Math.max(a,x)));
const w=new W;w.bind();const e=(pointerId,x=169,y=288)=>({pointerId,clientX:x,clientY:y,pointerType:'touch',button:0,preventDefault(){}});
joy.fire('pointerdown',e(1));assert(w.input().forward>.99);assert.equal(w.joystick,1);assert(joy.capture.has(1));
boost.fire('pointerdown',e(2));cruise.fire('pointerdown',e(3));assert(w.input().sprint&&w.input().jump);assert(w.input().forward>.99);
// Original source fails here: second finger on joystick steals controller.
joy.fire('pointerdown',e(4,199,320));assert.equal(w.joystick,1,'secondary joystick touch may not steal active finger');assert(w.input().forward>.99);assert(!joy.capture.has(4));joy.fire('pointercancel',e(4));assert(w.input().forward>.99&&w.input().sprint&&w.input().jump);
joy.fire('pointermove',e(1,199,320));assert(w.input().right>.99&&Math.abs(w.input().forward)<.01);joy.fire('lostpointercapture',e(1));assert.equal(w.input().right,0);assert(w.input().sprint&&w.input().jump);boost.fire('pointerup',e(2));assert(!w.input().sprint&&w.input().jump);cruise.fire('pointercancel',e(3));assert(!w.input().jump);
joy.fire('pointerdown',e(5));assert(w.input().forward>.99);joy.fire('pointerup',e(5));assert.equal(w.input().forward,0);
w.overlay='map';joy.fire('pointerdown',e(6));assert.equal(w.joystick,null);w.overlay=null;doc.hidden=true;joy.fire('pointerdown',e(7));assert.equal(w.joystick,null);doc.hidden=false;joy.rect.width=0;joy.rect.height=0;joy.fire('pointerdown',e(8));assert.equal(w.joystick,null);assert.equal(w.input().forward,0);
joy.rect.width=joy.rect.height=94;joy.fire('pointerdown',e(9));boost.fire('pointerdown',e(10));cruise.fire('pointerdown',e(11));w.release();assert.equal(w.joystick,null);assert.equal(w.input().forward,0);assert(!w.input().sprint&&!w.input().jump);assert.equal(w.holdPointers.size,0);assert(!boost.held&&!cruise.held);assert(!joy.capture.has(9));
console.log('PASS exact touch handlers / real core input: first-finger joystick ownership, separate boost+cruise multi-touch, move, stale/cancel/lost capture, map/hidden/zero-size guard.');
