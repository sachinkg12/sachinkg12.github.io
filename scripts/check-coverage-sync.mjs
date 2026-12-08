import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const writingRoot=process.argv[2];
if(!writingRoot) throw Error('Pass the guptasachinn.com checkout path.');
const target=JSON.parse(fs.readFileSync(path.join(root,'content/portfolio.json'),'utf8')).coverage;
const featured=fs.readdirSync(path.join(writingRoot,'content/coverage'))
  .filter(name=>name.endsWith('.json'))
  .map(name=>JSON.parse(fs.readFileSync(path.join(writingRoot,'content/coverage',name),'utf8')))
  .filter(item=>item.featured&&!item.draft);
assert.deepEqual([...target].sort((a,b)=>a.id.localeCompare(b.id)),featured.sort((a,b)=>a.id.localeCompare(b.id)));
console.log(`Verified ${target.length} matching featured coverage records, including source, writer, date, and description.`);
