function sign_(body){
 const key=PropertiesService.getScriptProperties().getProperty('TEAM_KEY');
 if(!key||key.length<40)throw Error('Missing configuration');
 return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(body,key));
}
