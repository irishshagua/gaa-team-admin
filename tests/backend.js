const assert=require('node:assert/strict');
const slots=['E001','E002','E003'],ids=['P003','P001','P002'],vals=[['Absent','Present',''],['','',''],['','','']];
const people=['LGFA','Camogie','Dual'].map((interest,i)=>[ids[i],'Sample '+i,interest]);
const events=slots.map((s,i)=>[s,new Date(2027,0,i+1),['Dual','LGFA','Camogie'][i],'Match','Home','Planned','','U13','Visitors']);
const mock={getSheetByName:n=>({getRange:(a,c)=>({getSheet:()=>({getSheetId:()=>30}),getRow:()=>4,getColumn:()=>c,getFormulas:()=>[],getValues:()=>n==='Events'?events:n==='Players'?people:a==='C2:CX2'?[slots]:a==='A4:A103'?ids.map(x=>[x]):vals[c-3].map(x=>[x]),setValues:v=>vals[c-3]=v.flat()})}),getSpreadsheetTimeZone:()=>''};
book_=()=>mock; const Utilities={formatDate:d=>String(d),base64EncodeWebSafe:x=>x,computeDigest:(_,x)=>x,DigestAlgorithm:{},Charset:{}},LockService={getScriptLock:()=>({tryLock:()=>true,releaseLock(){}})},SpreadsheetApp={flush(){}};

let enabled=true,audit=[],label='Coach';
const old=mock.getSheetByName;
mock.getSheetByName=n=>n==='Coaches'?{getRange:()=>({getValues:()=>[['coach@example.invalid',label,enabled]]})}:n==='Attendance Audit'?{getSheetId:()=>777,getRange:()=>({getValue:()=>'Time (UTC)'})}:old(n);
mock.getOwner=()=>({getEmail:()=>'admin@example.invalid'});mock.getId=()=>1;
readMarks_=r=>r.getValues().flat();
const Sheets={Spreadsheets:{batchUpdate:({requests})=>{assert.equal(requests.length-1,requests.at(-1).appendCells.rows.length);audit.push(...requests.pop().appendCells.rows);for(const {updateCells:{start,rows}} of requests)vals[start.columnIndex-2][start.rowIndex-3]=rows[0].values[0].userEnteredValue.stringValue}}};
const loadEvent=load_,saveEvent=(...args)=>save_(...args,'coach@example.invalid','Coach');
assert.equal(role_('admin@example.invalid'),'Admin');assert.throws(()=>role_('stranger@example.invalid'));
let x=loadEvent('');assert.equal(x.event.id,'E003');assert.equal(x.rows.length,2);
assert.equal(loadEvent('E002').rows.length,2);assert.equal(loadEvent('E001').rows.length,3);
assert.deepEqual(x.rows.map(r=>r.id),['P001','P002']);
assert.deepEqual(loadEvent('E002').rows.map(r=>r.id),['P003','P002']);
people[2].push(true,false);
assert.equal(loadEvent('E003').version,x.version);
people[2][2]='Inactive';
assert.equal(loadEvent('E001').rows.length,2);
assert.throws(()=>saveEvent('E003',x.version,[],true));
assert.deepEqual(vals[2],['','','']);
people[2][2]='Dual';
let y=saveEvent('E003',x.version,['P001'],false);assert.deepEqual(vals[2],['','Present','']);
assert.throws(()=>saveEvent('E003',x.version,[],true));assert.throws(()=>saveEvent('E003',y.version,['P003'],true));
let z=saveEvent('E003',y.version,['P002'],true);assert.deepEqual(vals[2],['','Absent','Present']);assert.deepEqual(vals[0],['Absent','Present','']);
people.reverse();saveEvent('E003',z.version,['P001','P002'],false);assert.deepEqual(vals[2],['','Present','Present']);
events[2][5]='Cancelled';assert.equal(loadEvent('').event.id,'E002');
console.log('Server tests passed')

assert.equal(audit.length,4);assert.equal(audit[0].values[1].userEnteredValue.stringValue,'coach@example.invalid');
events[1][5]='Completed';let d2=load_('E002');const marked=saveEvent('E002',d2.version,['P003'],false);
assert.equal(vals[1][0],'Present');
saveEvent('E002',marked.version,['P003'],true);
assert.equal(vals[1][2],'Absent');
for (label of ['', 'Coach','Admin']) assert.equal(role_('coach@example.invalid'),'Coach');
const beforeRevocation=audit.length;
enabled=false;assert.throws(()=>role_('coach@example.invalid'));assert.throws(()=>saveEvent('E001',load_('E001').version,[],true));assert.equal(audit.length,beforeRevocation);
const PropertiesService={getScriptProperties:()=>({getProperty:()=>'a'.repeat(64)})};
Utilities.computeHmacSha256Signature=(body,key)=>require('crypto').createHmac('sha256',key).update(body).digest('base64');
const body=JSON.stringify({time:Date.now(),email:'admin@example.invalid',action:'load'});
verify_(JSON.stringify({body,mac:sign_(body)}));assert.throws(()=>verify_(JSON.stringify({body,mac:'invalid'})));console.log('Roles, revocation, audit, signature passed')
