import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const writingRoot = process.argv[2];
if (!writingRoot) throw Error('Pass the guptasachinn.com checkout path.');
const matter = createRequire(path.resolve(writingRoot, 'package.json'))('gray-matter');
const data = JSON.parse(fs.readFileSync(path.join(root, 'content/portfolio.json'), 'utf8'));
const articles = fs.readdirSync(path.join(writingRoot, 'content/activity')).filter(name => /\.mdx?$/.test(name))
  .map(name => matter(fs.readFileSync(path.join(writingRoot, 'content/activity', name), 'utf8')).data)
  .filter(item => item.type === 'writing' && item.externalPublication?.kind === 'trade-article' && !item.upcoming && item.date <= data.updated);
assert.equal(articles.length, data.tradeArticles.length, 'Trade article totals differ');
for (const article of data.tradeArticles) {
  const entry = articles.find(item => item.slug === article.id);
  assert.ok(entry, 'Missing writing-site article: ' + article.id);
  for (const [field, value] of Object.entries({title:entry.title,date:entry.date,url:entry.href,description:entry.description,publisher:entry.externalPublication.publisher})) {
    assert.equal(article[field], value, `${article.id}: different ${field}`);
  }
  assert.equal(article.author, 'Sachin Gupta');
  assert.equal(entry.externalPublication.authorUrl, data.person.links.hackernoon);
}
console.log(`Verified ${articles.length} trade articles: matching titles, dates, authors, publishers, summaries, and original URLs across both sites.`);
