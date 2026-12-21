// Private standalone project. Enable advanced Google Sheets v4 service.
function book_(){return SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID'))}
function setup(){
 const b=book_();
 if(Session.getActiveUser().getEmail()!==b.getOwner().getEmail())throw Error('Owner only');
 Sheets.Spreadsheets.get(b.getId(),{fields:'spreadsheetId'});
 const p=PropertiesService.getScriptProperties();
 if(!p.getProperty('TEAM_KEY'))p.setProperty('TEAM_KEY',Utilities.getUuid()+Utilities.getUuid());
}
function check_(ok,msg){if(!ok)throw new Error(msg)}
function role_(email){
 const b=book_();
 if(email && email===b.getOwner().getEmail().toLowerCase())return 'Admin';
 const list=b.getSheetByName('Coaches').getRange('A2:C101').getValues().filter(r=>String(r[0]).trim().toLowerCase()===email);
 check_(email && list.length===1 && list[0][2]===true && ['Coach','Admin'].includes(list[0][1]),'Access denied');
 return list[0][1];
}
function verify_(raw){
 check_(raw.length<12000,'Denied');
 const {body,mac}=JSON.parse(raw);
 check_(typeof body==='string' && typeof mac==='string' && mac===sign_(body),'Denied');
 const q=JSON.parse(body);
 check_(Math.abs(Date.now()-q.time)<60000 && typeof q.email==='string' && q.email.includes('@') && ['load','save'].includes(q.action),'Denied');
 return q;
}
function doPost(e){
 let out={error:'Access denied. Check your Google account.'};
 try{
 const q=verify_(e.postData.contents);
 const lock=LockService.getScriptLock();
 if(!lock.tryLock(12000))return reply_({error:'Busy. Reload to check attendance.'});
 try{
 const cache=CacheService.getScriptCache();
 check_(!cache.get(q.nonce),'Denied');
 cache.put(q.nonce,'1',150);
 const role=role_(q.email);
 out.error='Reload to check attendance. Ask the administrator if this continues.';
 const [id,v,players,finish]=q.args;
 const data=q.action==='load'?load_(id):save_(id,v,players,finish,q.email,role);
 data.role=role;
 out={data};
 }finally{lock.releaseLock()}
 }catch(err){
 if(/^Records changed|^Attendance changed|^Completed events|^Event unavailable/.test(err.message))out.error=err.message;
 }
 return reply_(out)
}
function reply_(obj){return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON)}
function commit_(range,marks,next,ids,event,email,role,finish){
 const b=book_(),requests=[],rows=[],time=new Date().toISOString();
 const row=values=>({values:values.map(stringValue=>({userEnteredValue:{stringValue:String(stringValue)}}))});
 next.forEach((v,i)=>{
 if(marks[i]===v)return;
 requests.push({updateCells:{start:{sheetId:range.getSheet().getSheetId(),rowIndex:range.getRow()-1+i,columnIndex:range.getColumn()-1},rows:[row([v])],fields:'userEnteredValue'}});
 rows.push(row([time,email,role,finish?'Finish':'Save',event.label,ids[i],marks[i]||'Unmarked',v]));
 });
 if(!rows.length)return;
 const audit=b.getSheetByName('Attendance Audit');
 check_(audit && audit.getRange('A1').getValue()==='Time (UTC)','Check audit');
 requests.push({appendCells:{sheetId:audit.getSheetId(),rows,fields:'userEnteredValue'}});
 check_(role_(email)===role,'Denied');
 Sheets.Spreadsheets.batchUpdate({requests},b.getId());
}
function events_(b){
  const events=b.getSheetByName('Events').getRange('A2:I101').getValues()
    .map(([id,date,code,type,venue,status,notes,format,opposition],index)=>({id,date,code,type,venue,status,format,opposition,index}))
    .filter(x=>x.date instanceof Date && x.status!=='Cancelled' && ['Dual','LGFA','Camogie'].includes(x.code))
    .sort((a,b)=>b.date-a.date || b.index-a.index);
  check_(events.length,'Add a dated event with a code in Events first.');
  check_(new Set(events.map(x=>x.id)).size===events.length,'Duplicate event. Check Events.');
  const tz=b.getSpreadsheetTimeZone();
  return events.map(x=>({id:x.id,code:x.code,label:[Utilities.formatDate(x.date,tz,'EEE d MMM yyyy'),x.code,x.type,x.format,x.opposition].filter(Boolean).join(' · '),venue:String(x.venue),status:String(x.status)}))
}
function snapshot_(id){
  const b=book_(),events=events_(b),e=id?events.find(x=>x.id===id):events[0];
  check_(e,'Event unavailable. Reload.');
  const m=b.getSheetByName('Mobile Attendance'), slots=m.getRange('C2:CX2').getValues()[0];
  const col=slots.indexOf(e.id)+3;
  check_(col>=3 && slots.lastIndexOf(e.id)===col-3,'Check event slots.');
  const ids=m.getRange('A4:A103').getValues().flat(),range=m.getRange(4,col,100,1);
  check_(!range.getFormulas().flat().some(Boolean),'Attendance column contains formulas.');
  const marks=readMarks_(range), code=e.code;
  const people=b.getSheetByName('Players').getRange('A2:J101').getValues().filter(r=>r[0]&&r[1]);
  check_(new Set(people.map(r=>r[0])).size===people.length,'Duplicate player ID.');
  const rows=[];
  for(const r of people){
    const pending=v=>!v||v==='Pending review';
    const inCode=(v,interest)=>v==='Active'||(pending(v)&&[interest,'Both'].includes(r[2]));
    const f=code!=='Camogie'&&inCode(r[8],'Football Only'),c=code!=='LGFA'&&inCode(r[9],'Camogie Only');
    if(!f&&!c)continue;
    const i=ids.indexOf(r[0]);
    check_(i>=0 && ids.lastIndexOf(r[0])===i,'Missing or duplicate player slot.');
    check_(['','Unknown','Absent','Present'].includes(marks[i]),'Unexpected mark. Check the attendance grid.');
    rows.push({id:r[0],name:String(r[1]),mark:marks[i]||'Unknown',pending:(f&&pending(r[8]))||(c&&pending(r[9]))});
  }
  rows.sort((a,b)=>a.name.localeCompare(b.name));
  check_(rows.length,'No eligible players. Check participation.');
  const version=Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,JSON.stringify([e,rows,ids,col,marks]),Utilities.Charset.UTF_8));
  return {data:{events,event:e,rows,version},ids,marks,range};
}
function load_(id){return snapshot_(id).data}
function save_(id,version,present,finish,email,role){
  const {data,range,marks,ids}=snapshot_(id);
    check_(role==='Admin'||data.event.status!=='Completed','Completed events require an admin.');
    check_(id===data.event.id && version===data.version,'Records changed. Reload and review before saving.');
    check_(Array.isArray(present)&&typeof finish==='boolean','Invalid submission.');
    const picked=new Set(present);
    check_(picked.size===present.length && present.every(x=>data.rows.some(r=>r.id===x)),'Check the roster.');
    const next=marks.slice();
    for(const p of data.rows){
      const i=ids.indexOf(p.id);
      next[i]=picked.has(p.id)?'Present':finish?'Absent':marks[i]==='Present'?'Unknown':marks[i];
    }
    check_(JSON.stringify(readMarks_(range))===JSON.stringify(marks),'Attendance changed. Reload.');
    commit_(range,marks,next,ids,data.event,email,role,finish);
    SpreadsheetApp.flush();
    const refreshed=snapshot_(id);
    check_(JSON.stringify(refreshed.marks)===JSON.stringify(next),'Check saved marks.');
    return refreshed.data;
}

function readMarks_(range){
 const rows=Sheets.Spreadsheets.Values.get(book_().getId(),"'Mobile Attendance'!"+range.getA1Notation(),{valueRenderOption:'UNFORMATTED_VALUE'}).values||[];
 return Array.from({length:range.getNumRows()},(_,i)=>rows[i]&&rows[i].length?rows[i][0]:'');
}
