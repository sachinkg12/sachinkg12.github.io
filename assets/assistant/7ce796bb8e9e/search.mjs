const words = text => String(text).normalize('NFKC').toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
const compact = text => words(text).join('');

/** Provider interface: answer(question, {signal, history}?) -> {kind, text, sources}. */
export function createLocalProvider(knowledge) {
  if (knowledge.version !== 1 || !Array.isArray(knowledge.records)) throw Error('Unsupported portfolio knowledge');
  const stop = new Set(knowledge.config.stopWords || []);
  const synonyms = knowledge.config.synonyms || {};
  const queryWords = text => [...new Set(words(text).filter(w => !stop.has(w)))];
  const records = knowledge.records.map(r => ({...r,
    titleWords: new Set(words(r.title)), textWords: new Set(words(r.text)),
    keywordWords: new Set(words((r.keywords || []).join(' '))),
    aliases: (r.keywords || []).filter(k => words(k).length > 1).map(k => words(k).join(' ')),
  }));
  function rank(question) {
    const normalized = words(question).join(' ');
    const tokens = queryWords(question);
    return records.map(r => {
      let score = 0, hits = 0;
      for (const token of tokens) {
        const choices = [token, ...(synonyms[token] || [])];
        const title = choices.some(w => r.titleWords.has(w));
        const keyword = choices.some(w => r.keywordWords.has(w));
        const body = choices.some(w => r.textWords.has(w));
        if (title || keyword || body) hits++;
        score += title ? 6 : keyword ? 4 : body ? 1 : 0;
      }
      const phrase = r.aliases.some(a => normalized.includes(a));
      const exactName = compact(r.title).length >= 5 && compact(question).includes(compact(r.title));
      if (phrase) score += 10;
      if (tokens.length && (r.keywords || []).some(k => queryWords(k).join(' ') === tokens.join(' '))) score += 8;
      if (exactName) score += 14;
      const coverage = tokens.length ? hits / tokens.length : 0;
      return {...r, score, hits, coverage, phrase};
    }).filter(r => r.score >= 4 && (r.coverage >= .6 || (r.phrase && r.coverage >= .4)))
      .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
  }
  return {
    async answer(question, {signal} = {}) {
      signal?.throwIfAborted();
      const input = String(question).trim().slice(0, 400);
      if (!input) return {kind: 'empty', text: 'Ask about a paper, project, talk, or mentoring.', sources: []};
      const tokens = queryWords(input);
      if (!tokens.length) {
        const person = records.find(r => r.id === 'person');
        if (/sachin|gupta|yourself|who/i.test(input) && person) return response(person, [person]);
        return {kind:'greeting', text:knowledge.config.greeting, sources:[]};
      }
      const matches = rank(input);
      if (!matches.length) return {kind: 'not-found', text: 'I couldn’t find a supported answer in this portfolio. Try a project name, a conference, papers, or mentoring. I don’t have access to private information or live availability.', sources: []};
      const selected = matches[0];
      const sources = matches.filter(r => r.score >= selected.score * .55).slice(0, 3);
      return response(selected, sources);
    },
  };
}
function response(record, sources) {
  return {kind:'answer', text:record.text, sources:sources.map(r => ({title:r.title, href:r.href, category:r.category}))};
}
