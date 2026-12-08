import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {home,speakingPage} from '../site/templates.mjs';
const data=JSON.parse(readFileSync(new URL('../content/portfolio.json',import.meta.url)));
data.assets={css:'/assets/site.css',js:'/assets/site.js'};

test('home and speaking credit the SCIS conference report to Zee News and its writer',()=>{
  const item=data.coverage.find(item=>item.id==='zee-news-scis-2026');
  for(const render of [home,speakingPage]){
    const html=render(data);
    assert.equal((html.match(/data-featured-coverage="zee-news-scis-2026"/g)??[]).length,1);
    assert.ok(html.includes(`href="${item.href}"`));
    assert.ok(html.includes('Report by Priyanka Gupta'));
    assert.ok(html.includes('Sachin Gupta of eBay among the keynote speakers'));
    assert.ok(html.includes('datetime="2026-11-25"'));
    assert.ok(html.includes('Official keynote record'));
  }
});
