const el=id=>document.getElementById(id);
let data,picked=new Set(),dirty=false;
function busy(flag){document.querySelectorAll('button,input,select').forEach(x=>x.disabled=flag);el('retry').hidden=true}
function message(s){el('message').textContent=s}
function fail(err){if(/Access denied/.test(err.message)){data=null;dirty=false;picked.clear();for(const id of ["players","details","events","count","hint"])el(id).replaceChildren();el("search").value=""}busy(false);message(err.message||'Connection failed. Check saved marks before retrying.');el('retry').hidden=false;if(data)el('events').value=data.event.id;else{el('events').disabled=el('search').disabled=el('save').disabled=el('finish').disabled=true}}
function render(){
 const term=el('search').value.toLowerCase().trim();el('players').replaceChildren();
 for(const p of data.rows){
 if(!p.name.toLowerCase().includes(term))continue;
 const row=document.createElement('label'),name=document.createElement('span'),box=document.createElement('input'),state=document.createElement('em');
 name.textContent=p.name;box.type='checkbox';box.checked=picked.has(p.id);
 const update=()=>state.textContent=box.checked?'Present':p.mark==='Absent'?'Absent':'Unmarked';
 update();box.onchange=()=>{if(box.checked)picked.add(p.id);else picked.delete(p.id);dirty=true;update();total();message('Unsaved changes')};
 row.append(name,state,box);el('players').append(row)
 }
 if(!el('players').children.length)el('players').textContent='No matching players';
}
function total(){el('count').textContent=picked.size+' of '+data.rows.length+' present'}
function show(d,msg){
 data=d;dirty=false;picked=new Set(d.rows.filter(x=>x.mark==='Present').map(x=>x.id));
 el('events').replaceChildren(...d.events.map(e=>new Option(e.label,e.id,false,e.id===d.event.id)));
 el('details').textContent=[d.event.venue,d.event.status].filter(Boolean).join(' · ');
 el('hint').textContent=d.event.code==='Dual'?'All active players':d.event.code+' and Dual players';
 el('search').value='';total();render();busy(false);message(msg);window.scrollTo(0,0)
}
function load(id){busy(true);message('Loading…');google.script.run.withFailureHandler(fail).withSuccessHandler(d=>show(d,'Ready')).loadEvent(id)}
function save(finish){busy(true);message('Saving…');google.script.run.withFailureHandler(fail).withSuccessHandler(d=>show(d,finish?'Roll call finished':'Attendance saved')).saveEvent(data.event.id,data.version,[...picked],finish)}
el('events').onchange=e=>{if(dirty&&!confirm('Discard unsaved ticks?'))e.target.value=data.event.id;else load(e.target.value)};
el('search').oninput=render;el('save').onclick=()=>save(false);
el('finish').onclick=()=>{el('summary').textContent=data.event.label+' — '+picked.size+' present. Mark all '+(data.rows.length-picked.size)+' remaining players absent, including those outside the search results?';el('confirm').showModal()};
el('yes').onclick=()=>{el('confirm').close();save(true)};el('cancel').onclick=()=>el('confirm').close();
el('retry').onclick=()=>{if(!dirty||confirm('Discard unsaved ticks and reload?'))load(data?data.event.id:'')};
window.onbeforeunload=e=>{if(dirty){e.preventDefault();e.returnValue=''}};
load('');
