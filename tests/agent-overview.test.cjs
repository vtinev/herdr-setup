const assert = require('node:assert/strict')
const {buildForest,filterRoots,columns}=require('../herdr-app/mods/agent-overview/model.js')
const now=Date.now(), agents=['t1','t2'].map(address=>({address,pane:address,space_name:'work',status:'idle',title:'Long '.repeat(60)}))
const panes=agents.map(a=>({pane:a.pane,cwd:'/home/u/Projects/App/src'}))
const terms=[{address:'t2',parent:'t1',state:'live',status:'idle'},{address:'x',parent:'x',state:'live'},{address:'end',parent:'t1',state:'dead'}]
const events=[{id:'p',address:'t2',activity:[{at:now,title:'Reading'}]},...Array.from({length:20},(_,i)=>({id:'s'+i,parentId:'p',status:i?'working':'blocked',at:now}))]
const f=buildForest(agents,terms,panes,[...events,events[1],{id:'lost',parentId:'missing',at:now,status:'working'}],now)
assert.equal(f.roots.length,1)
assert.equal(f.roots[0].project,'App')
assert.equal(f.roots[0].children[0].children.length,20)
assert.equal(f.roots[0].activity.length,0)
assert.equal(f.roots[0].children[0].activity.length,1)
assert.equal(filterRoots(f.roots,'blocked').length,1)
assert.equal(filterRoots(f.roots,'working').length,1)
assert.equal(f.unlinked.length,1)
assert.equal(buildForest([],[],[],[],now).roots.length,0)
assert.equal(buildForest(agents,[],panes,[{id:'old',parentId:'p',at:1,status:'working'}],now).unlinked.length,0)
assert.equal(buildForest(agents,[...terms,{address:'t1',parent:'t2',state:'live'}],panes,[],now).roots.length,1)
assert.deepEqual([380,850,1300].map(columns),[1,2,3])
const files=require("node:fs"),root=__dirname+"/../herdr-app/mods/"
for(const [file,fn,args] of [["agent-family","openOverview",[]],["tools-menu","openOrFocusModTab",["agent-overview","Agent Overview"]]]){
 const src=files.readFileSync(root+file+"/main.js","utf8")
 const start=src.indexOf("function "+fn+"(")
 const make=Function("spaces","panes","run","return "+src.slice(start,src.indexOf("\n}",start)+2))
 const opened=[],calls=[]
 const open=make(()=>[{active:true,tabs:[{id:2}]}],()=>opened,(cmd,args)=>{calls.push(cmd);opened.push({mod:args.mod,tab:2,pane:"found"})})
 open(...args); open(...args)
 assert.deepEqual(calls,["tab.new","pane.focus"])
}
const codex={...agents[0],title:'⠸ My task | App',pane_name:'Renamed',program:{key:'codex'}}
const ev={provider:'codex',id:'thread',name:'My task',cwd:panes[0].cwd,activity:[{at:now,title:'Tool call'}]}
const check=(aa,ee)=>buildForest(aa,[],panes,ee,now).roots[0].activity.length
assert.equal(check([codex],[ev]),1)
assert.equal(check([codex],[ev,{...ev,id:'other'}]),0)
assert.equal(check([codex,{...codex,address:'t3'}],[ev]),0)
assert.equal(check([{...codex,address:'remote/t1'}],[ev]),0)
assert.equal(check([{...codex,title:'Different',pane_name:'My task'}],[ev]),0)
