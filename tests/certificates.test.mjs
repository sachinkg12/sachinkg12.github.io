import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {paperRow, shell} from '../site/templates.mjs';

const data=JSON.parse(fs.readFileSync(new URL('../content/portfolio.json',import.meta.url),'utf8'));
const papers=new Map(data.papers.map(p=>[p.id,p]));

test('certificates sit beside the paper action and retain their actual document type',()=>{
  for(const id of ['agenttrustci','toolcontractgate']) {
    const paper=papers.get(id), html=paperRow(paper);
    assert.equal(paper.certificates[0].kind,'acceptance');
    assert.ok(html.indexOf('Read manuscript')<html.indexOf('Certificate of acceptance'));
    assert.ok(html.includes('aria-haspopup="dialog"'));
    assert.ok(html.includes(paper.certificates[0].image));
  }
  const heap=papers.get('heaplens');
  assert.equal(heap.certificates[0].kind,'attendance');
  assert.match(paperRow(heap),/Certificate of attendance/);
  assert.doesNotMatch(paperRow(heap),/Certificate of presentation/);
  assert.match(heap.certificates[0].image,/attendance-redacted\.png$/);
  assert.match(paperRow({...heap,certificates:[{...heap.certificates[0],kind:'presentation'}]}),/Certificate of presentation/);
  assert.ok(!paperRow(papers.get('heaplens-icse-seip-2027')).includes('data-certificate'));
});

test('a shared native dialog works for repeated and compact paper actions without duplicate modal IDs',()=>{
  const d={...data,assets:{css:'/assets/site.css',js:'/assets/site.js'}};
  const html=shell({title:'Research',description:'Papers',d,body:[...papers.values()].map(p=>paperRow(p)).join('')});
  assert.equal((html.match(/id="certificate-dialog"/g)||[]).length,1);
  assert.match(html,/aria-labelledby="certificate-title"/);
  assert.match(html,/data-certificate-close autofocus/);
  assert.doesNotMatch(html,/data-certificate-pdf|certificate-footer/);
  assert.match(paperRow(papers.get('agenttrustci'),{compact:true}),/data-certificate/);
  for(const paper of papers.values()) for(const certificate of paper.certificates??[]) {
    for(const path of [certificate.image]) assert.ok(fs.existsSync(new URL('..'+path,import.meta.url)),path);
  }
});
