// Private standalone project. Deploy as user accessing the web app, Google accounts only.
function doGet(){
 // Let Google prompt within the deployed web app. Never send coaches to the project.
 ScriptApp.requireAllScopes(ScriptApp.AuthMode.FULL);
 const html=page_();
 return HtmlService.createHtmlOutput(html).addMetaTag('viewport','width=device-width, initial-scale=1').setTitle('Team roll call')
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
 let response,result;
 const retry=action==='load'?'Reload session.':'Reload and check saved attendance before retrying.';
 try{
   response=UrlFetchApp.fetch(url,{method:'post',contentType:'application/json',payload,muteHttpExceptions:true});
 }catch(e){
   if(/permission|authoriz|external_request/i.test(String(e)))throw Error('Refresh the page and review Google permissions to connect to the attendance service.');
   throw Error('Google could not reach the attendance service. '+retry);
 }
 const status=response.getResponseCode();
 if(status!==200)throw Error('Attendance service returned HTTP '+status+'. '+retry);
 try{result=JSON.parse(response.getContentText())}
 catch(e){throw Error('Unexpected response from the attendance service. '+retry)}
 if(!result.data)throw Error(result.error||'Access denied. Check your Google account.');
 return result.data;
}
