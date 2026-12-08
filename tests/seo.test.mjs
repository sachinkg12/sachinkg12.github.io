import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {home,aboutPage,researchServicePage} from '../site/templates.mjs';
const data=JSON.parse(readFileSync(new URL('../content/portfolio.json',import.meta.url)));
data.assets={css:'/assets/site.css',js:'/assets/site.js'};
const schemas=html=>[...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].map(m=>JSON.parse(m[1]));

test('both portfolios and external articles identify the same person',()=>{
  const person=schemas(home(data)).find(s=>s['@type']==='Person');
  const profile=schemas(aboutPage(data)).find(s=>s['@type']==='ProfilePage');
  assert.equal(person['@id'],'https://www.guptasachinn.com/about#person');
  const {'@context':context,...identity}=person;
  assert.deepEqual(profile.mainEntity,identity);
  const works=schemas(home(data)).find(s=>s['@graph'])['@graph'];
  assert.ok(works.every(work=>work.author['@id']===person['@id']));
  assert.ok(person.sameAs.includes('https://sachinkg12.github.io/'));
  assert.ok(person.sameAs.includes(data.person.links.hackernoon));
  assert.ok(researchServicePage(data).includes('77 completed manuscript reviews'));
});

test('home and about show short mentee excerpts with dates and link to the complete collection',()=>{
  const latest=[...data.mentorship.reviews].sort((a,b)=>b.date.localeCompare(a.date)||a.id.localeCompare(b.id)).slice(0,3);
  for(const render of [home,aboutPage]){
    const html=render(data);
    assert.equal((html.match(/data-mentee-review=/g)??[]).length,3);
    for(const review of latest){
      assert.ok(html.includes(`data-mentee-review="${review.id}"`));
      assert.ok(html.includes(`datetime="${review.date}"`));
    }
    assert.ok(html.includes('Read all 20 review excerpts'));
    assert.ok(html.includes('https://www.guptasachinn.com/highlights?view=reviews'));
  }
});
