// Private standalone project. Deploy as user accessing the web app, Google accounts only.
function doGet(){
 return HtmlService.createHtmlOutput(page_()).addMetaTag('viewport','width=device-width, initial-scale=1').setTitle('Team roll call')
}
function loadEvent(id){return send_('load',[id])}
function saveEvent(id,v,players,finish){return send_('save',[id,v,players,finish])}
function send_(action,args){
 const email=Session.getActiveUser().getEmail().trim().toLowerCase();
 if(!email||email!==Session.getEffectiveUser().getEmail().toLowerCase())throw Error('Check Google sign-in.');
 const url=PropertiesService.getScriptProperties().getProperty('TEAM_URL');
 if(!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url))throw Error('Check TEAM_URL');
 const body=JSON.stringify({email,action,args,time:Date.now(),nonce:Utilities.getUuid()});
 const payload=JSON.stringify({body,mac:sign_(body)});
 let result;
 try{
 result=JSON.parse(UrlFetchApp.fetch(url,{method:'post',contentType:'application/json',payload,muteHttpExceptions:true}).getContentText())
 }catch(e){throw Error('Connection failed. Reload to check attendance.')}
 if(!result.data)throw Error(result.error||'Access denied. Check your Google account.');
 return result.data;
}
