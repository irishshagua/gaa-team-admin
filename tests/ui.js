const assert=require('node:assert/strict'),window={scrollTo(){}};
class Node {constructor(){this.value='';this.children=[]}replaceChildren(...args){this.children=args}append(...args){this.children.push(...args)}showModal(){this.open=true}close(){this.open=false}}
const nodes={},document={getElementById:id=>nodes[id]??=new Node(),createElement:()=>new Node(),querySelectorAll:()=>[]},Option=Node;
const ev={id:'E001',label:'Training',venue:'Hall',status:'Completed'};
const d={role:'Coach',event:ev,events:[ev],rows:Array.from({length:52},(_,i)=>({id:i,name:'Sample '+i,mark:'Unknown',pending:true}))};
const google={script:{run:{withFailureHandler(){return this},withSuccessHandler(f){this.f=f;return this},loadEvent(){this.f(d)},saveEvent(id,v,p,f){d.rows.forEach(x=>x.mark=p.includes(x.id)?'Present':f?'Absent':'Unknown');this.f(d)}}}};

// INSERT APP
assert.equal(nodes.players.children.length,52);
let box=nodes.players.children[0].children[2];assert(!box.disabled);box.checked=true;box.onchange();nodes.save.onclick();assert.equal(nodes.message.textContent,'Attendance saved');
nodes.search.value='Sample 50';nodes.search.oninput();assert.equal(nodes.players.children.length,1);
nodes.finish.onclick();assert(nodes.summary.textContent.includes('51 remaining'));nodes.cancel.onclick();assert(!nodes.confirm.open);assert.equal(d.rows[2].mark,'Unknown');nodes.finish.onclick();nodes.yes.onclick();assert.equal(d.rows[2].mark,'Absent');assert.equal(d.rows[0].mark,'Present');console.log('Button flow passed')
