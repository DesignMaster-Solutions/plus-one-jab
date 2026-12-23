// The browser and server copy of src/student.py. Same words, same weights: src/test_site.py checks they agree.
const MENTION = /injur|surger|operat|skin|mange|fractur|infect|\bflu\b|treat|limp|wound|blind|\bsick|\bill\b|medic|\bvet\b|\bbills?\b|not (?:yet )?(?:been )?(?:vaccin|deworm|spay|neuter)|due for/i;

export function passage(text, width = 170) {
  const clean = text.replace(/\s+/g, ' ');
  const hit = MENTION.exec(clean);
  return hit && clean.slice(Math.max(0, hit.index - width), hit.index + hit[0].length + width).trim();
}

export function score(text, model) {
  const words = text.toLowerCase().match(/[a-z]+/g) || [];
  const counts = new Map();
  words.forEach((word, i) => {
    for (const term of i + 1 < words.length ? [word, `${word} ${words[i + 1]}`] : [word]) {
      if (Object.hasOwn(model.terms, term)) counts.set(term, (counts.get(term) || 0) + 1);
    }
  });
  let norm = 0;
  let sum = 0;
  for (const [term, n] of counts) {
    const [idf, weight] = model.terms[term];
    const value = (1 + Math.log(n)) * idf;
    norm += value * value;
    sum += value * weight;
  }
  return model.intercept + (norm ? sum / Math.sqrt(norm) : 0);
}

// null = the listing never mentions health, so there was nothing to read.
export function read(text, model) {
  const part = passage(text);
  if (!part) return null;
  const s = score(part, model);
  const [slope, base] = model.chance;
  return { passage: part, flagged: s >= model.cutoff, chance: 1 / (1 + Math.exp(-(slope * s + base))) };
}
