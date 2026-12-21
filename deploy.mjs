// No external dependencies. Never log response bodies, IDs or script source.
import {readFileSync} from 'node:fs';
const env = process.env;
const component = env.COMPONENT;
const backend = component === 'backend';
const id = backend ? env.DATA_SCRIPT_ID : env.SCRIPT_ID;
const deployment = backend ? env.DATA_DEPLOYMENT_ID : env.DEPLOYMENT_ID;
function check(ok, msg) { if (!ok) throw Error(msg); }
async function json(url, options) {
  const res = await fetch(url, {...options,redirect:'error',signal:AbortSignal.timeout(30000)});
  check(res.ok, 'Google request failed with status '+res.status);
  return res.json();
}
function verifyFiles(files) {
  check(files.length === 2 && files.some(f=>f.name==='Code' && f.type==='SERVER_JS'),
    'Expected only Code.gs and appsscript.json. Review the project before replacing files.');
  const manifest = JSON.parse(files.find(f=>f.name==='appsscript' && f.type==='JSON').source);
  const code = files.find(f=>f.name==='Code').source;
  check(backend ? code.includes('function doPost(') : code.includes('function doGet('), 'Wrong project type');
  return manifest;
}
async function run() {
  check(backend || component==='frontend','Choose a component');
  check([id,deployment].every(s=>s && /^[\w-]+$/.test(s)) && env.CLIENT_ID && env.CLIENT_SECRET && env.REFRESH_TOKEN,'Missing environment secrets');
  const oauth = await json('https://oauth2.googleapis.com/token',{method:'POST',
    body:new URLSearchParams({client_id:env.CLIENT_ID,client_secret:env.CLIENT_SECRET,
      refresh_token:env.REFRESH_TOKEN,grant_type:'refresh_token'})});
  check(oauth.access_token,'Google authentication failed');
  const api = (path, method='GET', body) => json('https://script.googleapis.com/v1/projects/'+id+path,
    {method,headers:{Authorization:'Bearer '+oauth.access_token,'Content-Type':'application/json'},body:JSON.stringify(body)});
  const path = '/deployments/'+deployment;
  const live = await api(path);
  const version = live.deploymentConfig.versionNumber;
  check(Number.isInteger(version) && version>0,'Expected a versioned deployment');
  const current = (await api('/content')).files;
  verifyFiles(current);
  const previous = (await api('/content?versionNumber='+version)).files;
  const same = (a,b) => a.length===b.length && a.every(x=>b.some(y=>x.name===y.name && x.type===y.type && x.source===y.source));
  const clean = same(current,previous);
  const read = name => readFileSync('dist/'+component+'/'+name,'utf8');
  const files = [{name:'Code',type:'SERVER_JS',source:read('Code.gs')},
    {name:'appsscript',type:'JSON',source:read('appsscript.json')}];
  const expected = verifyFiles(files).webapp;
  const web = d=>d.entryPoints.find(e=>e.webApp)?.webApp;
  const cfg = web(live)?.entryPointConfig;
  const matchesId = d => web(d)?.url?.split(/[?#]/)[0].endsWith('/'+deployment+'/exec') === true;
  console.log(component+' live version '+version);
  console.log('URL contains configured deployment ID:',matchesId(live));
  console.log('Live source matches build:',same(files,previous));
  console.log('Editor matches live version:',clean);
  console.log('Editor matches build:',same(files,current));
  check(clean,'Unpublished edits detected. Review HEAD in Apps Script.');
  check(cfg && cfg.access===expected.access && cfg.executeAs===expected.executeAs,'Unexpected web app permissions');
  console.log(component+' current version '+version);
  if(env.PUBLISH!=='true') return console.log('Preflight only. No changes written.');
  check(!backend || env.DATA_CONFIGURED==='true','Confirm SPREADSHEET_ID in backend properties first');
  if(same(files,current)) return console.log('Already current');
  await api('/content','PUT',{files});
  const description = 'GitHub '+env.GITHUB_SHA;
  const next = (await api('/versions','POST',{description})).versionNumber;
  check(Number.isInteger(next) && next>version,'Version not created');
  check(same(files,(await api('/content?versionNumber='+next)).files),'Verify new source in editor before publishing');
  check((await api(path)).deploymentConfig.versionNumber===version,'Deployment changed during build');
  await api(path,'PUT',{deploymentConfig:{...live.deploymentConfig,versionNumber:next,description}});
  let updated = await api(path);
  const versionOK = () => updated.deploymentConfig.versionNumber===next;
  const urlOK = () => Boolean(web(live)?.url) && web(updated)?.url===web(live).url;
  if (!versionOK() || !urlOK()) {
    await new Promise(resolve=>setTimeout(resolve,3000));
    updated = await api(path); // Read only. Never repeat the write.
  }
  console.log('Expected version',next,'observed',updated.deploymentConfig.versionNumber);
  console.log('URL unchanged:',urlOK(),'matches deployment ID:',matchesId(updated));
  check(versionOK(),'Live version differs from requested version');
  check(urlOK(),'Web app URL changed or missing');
  console.log('Verified deployment version '+next+' with the existing URL');
}
await run().catch(err=>{
  console.error(err.constructor===Error ? err.message : 'Deployment interrupted. Check Apps Script before retrying.');
  process.exitCode=1;
});
