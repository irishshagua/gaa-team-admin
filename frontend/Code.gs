// Private standalone project. Deploy as user accessing the web app, Google accounts only.
function doGet(){
 const auth=ScriptApp.getAuthorizationInfo(ScriptApp.AuthMode.FULL);
 let html;
 if(auth.getAuthorizationStatus()===ScriptApp.AuthorizationStatus.REQUIRED){
   const url=auth.getAuthorizationUrl();
   const link=url && url.startsWith('https://') ?
     '<a target="_blank" rel="noopener" href="'+url.replace(/&/g,'&amp;').replace(/"/g,'&quot;')+'">Review Google permissions</a>' :
     'Reopen the app with your coach account.';
   html='<main style="font:18px/1.5 system-ui;color:#123963;max-width:28em;margin:3em auto;padding:1em"><h2>Finish Google sign-in</h2><p>Use the account listed by your coach. Allow access to your email address and permission to connect to an external service. This lets roll call check your access and contact the attendance service.</p><p>'+link+'</p><p>Once approved, return here and refresh this page.</p></main>';
 }else html=page_();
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
