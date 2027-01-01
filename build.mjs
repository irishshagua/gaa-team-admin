import {readFileSync as read, writeFileSync, mkdirSync, rmSync} from 'node:fs';
import {createRequire} from 'node:module';
import {Script} from 'node:vm';
const require = createRequire(import.meta.url);
const file = path => read(path, 'utf8');
const app = file('frontend/app.js');
const html = file('frontend/index.html')
  .replace('{{style}}', () => file('frontend/style.css'))
  .replace('{{script}}', () => app);
const run = source => new Function('require', source)(require);

rmSync('dist', {recursive:true, force:true});
for (const side of ['backend','frontend']) {
  const manifest = file(side+'/appsscript.json');
  JSON.parse(manifest);
  let code = file(side+'/Code.gs') + '\n' + file('sign.gs');
  if (side === 'frontend') code += 'function page_(){return '+JSON.stringify(html)+'}\n';
  new Script(code);
  if (side === 'backend') run(code + '\n' + file('tests/backend.js'));
  else {
    run(code + '\n' + file('tests/permissions.js'));
    run(file('tests/ui.js').replace('// INSERT APP', () => app));
  }
  mkdirSync('dist/'+side, {recursive:true});
  writeFileSync('dist/'+side+'/Code.gs',code);
  writeFileSync('dist/'+side+'/appsscript.json',manifest);
}
