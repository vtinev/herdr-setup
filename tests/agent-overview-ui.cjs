const assert=require("node:assert/strict")
const path=__dirname+"/../herdr-app/mods/agent-overview/"
const model=require(path+"model.js")
const code=require('node:fs').readFileSync(path+'main.js','utf8').replace(/^import .*$/gm,'').replace('export default ','')
const calls=[]
let ids,visible,current
function el(){
 let id
 const e=new Proxy({},{get:(_,key)=>(a,b)=>{
   if(key==='when' && a)b(e)
   if(key==='id'){id=a;ids.set(a,null)}
   if(key==='child' && typeof a==='string')visible.push(a)
   if(key==='on_click')ids.set(id,a)
   return e
 }})
 return e
}
const input=[{address:'parent',pane:'p',title:'Session',program:{name:'Codex'},status:'idle'}, {address:'b',pane:'q',title:'Other',status:'working'}]
const api={...model,View:class{},agents:()=>input,terminals:()=>[{parent:'parent',address:'child',state:'live',status:'blocked',title:'Review'}],panes:()=>[],checking:()=>true,theme:()=>({}),shared:()=>null,div:el,svg:el,h_flex:el,v_flex:el,run:(cmd,args)=>calls.push([cmd,args])}
const V=Function(...Object.keys(api),code+';return Overview')(...Object.values(api))
const view=new V();view.init()
function render(){ids=new Map();visible=[];view.render()}
function click(key){assert(ids.get(key),key);ids.get(key)({},{notify(){}});render()}
for(const w of [375,850,1320]){
 view.width=w;render();click('filter-blocked')
 assert(visible.includes('Review')&&!visible.includes('Other'))
 click('sub-child');assert.deepEqual(calls.pop(),['terminal.peek',{terminal:'child'}])
 click('fold-parent');assert(!visible.includes('Review'))
 click('fold-parent');click('go-parent');assert.deepEqual(calls.pop(),['pane.focus',{pane:'p'}])
 click('filter-working');assert(visible.includes('Other')&&!visible.includes('Session'))
 click('filter-all');assert(visible.includes('Review')&&visible.includes('Other'))
 click('filter-done');assert(visible.includes('No agents match this filter.'))
 click('filter-all')
}
console.log("Passed view interactions at all 3 widths")
