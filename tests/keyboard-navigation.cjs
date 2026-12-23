const assert = require("node:assert/strict")
const fs = require("node:fs")
const root = __dirname + "/../herdr-app/"
const load = (name,api,exports) => {
  const code=fs.readFileSync(root+"mods/"+name+".js","utf8").replace(/^import .*$/gm,"").replace(/export (default )?/g,"")
  return Function(...Object.keys(api),code+"\nreturn {"+exports+"} ")(...Object.values(api))
}
const calls=[], state={}, notices=[]
const api={checking:()=>true,focused:()=>({pane:"main",tab:"a"}),panes:()=>[{pane:"main",tab:"a"}],
  run:(...args)=>calls.push(args),notify:n=>notices.push(n),shared:k=>state[k],setShared:(k,v)=>state[k]=v,
  ScrollHandle:{new:()=>({scroll_to_item(){}})},theme:()=>({accent:"amber"})}
const {Navigation}=load("tabs-plus/keyboard",api,"Navigation")
const cx={focus_handle:()=>({is_focused:()=>true,focus(){}}),notify(){},stop_propagation(){}}
const nav=new Navigation(cx,"Test","Test keys")
let hit
const key=(key,modifiers={})=>nav.key({key,modifiers},cx)
function render(items){
  nav.begin()
  for (const id of items) nav.add(id,()=>hit=id)
  nav.finish()
}
render(["a","b","c"]);key("up");key("enter");assert.equal(hit,"c")
key("down");key("end");render(["c","a"]);key("enter");assert.equal(hit,"c")
render(["a"]);key("enter");assert.equal(hit,"a")
key("down",{control:true});key("?");assert.equal(notices.length,1)
render([]);key("enter");key("down");key("escape");assert.equal(calls.at(-1)[0],"pane.focus")
const {regions,nextBlocked}=load("tabs-plus/main",{View:class{}},"regions,nextBlocked")
const tree={children:[{id:"sidebar",children:[{id:"spaces"},{id:"agents"}]},{id:"tabs"},{id:"panel",children:[{id:"panel-body",active:"files",children:[{id:"files",content:{mod:"files-keyboard"}}]}]}]}
assert.deepEqual(regions(tree),["pane","project-logos","agent-family","tabs-plus","files-keyboard"])
tree.children[0].hidden=tree.children[2].hidden=true
assert.deepEqual(regions(tree),["pane","tabs-plus"])
const blocked=[{address:"a",status:"blocked"},{address:"b",status:"working"},{address:"c",status:"blocked"}]
assert.equal(nextBlocked(blocked,"a").address,"c")
assert.equal(nextBlocked(blocked,"c").address,"a")
assert.equal(nextBlocked([],null),undefined)
const keys=JSON.parse(fs.readFileSync(root+"keys.json"))["layout:amber-phosphor"]
assert.equal(keys.f6,"tabs-plus.focus_next")
assert.equal(keys["shift-f6"],"tabs-plus.focus_prev")
console.log("Keyboard navigation checks passed")

// Exercise the optional, locally cloned panels without touching real terminals or Git.
if (process.argv[2]) {
  const panelApi={...api,View:class{},Navigation,VirtualListScrollHandle:{new:()=>({scroll_to_item(){}})},
    InputState:{new:()=>({on(){},focus(){},blur(){}})}}
  const panelCx={...cx,timer:{every(){}}}
  for(const name of ["changes","files"]){
    const src=fs.readFileSync(process.argv[2]+"/mods/"+name+"-keyboard/main.js","utf8")
      .replace(/^import .*$/gm,"").replace("export default class","return class")
    const Panel=Function(...Object.keys(panelApi),src)(...Object.values(panelApi))
    const panel=new Panel()
    panel.refresh=()=>{}
    panel.init(null,panelCx)
    const press=key=>panel.nav.key({key,modifiers:{}},panelCx)
    if(name==="changes"){
      let picked=0
      panel.commit=()=>assert.fail("Commit dispatched by navigation")
      panel.pick=()=>picked++
      panel.nav.add("fake.js",ctx=>panel.pick("fake.js",ctx))
      panel.nav.finish()
      press("enter")
      panel.typing=true
      press("enter")
      assert.equal(picked,1)
    }else{
      panel.nav.add("dir",null,{dir:true})
      panel.nav.add("dir/file",null,{parent:"dir"})
      panel.nav.select("dir/file")
      press("left")
      assert.equal(panel.nav.id,"dir")
    }
  }
  console.log("Panel keyboard checks passed")
}
const routerApi={...api,View:class{},layout:()=>tree,agents:()=>blocked,spaces:()=>[],focused:()=>({pane:"main",agent:"a"})}
const {Tabs}=load("tabs-plus/main",routerApi,"Tabs")
const tabs=new Tabs()
let tookFocus=0
tabs.nav={focus(){tookFocus++}}
tree.children[0].hidden=tree.children[2].hidden=false
state["keyboard.region"]=null
tabs.command("focus_next")
assert.equal(calls.at(-1)[0],"project-logos.navigate")
tabs.command("focus_prev")
assert.equal(calls.at(-1)[0],"pane.focus")
tabs.command("focus_prev")
assert.equal(calls.at(-1)[0],"files-keyboard.navigate")
tabs.command("focus_prev")
assert.equal(tookFocus,1)
tabs.command("attention")
assert.deepEqual(calls.at(-1),["agent.focus",{terminal:"c"}])
state["keyboard.return"]="original"
api.panes=()=>[{pane:"original",terminal:"t",tab:"b"},{pane:"main",tab:"a"}]
const Page=load("tabs-plus/keyboard",api,"Navigation").Navigation
const previous=new Page(cx,"Test","",{page:true})
previous.key({key:"escape",modifiers:{}},cx)
assert.deepEqual(calls.at(-1),["pane.focus",{pane:"original"}])
state["keyboard.return"]="gone"
previous.key({key:"escape",modifiers:{}},cx)
assert.equal(calls.at(-1)[0],"tab.prev")
console.log("Forward, reverse, attention and return checks passed")
