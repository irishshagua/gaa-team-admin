import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

console.log("Simulated releases only. Google requests are mocked.");
for (const component of ['frontend','backend']) {
  const backend = component==='backend';
  const manifest = JSON.parse(readFileSync(component+'/appsscript.json','utf8'));
  for (const publish of ['false','true']) {
    Object.assign(process.env,{COMPONENT:component, PUBLISH:publish, CLIENT_ID:'mock',CLIENT_SECRET:'mock',
      REFRESH_TOKEN:'mock',SCRIPT_ID:'sample',DEPLOYMENT_ID:'test',DATA_SCRIPT_ID:'sample',
      DATA_DEPLOYMENT_ID:'test',DATA_CONFIGURED:'true',GITHUB_SHA:'local'});
    let version=1, files, writes=0;
    const old = [{name:'Code',type:'SERVER_JS',source:backend?'function doPost(){}':'function doGet(){}'},
      {name:'appsscript',type:'JSON',source:JSON.stringify(manifest)}];
    globalThis.fetch = async (url,{method,body})=>{
      const reply = data=>({ok:true,json:async()=>data});
      if(url==='https://oauth2.googleapis.com/token')return reply({access_token:'mock'});
      if(method!=='GET')writes++;
      if(url.endsWith('/deployments/test')){
        if(method==='PUT')version=JSON.parse(body).deploymentConfig.versionNumber;
        return reply({deploymentConfig:{versionNumber:version},entryPoints:[{webApp:{url:'test',entryPointConfig:manifest.webapp}}]});
      }
      if(url.endsWith('/versions'))return reply({versionNumber:2});
      if(method==='PUT') files=JSON.parse(body).files;
      return reply({files:files||old});
    };
    await import('../deploy.mjs?'+component+publish);
    assert.equal(writes,publish==='true'?3:0);
    assert.equal(version,publish==='true'?2:1);
  }
}
