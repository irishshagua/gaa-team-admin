const assert=require('node:assert/strict');
let required=true;
const ScriptApp={AuthMode:{FULL:1},AuthorizationStatus:{REQUIRED:1},
 getAuthorizationInfo:()=>({getAuthorizationStatus:()=>Number(required),
 getAuthorizationUrl:()=> 'https://accounts.google.com/?a=1&b=2'})};
const HtmlService={createHtmlOutput:html=>({addMetaTag(){return this},setTitle(){return html}})};
assert.match(doGet(),/Review Google permissions/);
assert.match(doGet(),/a=1&amp;b=2/);
assert.doesNotMatch(doGet(),/Find a player/);
required=false;
assert.match(doGet(),/Find a player/);
const user=()=>({getEmail:()=>'sample@example.invalid'});
const Session={getActiveUser:user,getEffectiveUser:user};
const PropertiesService={getScriptProperties:()=>({getProperty:k=>k==='TEAM_URL'?'https://script.google.com/macros/s/test/exec':'x'.repeat(44)})};
const Utilities={getUuid:()=>1,base64EncodeWebSafe:()=>'',computeHmacSha256Signature:()=>[]};
let status=200,body='{"data":{"ok":true}}';
const UrlFetchApp={fetch:()=>({getResponseCode:()=>status,getContentText:()=>body})};
assert.equal(loadEvent('').ok,true);
body='{"error":"Access denied"}';
assert.throws(()=>loadEvent(''),/Access denied/);
body='<html>';
assert.throws(()=>loadEvent(''),/Unexpected response/);
status=503;
assert.throws(()=>saveEvent('',1,[],false),/503.*check saved attendance/);
UrlFetchApp.fetch=()=>{throw Error('Missing permission')};
assert.throws(()=>loadEvent(''),/review Google permissions/);
console.log('Consent and service error tests passed');
