import { test } from "node:test";
import assert from "node:assert/strict";
import { extract, ask, clientSummary, sentences } from "../kit/extract.js";
import { SAMPLES } from "../kit/samples.js";

const [maya, arjun, tom] = SAMPLES.map((s) => ({ text: s.text, r: extract(s.text) }));
const src = (x, k) => x.text.slice(x.r[k].start, x.r[k].end);

test("every value points at the words it came from", () => {
  for (const x of [maya, arjun, tom]) for (const [k, v] of Object.entries(x.r)) {
    for (const f of Array.isArray(v) ? v : [v]) {
      assert.ok(f.start >= 0 && f.end > f.start && f.end <= x.text.length, `${k} span`);
    }
  }
  assert.equal(src(maya, "floor"), "$320k");
  assert.equal(src(tom, "expected"), "£190k-£200k");
});

test("comp roles come from the words around each number", () => {
  assert.equal(maya.r.current.value, "$285k");
  assert.equal(maya.r.currentBonus.value, "20% bonus");
  assert.equal(maya.r.expected.value, "$340k");
  assert.equal(maya.r.floor.value, "$320k");
  assert.equal(maya.r.equity.value, "0.5%");
  assert.equal(arjun.r.current.value, "42 LPA");
  assert.equal(arjun.r.currentBonus.value, "10 LPA variable");
  assert.equal(arjun.r.expected.value, "60 LPA");
  assert.equal(arjun.r.floor.value, "55 LPA");
  assert.equal(tom.r.floor.value, "£180k");
  assert.equal(tom.r.equity.value, "some options");
});

test("numbers that aren't money stay out", () => {
  const r = extract("Team of 40, 14 months in role, 12 AEs, 3 kids. Wants to start in 2 weeks.");
  assert.equal(r.current, undefined);
  assert.equal(r.expected, undefined);
});

test("notice, start and work arrangement", () => {
  assert.equal(maya.r.notice.value, "4 weeks");
  assert.equal(maya.r.start.value, "mid-April");
  assert.equal(arjun.r.notice.value, "60 days");
  assert.equal(arjun.r.noticeNote.value, "buyout possible");
  assert.equal(tom.r.notice.value, "3 months");
  assert.equal(maya.r.city.value, "Austin");
  assert.equal(maya.r.relocate.value, "No");
  assert.equal(arjun.r.relocate.value, "Yes, with conditions");
});

test("people, titles and other processes", () => {
  assert.equal(maya.r.name.value, "Maya Chen");
  assert.equal(tom.r.name.value, "Tom Fischer");
  assert.equal(arjun.r.title.value, "Regional Sales Manager");
  assert.equal(arjun.r.company.value, "Finbox");
  assert.equal(tom.r.company.value, "Northbeam");
  assert.deepEqual(maya.r.process.names, ["Ramp"]);
  assert.equal(tom.r.process.value, "None right now");
});

test("ask answers with citations, and admits gaps", () => {
  const a = ask(maya.r, "what are her comp expectations?");
  assert.match(a.answer, /\$340k/);
  assert.match(a.answer, /\$320k/);
  assert.ok(a.cite.length >= 3);
  assert.match(ask(extract("Call with Sam Lee. Good energy."), "comp?").answer, /don't say/);
});

test("the client summary never carries internal risks, comp or rivals unless asked", () => {
  const plain = clientSummary(maya.r);
  assert.doesNotMatch(plain, /tenure|\$|Ramp/);
  assert.match(clientSummary(maya.r, { comp: true }), /\$340k/);
  const blind = clientSummary(maya.r, { blind: true });
  assert.doesNotMatch(blind, /Maya|Lumen/);
});

test("bullet notes split into lines", () => {
  const s = sentences(tom.text);
  assert.equal(s[1].text, "currently Finance Director @ Northbeam, London");
});
