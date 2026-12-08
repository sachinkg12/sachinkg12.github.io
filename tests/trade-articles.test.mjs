import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {home, researchPage} from '../site/templates.mjs';
const data = JSON.parse(readFileSync(new URL('../content/portfolio.json', import.meta.url)));
data.assets = {css:'/assets/site.css',js:'/assets/site.js'};

test('trade articles remain separate from papers and appear with author, date, summary, and original links', () => {
  assert.equal(data.tradeArticles.length, 2);
  assert.equal(new Set(data.tradeArticles.map(a=>a.url)).size, data.tradeArticles.length);
  for (const render of [home,researchPage]) {
    const html = render(data);
    assert.equal((html.match(/data-trade-article=/g) ?? []).length, data.tradeArticles.length);
    assert.ok(html.includes('<strong>2</strong><span>Trade articles</span>'));
    for (const article of data.tradeArticles) {
      assert.ok(html.includes(`href="${article.url}"`));
      assert.ok(html.includes(article.description));
      assert.ok(html.includes(`datetime="${article.date}"`));
      assert.ok(html.includes('By Sachin Gupta'));
      assert.ok(!data.papers.some(p=>p.id===article.id || p.url===article.url));
    }
    const scripts = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].map(m=>JSON.parse(m[1]));
    const person = scripts.find(node=>node['@type']==='Person');
    assert.ok(person.sameAs.includes(data.person.links.hackernoon));
    const works = scripts.find(node=>node['@graph'])['@graph'];
    assert.ok(works.every(a=>a['@type']==='Article' && a.author.name==='Sachin Gupta' && a.publisher.name==='HackerNoon'));
  }
});
