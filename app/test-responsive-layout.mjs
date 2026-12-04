// Exercise the real resize scheduler with disposable DOM doubles, not live data.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {fitColumnWidths,minimumColumnWidth} from './column-layout.mjs';
const source=await readFile(new URL('./app.js',import.meta.url),'utf8');
const frames=[];let writes=0,layouts=0,sidebarUpdates=0,assessmentUpdates=0;
const style=()=>{
 const properties=new Map();
 const values={width:'',minWidth:'',getPropertyValue:key=>properties.get(key)||'',setProperty:(key,value)=>{writes++;properties.set(key,value);}};
 return new Proxy(values,{set(target,key,value){writes++;target[key]=value;return true;}});
};
const wrap={offsetWidth:1000,clientWidth:983,getBoundingClientRect:()=>({width:1000.5})};
const table={style:style(),parentElement:wrap};
const column=(key,width,fixed=false)=>({dataset:{column:key,width:String(width)},style:style(),hasAttribute:()=>fixed});
const columns=[column('title',365),column('company',130.5),column('star',114,true)];
const attributes={};
const handle={dataset:{resizeColumn:'company'},closest:()=>({getBoundingClientRect:()=>({width:130})}),setAttribute:(key,value)=>{attributes[key]=value;}};
let currentColumns=columns;
const context=vm.createContext({fitColumnWidths:(...args)=>{layouts++;return fitColumnWidths(...args);},minimumColumnWidth,columnWidths:{},
 $:id=>id==='colgroup'?{get children(){return currentColumns;},closest:()=>table}:id==='body'?wrap:{querySelectorAll:()=>[handle],parentElement:{scrollLeft:0}},
 syncTableScroll(){},
 requestAnimationFrame:callback=>{frames.push(callback);return frames.length;},
 updateSidebarSpace:()=>{sidebarUpdates++;},resizeAssessmentFields:()=>{assessmentUpdates++;}});
const start=source.indexOf('let columnResizeFrame=');
vm.runInContext(source.slice(start,source.indexOf('new ResizeObserver(resizeColumns)',start)),context);
context.resizeColumns();context.resizeColumns();context.resizeColumns();
assert.equal(frames.length,1);assert.equal(layouts,0,'Wait for the frame before reading geometry');
frames.shift()();assert.equal(layouts,1);assert.equal(sidebarUpdates,1);assert.equal(assessmentUpdates,1);
assert.equal(table.style.getPropertyValue('--table-width'),'983px','Fractional container width is rounded down after scrollbar space');
assert.equal(table.style.minWidth,'','The outer table stays in its viewport');assert.equal(attributes['aria-valuenow'],130);
const previousWrites=writes;
context.resizeColumns();frames.shift()();assert.equal(layouts,2);assert.equal(writes,previousWrites,'Unchanged geometry must not rewrite widths');
// Read the latest columns when the queued frame runs, after a preset/render change.
context.resizeColumns();currentColumns=[column('title',500),column('star',114,true)];
frames.shift()();assert.equal(currentColumns[1].style.width,'114px');assert.equal(table.style.getPropertyValue('--table-width'),'983px');
currentColumns=[];context.resizeColumns();frames.shift()();assert.equal(layouts,3,'An empty table needs no allocation');
console.log('PASS: table resizing coalesces, reads current columns, preserves fixed controls and avoids unchanged width writes.');
