// Debrief notes -> a candidate record. Rules, not a model: every value keeps the exact span of the notes
// it came from, and anything the notes don't say stays empty instead of being guessed.

const MONEY_ONE = String.raw`(?:[$£€₹]\s?\d[\d,]*(?:\.\d+)?\s?(?:k|K|m|M|mm)?\b|\d[\d,]*(?:\.\d+)?\s?(?:k|K)\b|\d+(?:\.\d+)?\s?(?:LPA|lpa|lakhs?|L|Cr|cr)\b)`;
const MONEY = new RegExp(`${MONEY_ONE}(?:\\s?(?:-|–|to)\\s?${MONEY_ONE})?|\\d+(?:\\.\\d+)?\\s?%`, "g");

const CUE = {
  floor: /(won'?t (?:go|move) below|not below|no less than|minimum|\bmin\b|floor|at least|walk away)/i,
  expected: /(wants?|looking for|expect(?:s|ing|ation)?|target|asking|\bask\b|aiming)/i,
  current: /(current(?:ly)?|today|making|earns?|\bon\b|\bctc\b|at present|paid)/i,
  bonus: /(bonus|variable|\bote\b|commission)/i,
  equity: /(equity|options|esops?|rsus?|stock)/i,
};

const WORDNUM = { one: 1, two: 2, three: 3, four: 4, six: 6, eight: 8, twelve: 12 };
const DAYS = "Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday";

// Split into sentences (or bullet lines) and keep where each one sits in the original text.
export function sentences(text) {
  const out = [];
  const re = /[^\n]+/g;
  let line;
  while ((line = re.exec(text))) {
    const parts = line[0].split(/(?<=[.!?])\s+(?=[A-Z0-9$£€₹])/);
    let at = line.index;
    for (const p of parts) {
      const start = text.indexOf(p, at);
      const clean = p.replace(/^\s*[-•*]\s*/, "");
      const s = start + (p.length - clean.length);
      if (clean.trim()) out.push({ text: clean.trim(), start: s, end: s + clean.trim().length });
      at = start + p.length;
    }
  }
  return out;
}

const span = (s, i = 0, len = s.text.length) => ({ start: s.start + i, end: s.start + i + len });

function clauseAround(s, idx) {
  const cuts = [...s.text.matchAll(/[,;()]/g)].map((m) => m.index);
  let a = 0, b = s.text.length;
  for (const c of cuts) { if (c < idx) a = c + 1; else { b = c; break; } }
  const raw = s.text.slice(a, b);
  const lead = raw.length - raw.trimStart().length;
  return { text: raw.trim().replace(/[.]$/, ""), at: a + lead };
}

function money(sents) {
  const found = { current: [], expected: [], floor: [], bonus: [], equity: [] };
  for (const s of sents) {
    const ms = [...s.text.matchAll(MONEY)];
    if (!ms.length) continue;
    let prevEnd = 0, last = null;
    ms.forEach((m, i) => {
      const before = s.text.slice(prevEnd, m.index);
      const nextStart = i + 1 < ms.length ? ms[i + 1].index : s.text.length;
      const after = s.text.slice(m.index + m[0].length, Math.min(nextStart, m.index + m[0].length + 22));
      const pct = m[0].trim().endsWith("%");
      let role = null;
      if (CUE.floor.test(before)) role = "floor";
      else if (CUE.bonus.test(after) || (pct && CUE.bonus.test(before))) role = "bonus";
      else if (CUE.equity.test(after) || (pct && CUE.equity.test(before))) role = "equity";
      else if (pct) role = null;
      else if (CUE.expected.test(before)) role = "expected";
      else if (CUE.current.test(before)) role = "current";
      else if (last && last !== "floor") role = last;
      prevEnd = m.index + m[0].length;
      if (!role) return;
      last = role;
      const word = role === "bonus" ? (after.match(CUE.bonus) || before.match(CUE.bonus))?.[1]?.toLowerCase() : null;
      found[role].push({ value: m[0].trim() + (word ? ` ${word}` : ""), ...span(s, m.index, m[0].length) });
    });
  }
  return found;
}

function firstMatch(sents, re, pick = (m) => m[1]) {
  for (const s of sents) {
    const m = s.text.match(re);
    if (m) return { value: pick(m).trim(), ...span(s, m.index, m[0].length), sentence: s };
  }
  return null;
}

function sentenceWith(sents, re, strip) {
  const hits = sents.filter((s) => re.test(s.text));
  return hits.map((s) => ({ value: strip ? s.text.replace(strip, "").replace(/^[\s:,-]+/, "").replace(/\.$/, "") : s.text.replace(/\.$/, ""), ...span(s) }));
}

export function extract(text) {
  const sents = sentences(text);
  const f = {};

  f.name = firstMatch(sents, /^(?:Call with|Spoke to|Spoke with|Chat with|Met with|Met)\s+([A-Z][a-z]+(?:\s[A-Z][a-z'-]+)+)/)
    || firstMatch(sents, /^([A-Z][a-z]+\s[A-Z][a-z'-]+)\s*[-–—|]/);
  f.search = firstMatch(sents, /((?:[A-Z][\w&]*|of)(?:\s+(?:[A-Z][\w&]*|of))*)\s+(?:search|role)\b/);
  if (f.search && /^(?:the|for)\b/i.test(f.search.value)) f.search = null;

  const job = firstMatch(sents, /((?:[A-Z][\w&]*)(?:\s+(?:[A-Z][\w&]*|of|and|&))*)\s+(?:at|@)\s+([A-Z][\w&.-]*(?:\s+[A-Z][\w&.-]*)*)(?:,\s*([A-Z][a-z]+(?:\s[A-Z][a-z]+)?)\b(?!\s+[a-z]))?/, (m) => m[0]);
  if (job) {
    const m = job.sentence.text.match(/((?:[A-Z][\w&]*)(?:\s+(?:[A-Z][\w&]*|of|and|&))*)\s+(?:at|@)\s+([A-Z][\w&.-]*(?:\s+[A-Z][\w&.-]*)*)(?:,\s*([A-Z][a-z]+(?:\s[A-Z][a-z]+)?)\b)?/);
    f.title = { value: m[1], start: job.start, end: job.start + m[1].length };
    f.company = { value: m[2], start: job.start + m[0].indexOf(m[2], m[1].length), end: job.start + m[0].indexOf(m[2], m[1].length) + m[2].length };
    if (m[3]) { const at = job.start + m[0].lastIndexOf(m[3]); f.city = { value: m[3], start: at, end: at + m[3].length }; }
  }
  const based = firstMatch(sents, /\b(?:[Bb]ased in|[Ll]ives in|[Ll]ocated in)\s+([A-Z][a-zA-Z]+(?:\s[A-Z][a-zA-Z]+)*)/);
  if (based) f.city = based;

  const $ = money(sents);
  for (const k of ["current", "expected", "floor", "bonus"]) if ($[k].length) f[k] = { ...$[k][0], value: $[k].map((x) => x.value).join(" + ") };
  if ($.current.length && $.bonus.length) {
    // "42 LPA fixed plus 10 LPA variable": the variable is part of today's pay, not the ask.
    f.currentBonus = $.bonus[0];
    delete f.bonus;
  }
  if ($.equity.length) f.equity = $.equity[0];
  else {
    for (const s of sents) {
      const m = s.text.match(CUE.equity);
      if (m) { const c = clauseAround(s, m.index); f.equity = { value: c.text, ...span(s, c.at, c.text.length) }; break; }
    }
  }

  f.notice = firstMatch(sents, /\b(\d+|one|two|three|four|six|eight|twelve)[\s-]*(day|week|month)s?'?\s*(?:of\s+)?notice|notice(?: period)?(?: is| of)?\s+(\d+|one|two|three|four|six|eight|twelve)\s*(day|week|month)s?/i,
    (m) => { const n = m[1] || m[3]; const u = m[2] || m[4]; const v = WORDNUM[n?.toLowerCase()] ?? Number(n); return `${v} ${u}${v === 1 ? "" : "s"}`; });
  f.start = firstMatch(sents, /\b(?:could|can) start\s+([^,.;]+)|\bstart(?:ing)?(?: date)?\s+(?:in|on|by)\s+([^,.;]+)/i, (m) => m[1] || m[2]);
  f.noticeNote = firstMatch(sents, /\b(buyout possible|buy-?out|garden leave[^,.;)]*|serving notice)/i);

  const work = sents.filter((s) => /\b(remote|hybrid|on-?site|office|relocat\w*|days? a week|\dx week)\b/i.test(s.text));
  if (work.length) {
    const s = work[0];
    const text = s.text.replace(/^Based in [A-Z][a-zA-Z]+(?:\s[A-Z][a-zA-Z]+)*,\s*/, "").replace(/\.$/, "");
    f.work = { value: text.charAt(0).toUpperCase() + text.slice(1), ...span(s) };
    const all = work.map((w) => w.text).join(" ");
    f.relocate = /\b(will not|won'?t|not open to|no)\s+relocat/i.test(all) ? { value: "No", ...span(s) }
      : /relocat/i.test(all) ? { value: /\bif\b/i.test(all) ? "Yes, with conditions" : "Yes", ...span(s) } : null;
  }

  const proc = sents.filter((s) => /(final rounds?|offer from|interviewing (?:with|at)|in process(?:es)? with|other process|second round|competing)/i.test(s.text));
  if (proc.length) {
    const s = proc[0];
    const none = /\bno other process/i.test(s.text);
    const names = none ? [] : [...new Set([...s.text.matchAll(/\b(?:with|at|from)\s+([A-Z][\w&.-]*(?:\s[A-Z][\w&.-]*)*)/g)].map((m) => m[1]))];
    f.process = { value: none ? "None right now" : `Active${names.length ? `: ${names.join(", ")}` : ""}`, active: !none, names, ...span(s) };
  }

  const why = sentenceWith(sents, /(leaving because|reason for leaving|why (?:move|leave|looking)|hit the ceiling|reorg|layoff)/i, /^(?:reason for leaving|why (?:move|leave|looking))\s*:?/i);
  if (why.length) f.motivation = why[0];
  const risks = sentenceWith(sents, /(concern|red flag|hesitant|worried|\brisk\b|counter-?offer)/i, /^(?:concern|red flag)\s*:?/i);
  if (risks.length) f.risks = risks;

  const next = sentenceWith(sents, /^(?:next(?: step)?s?\s*:|next step)/i, /^next(?: step)?s?\s*:?/i);
  if (next.length) {
    f.next = next[0];
    const d = next[0].value.match(new RegExp(`\\b(?:by|on|aim)\\s+((?:${DAYS})|w\\/c [0-9]{1,2} [A-Z][a-z]+|[0-9]{1,2} [A-Z][a-z]+)`));
    if (d) f.nextDate = { value: d[1], start: f.next.start, end: f.next.end };
  }

  for (const k of Object.keys(f)) if (f[k] == null) delete f[k];
  return f;
}

export const FIELDS = [
  ["name", "Candidate", "Text"], ["search", "Search", "Text"], ["title", "Current title", "Text"], ["company", "Current company", "Text"],
  ["city", "Location", "Text"], ["current", "Current base", "Text"], ["currentBonus", "Current bonus / variable", "Text"],
  ["expected", "Expected base", "Text"], ["floor", "Walk-away floor", "Text"], ["bonus", "Bonus ask", "Text"],
  ["equity", "Equity", "Text"], ["notice", "Notice period", "Text"], ["noticeNote", "Notice detail", "Text"],
  ["start", "Earliest start", "Text"], ["work", "Work arrangement", "Text"], ["relocate", "Open to relocation", "Options (single choice)"],
  ["process", "Other processes", "Text"], ["motivation", "Why they'd move", "Text"], ["next", "Next step", "Text"], ["nextDate", "Next step due", "Text"],
];

// Plain-English answers to the questions a recruiter asks before a client call.
const ROUTES = [
  ["comp", /(comp|salary|pay|money|base|ctc|bonus|equity|expect|ask|floor|number)/i],
  ["notice", /(notice|start|when|available|availability|join)/i],
  ["location", /(where|location|remote|relocat|office|hybrid|based)/i],
  ["process", /(other|offer|competing|process|interview|risk of losing|urgent)/i],
  ["why", /(why|leav|motivat|move)/i],
  ["risks", /(concern|risk|flag|worry|tenure|counter)/i],
  ["next", /(next|follow|todo|to do|action)/i],
];

export function ask(record, question) {
  const route = ROUTES.find(([, re]) => re.test(question || ""))?.[0];
  const r = record, cite = [];
  const use = (k) => { if (r[k]) cite.push(r[k]); return r[k]?.value; };
  let answer = "";
  if (route === "comp") {
    const bits = [];
    if (r.current) bits.push(`today ${use("current")}${r.currentBonus ? ` plus ${use("currentBonus")}` : ""}${r.bonus && !r.expected ? ` plus ${use("bonus")}` : ""}`);
    if (r.expected) bits.push(`wants ${use("expected")}`);
    if (r.floor) bits.push(`won't go below ${use("floor")}`);
    if (r.bonus && r.expected) bits.push(use("bonus"));
    if (r.equity) bits.push(`equity: ${use("equity")}`);
    answer = bits.length ? cap(bits.join("; ")) + "." : "";
  } else if (route === "notice") {
    const bits = [];
    if (r.notice) bits.push(`${use("notice")} notice`);
    if (r.noticeNote) bits.push(use("noticeNote"));
    if (r.start) bits.push(`could start ${use("start")}`);
    answer = bits.length ? cap(bits.join(", ")) + "." : "";
  } else if (route === "location") {
    const bits = [];
    if (r.city) bits.push(`Based in ${use("city")}`);
    if (r.work) bits.push(use("work"));
    answer = bits.join(". ") + (bits.length ? "." : "");
  } else if (route === "process") {
    answer = r.process ? `${use("process")}. ${r.process.active ? "Move fast on this one." : ""}`.trim() : "";
  } else if (route === "why") answer = r.motivation ? cap(use("motivation")) + "." : "";
  else if (route === "risks") { if (r.risks) { cite.push(...r.risks); answer = r.risks.map((x) => cap(x.value)).join(". ") + "."; } }
  else if (route === "next") answer = r.next ? cap(use("next")) + "." : "";
  if (!route) return { answer: "Try asking about comp, notice, location, other processes, why they'd move, risks or next steps.", cite: [] };
  return { answer: answer || "The notes don't say. Worth asking on the next call.", cite, route };
}

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// What goes to the client: no internal risks, comp and other processes only if the recruiter says so.
export function clientSummary(r, { blind = false, comp = false, process = false } = {}) {
  const who = blind ? "Candidate A" : r.name?.value?.split(" ")[0] || "The candidate";
  const out = [];
  if (r.title && r.company) out.push(`${blind ? "Candidate A" : r.name?.value || "The candidate"} is ${r.title.value} at ${blind ? "a company we can name on request" : r.company.value}${r.city ? `, based in ${r.city.value}` : ""}.`);
  if (r.motivation) out.push(`Why now: ${lower(r.motivation.value)}.`);
  const avail = [r.notice && `${r.notice.value} notice`, r.start && `could start ${r.start.value}`].filter(Boolean);
  if (avail.length) out.push(`Availability: ${avail.join(", ")}.`);
  if (r.work) out.push(`Working style: ${lower(r.work.value)}.`);
  if (comp && (r.expected || r.current)) out.push(`Compensation: ${r.expected ? `looking for ${r.expected.value} base` : `currently ${r.current.value} base`}${r.equity ? `, equity: ${lower(r.equity.value)}` : ""}.`);
  if (process && r.process) out.push(r.process.active ? `${who} is in other processes, so a quick decision helps.` : `${who} is not in other processes right now.`);
  return out.join(" ");
}

const lower = (s) => (/^[A-Z][a-z]/.test(s) && !/^(?:I|[A-Z]{2,})\b/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s);
