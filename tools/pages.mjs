// Only the public coach-facing address belongs in this static site.
import {mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {strict as assert} from 'node:assert';
const id = process.env.FRONTEND_DEPLOYMENT_ID;
assert(typeof id==='string' && /^AKfy[\w-]{30,180}$/.test(id),'Expected the frontend deployment ID');
const target='https://script.google.com/macros/s/'+id+'/exec';
const badge=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="192" height="192">
<rect width="128" height="128" rx="28" fill="#0746b7"/>
<path d="M25 25 Q64 12 103 25 V62 Q101 91 64 110 Q27 91 25 62Z" fill="none" stroke="white" stroke-width="6"/>
<path d="M42 60 L57 75 L87 43" stroke="#90f6dc" fill="none" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const page = direct => `<!doctype html>
<html lang="en-IE"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow"><meta name="referrer" content="no-referrer">
<meta name="theme-color" content="#062658">
<meta name="apple-mobile-web-app-title" content="GAA Roll Call">
<link rel="icon" href="${direct?'../':''}badge.svg">
<title>Celbridge GAA · Girls 2015</title>
${direct?'<meta http-equiv="refresh" content="0;url='+target+'">':''}
<style>
*{box-sizing:border-box}
body{margin:0;min-height:100vh;min-height:100svh;display:grid;place-items:center;padding:22px;background:linear-gradient(145deg,#041c44,#094cb3);color:white;font:17px/1.48 system-ui,sans-serif}
main{width:min(100%,410px)}
header{display:flex;align-items:center;gap:14px;font-weight:750;font-size:20px}
svg{width:64px;height:64px}
small{display:block;color:#b5d8ff;font-size:13px;font-weight:600;letter-spacing:.08em}
section{margin:28px 0 16px;padding:clamp(20px,6vw,32px);border-radius:22px;background:white;color:#072453;box-shadow:0 12px 40px #00102c40}
h1{font-size:clamp(30px,8vw,40px);line-height:1.12;letter-spacing:-.04em;margin:0}
p{color:#405570;margin:14px 0 26px}
a{display:flex;align-items:center;justify-content:space-between;background:#0649c2;color:white;text-decoration:none;padding:17px;border-radius:12px;font-weight:700}
a:hover{background:#053387}a:focus-visible{outline:4px solid #009279;outline-offset:4px}
footer{font-size:14px;color:#d1e6ff;text-align:center}
</style></head>
<body><main><header>${badge}<div>Celbridge GAA<small>GIRLS 2015 · 2027</small></div></header>
<section><h1>Team roll call</h1>
<p>Sign in with your approved Google account to take attendance for LGFA or Camogie.</p>
<a href="${target}" rel="noreferrer">Open attendance <span aria-hidden="true">→</span></a>
</section><footer>Coaches only · Add this page to your home screen</footer>
</main></body></html>`;
rmSync('_site',{force:true,recursive:true});
mkdirSync('_site/attendance',{recursive:true});
writeFileSync('_site/badge.svg',badge);
for(const direct of [false,true]){
  const html=page(direct);
  assert(html.includes('href="'+target+'"'));
  assert.equal(html.includes('content="0;url='+target+'"'),direct);
  writeFileSync('_site/'+(direct?'attendance/':'')+'index.html',html);
}
