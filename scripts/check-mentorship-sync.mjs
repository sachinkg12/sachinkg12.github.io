import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const writingRoot=process.argv[2];
if(!writingRoot) throw Error('Pass the guptasachinn.com checkout path.');
const source=fs.readdirSync(path.join(writingRoot,'content/mentee-reviews'))
  .filter(name=>name.endsWith('.json'))
  .map(name=>JSON.parse(fs.readFileSync(path.join(writingRoot,'content/mentee-reviews',name),'utf8')))
  .filter(item=>!item.draft).sort((a,b)=>a.id.localeCompare(b.id));
const target=JSON.parse(fs.readFileSync(path.join(root,'content/portfolio.json'),'utf8')).mentorship.reviews;
assert.deepEqual([...target].sort((a,b)=>a.id.localeCompare(b.id)),source);
assert.equal(new Set(target.map(item=>item.quote)).size,target.length,'Repeated review excerpt');
assert.ok(target.every(item=>!item.pullQuote||item.quote.includes(item.pullQuote)));
console.log(`Verified ${target.length} matching mentee review excerpts across both sites, with no duplicates.`);
