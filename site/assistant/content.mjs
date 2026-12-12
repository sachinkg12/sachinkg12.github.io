import {serviceSummary} from '../service.mjs';

/** Build only from fields intended for readers, never serialize source tracking metadata. */
export function buildPortfolioKnowledge(d, config, adapters = portfolioAdapters) {
  const records = adapters.flatMap(adapter => adapter(d));
  if (new Set(records.map(r => r.id)).size !== records.length) throw Error('Duplicate assistant record ID');
  for (const r of records) {
    if (!r.id || !r.title || !r.text || !safeLink(r.href)) throw Error(`Invalid assistant record: ${r.id}`);
  }
  return {version: 1, updated: d.updated, config, records};
}
export function safeLink(value) {
  if (typeof value !== 'string') return false;
  if (/^\/(?!\/)/.test(value) && !/[\\\u0000-\u001f]/.test(value)) return true;
  try { return new URL(value).protocol === 'https:'; } catch { return false; }
}
const record = (id, title, text, href, keywords = [], category = '') => ({id, title, text, href, keywords, category});
const published = d => d.papers.filter(p => p.status === 'Published');
const accepted = d => d.papers.filter(p => p.status === 'Accepted');

export const portfolioAdapters = [
  d => [record('person', 'Meet Sachin Gupta', d.person.shortBio, '/about/', ['who is sachin', 'about sachin', 'tell me about yourself', 'biography', 'background', 'profile'], 'profile'),
    record('career', 'Engineering experience', d.career.map(c => `${c.period}: ${c.role} at ${c.org}. ${c.description}`).join('\n\n'), '/about/', ['career', 'experience', 'ebay', 'tcs', 'walgreens'], 'career'),
    record('contact', 'Connect with Sachin', 'For professional conversations and collaboration, connect with Sachin on LinkedIn. This guide does not send messages or book meetings.', d.person.links.linkedin, ['contact', 'collaborate', 'collaboration', 'hire', 'connect', 'linkedin'], 'contact')],
  d => [record('papers-overview', 'Research papers', `This portfolio lists ${published(d).length + accepted(d).length} accepted or published papers: ${published(d).length} published and ${accepted(d).length} accepted. ${d.papers.filter(p => p.status === 'Preprint').length} separate preprint is listed separately. Acceptance does not mean proceedings publication is complete.`, '/research/', ['papers', 'publication', 'count', 'total'], 'papers'),
    record('accepted-overview', 'Accepted papers', `${accepted(d).length} papers are accepted and awaiting proceedings publication:\n\n${accepted(d).map(p => `${p.short || p.title} — ${p.venue}.`).join('\n')}`, '/research/?status=accepted', ['accepted papers', 'acceptance', 'new papers'], 'papers'),
    record('published-overview', 'Published papers', `${published(d).length} papers are published in the portfolio. Each entry retains its actual conference, workshop, or tool-demonstration track. Open the research collection for the publisher records.`, '/research/?status=published', ['published papers', 'proceedings'], 'papers'),
    ...d.papers.map(p => record(`paper-${p.id}`, p.title, `${p.authors}. ${p.venue} (${p.year}). Status: ${p.status}. ${p.summary || ''}`, `/research/#paper-${p.id}`, [p.short || '', p.venue, 'paper'], 'papers'))],
  d => d.projects.map(p => record(`project-${p.slug}`, p.name, `${p.summary} ${p.description} ${p.approach || ''}`, `/projects/${p.slug}/`, [p.name, ...(p.tags || []), ...(p.stack || []), 'project', 'tool', 'software'], 'projects')),
  d => [record('talks-overview', 'Talks and keynote', `This site's speaking collection lists ${d.talks.length} talks, including ${d.talks.find(t => t.kind === 'keynote')?.event || 'conference appearances'}. It includes available recordings, slides, and conference links.`, '/speaking/', ['talks', 'speaking', 'presentation', 'speaker', 'invite', 'AI', 'agents', 'backend'], 'talks'),
    ...d.talks.map(t => record(`talk-${t.id}`, t.title, `${t.event}. ${t.dateLabel || t.date || ''}. ${t.status ? `Status: ${t.status}. ` : ''}${t.description || ''}`, t.writeup || t.url || t.video || '/speaking/', [t.event, t.topic, t.kind || '', 'talk'], 'talks'))],
  d => {
    const s = serviceSummary(d.service);
    return [record('reviewing-overview', 'Peer reviewing and research service', `The recorded manuscript-review workload is ${s.manuscriptReviewCount}: ${s.completedReviewCount} completed and ${s.pendingReviewCount} pending. This total counts manuscripts, not venue roles. Area-chair assignments and artifact evaluation are separate.`, '/research-service/', ['reviewing', 'peer review', 'service', 'manuscript', 'count'], 'reviewing'),
      ...d.service.map(s => {
        const details = [s.role, s.scope, `Status: ${s.status}`, s.dateLabel || s.date, s.description,
          s.papers === null ? 'No manuscript-review workload is recorded for this role.' : `${s.papers} ${s.workloadUnit || (s.type === 'Artifact evaluation' ? 'artifacts' : s.role === 'Area chair' ? 'submissions' : 'papers')}.`,
          ...(s.sessions || []).map(session => `${session.code}: ${session.title}. ${session.time} ${s.timezone || ''}, ${session.room}. ${session.papers.length} presentations.`)];
        return record(`service-${s.id}`, `${s.parent}: ${s.title}`, details.filter(Boolean).join(' '), s.writeup || s.url, [s.parent, s.title, s.role, 'reviewing'], 'reviewing');
      })];
  },
  d => [record('mentoring', 'Mentoring through ADPList', `Sachin describes his mentoring as: “${d.mentorship.description}” Recognition recorded here: ${d.mentorship.recognitions.map(r => `${r.title} (${r.displayDate})`).join('; ')}. Visit the ADPList profile to check availability and book a session.`, d.mentorship.profile, ['mentoring', 'adplist', 'booking', 'book', 'session', 'resume', 'career guidance'], 'mentoring')],
  d => (d.tradeArticles || []).map(a => record(`article-${a.id}`, a.title, `${a.author}. ${a.publisher}, ${a.date}. ${a.description}`, a.url, ['writing', 'articles', a.publisher], 'writing')),
  d => (d.coverage || []).map(c => record(`coverage-${c.id}`, c.featuredTitle || c.title, `${c.description} Report by ${c.author}, ${c.publisher}, ${c.date}.`, c.href, [c.publisher, 'news', 'coverage', 'featured', 'scis'], 'coverage')),
];
