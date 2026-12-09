import { AnimatePresence, motion } from "framer-motion";
import { useMemo, useRef, useState } from "react";
export { Notes };
import { extract, ask, clientSummary, FIELDS } from "../kit/extract.js";
import { SAMPLES } from "../kit/samples.js";
import { Reveal, easeOut } from "./motion";

const QUESTIONS = ["What are the comp expectations?", "When can they start?", "Any other processes?", "Why would they move?", "Anything to worry about?", "What's the next step?"];

// Cut the notes at every span edge, so overlapping fields still highlight cleanly.
function Notes({ text, spans, active, onPick }) {
  const cuts = [...new Set([0, text.length, ...spans.flatMap((s) => [s.start, s.end])])].sort((a, b) => a - b);
  const parts = [];
  for (let i = 0; i < cuts.length - 1; i++) {
    const a = cuts[i], b = cuts[i + 1];
    const hit = spans.filter((s) => s.start <= a && s.end >= b);
    const on = active.some((s) => s.start <= a && s.end >= b);
    const t = text.slice(a, b);
    parts.push(hit.length ? <mark key={a} className={`hl ${on ? "on" : ""} cursor-pointer`} onClick={() => onPick(hit[hit.length - 1].key)}>{t}</mark> : <span key={a}>{t}</span>);
  }
  return <div className="whitespace-pre-wrap text-[15.5px] leading-[1.75] text-ink">{parts}</div>;
}

export default function Desk() {
  const [sample, setSample] = useState(SAMPLES[0].id);
  const [text, setText] = useState(SAMPLES[0].text);
  const [editing, setEditing] = useState(false);
  const [activeKey, setActiveKey] = useState("floor");
  const [q, setQ] = useState(QUESTIONS[0]);
  const [opts, setOpts] = useState({ blind: false, comp: false, process: false });
  const [copied, setCopied] = useState("");
  const notesRef = useRef(null);

  const rec = useMemo(() => extract(text), [text]);
  const spans = useMemo(() => Object.entries(rec).flatMap(([key, v]) => (Array.isArray(v) ? v : [v]).map((x) => ({ key, start: x.start, end: x.end }))), [rec]);
  const answer = useMemo(() => ask(rec, q), [rec, q]);
  const summary = useMemo(() => clientSummary(rec, opts), [rec, opts]);
  const found = FIELDS.filter(([k]) => rec[k]).length;

  const active = activeKey === "answer" ? answer.cite : activeKey ? (Array.isArray(rec[activeKey]) ? rec[activeKey] : rec[activeKey] ? [rec[activeKey]] : []) : [];
  const pick = (k) => { setActiveKey(k); setEditing(false); };
  const load = (s) => { setSample(s.id); setText(s.text); setEditing(false); setActiveKey(null); };
  const copy = async (what, val) => { try { await navigator.clipboard.writeText(val); setCopied(what); setTimeout(() => setCopied(""), 1600); } catch { /* clipboard blocked */ } };
  const csv = ["Field,Type,Value", ...FIELDS.filter(([k]) => rec[k]).map(([k, l, t]) => [l, t, rec[k].value].map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))].join("\n");

  return (
    <section id="desk" className="border-t border-line bg-[#e6edf6]">
      <div className="max-w-[1320px] mx-auto px-5 md:px-8 py-20 md:py-28">
        <Reveal>
          <p className="mono text-[12px] uppercase text-violet">The desk</p>
          <h2 className="kin mt-4 text-[clamp(36px,5.2vw,70px)] max-w-[18ch]">Paste the debrief. <span className="serif italic font-normal text-violet tracking-[-0.03em]">Click</span> any field to see where it came from.</h2>
          <p className="mt-5 text-[17px] text-mute max-w-[62ch] leading-relaxed">Three made-up debriefs are loaded, written the way people really write them between calls. Edit them, or paste your own notes; everything recalculates as you type and nothing leaves your browser.</p>
        </Reveal>

        <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 text-[14px]">
          {SAMPLES.map((s) => (
            <button key={s.id} onClick={() => load(s)} className={`pb-1 border-b-2 transition-colors ${sample === s.id ? "border-violet text-ink font-semibold" : "border-transparent text-mute hover:text-ink"}`}>{s.label}</button>
          ))}
          <button onClick={() => { setSample("own"); setText(""); setEditing(true); setActiveKey(null); setTimeout(() => notesRef.current?.focus(), 50); }} className={`pb-1 border-b-2 ${sample === "own" ? "border-violet text-ink font-semibold" : "border-transparent text-mute hover:text-ink"}`}>Paste your own</button>
        </div>

        <div className="mt-6 grid grid-cols-1 lg:grid-cols-[1.05fr_.95fr] gap-5 items-start">
          <div className="frame p-5 md:p-7 lg:sticky lg:top-20">
            <div className="flex items-center justify-between gap-3">
              <p className="mono text-[12px] uppercase text-soft">Call notes</p>
              <button onClick={() => setEditing((e) => !e)} className="text-[14px] font-semibold text-violet hover:underline">{editing ? "Done, show sources" : "Edit notes"}</button>
            </div>
            <div className="mt-4 min-h-[280px]">
              {editing
                ? <textarea ref={notesRef} value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste interview notes or a call summary here…" className="w-full min-h-[340px] resize-y rounded-lg border border-line bg-[#fbfcfe] p-4 text-[15.5px] leading-[1.75] outline-none focus:border-violet" />
                : text ? <Notes text={text} spans={spans} active={active} onPick={pick} /> : <p className="text-mute">No notes yet. Click "Edit notes" and paste some.</p>}
            </div>
          </div>

          <div className="frame overflow-hidden">
            <div className="px-5 md:px-7 pt-5 md:pt-7 flex items-baseline justify-between gap-3">
              <p className="mono text-[12px] uppercase text-soft">Candidate record</p>
              <p className="mono text-[12px] text-soft">{found} of {FIELDS.length} fields found</p>
            </div>
            <dl className="mt-3">
              {FIELDS.map(([k, label]) => {
                const v = rec[k];
                const on = activeKey === k;
                return (
                  <button key={k} disabled={!v} onClick={() => pick(k)} onMouseEnter={() => v && !editing && setActiveKey(k)}
                    className={`w-full text-left grid grid-cols-[132px_1fr] md:grid-cols-[170px_1fr] gap-3 px-5 md:px-7 py-2.5 border-t border-line transition-colors ${on ? "bg-[#f1eefe]" : v ? "hover:bg-[#f6f8fb]" : ""}`}>
                    <dt className={`text-[13.5px] ${on ? "text-violet font-semibold" : "text-mute"}`}>{label}</dt>
                    <dd className={`text-[14.5px] ${v ? "text-ink" : "text-soft italic"}`}>{v ? (["next", "motivation"].includes(k) ? v.value.charAt(0).toUpperCase() + v.value.slice(1) : v.value) : "not in the notes"}</dd>
                  </button>
                );
              })}
            </dl>
            {rec.risks && (
              <div className="border-t border-line px-5 md:px-7 py-4 bg-[#fff8ec]">
                <p className="mono text-[11px] uppercase text-[#8a5a00]">Internal only, never in the client update</p>
                {rec.risks.map((r, i) => (
                  <button key={i} onClick={() => pick("risks")} className="block text-left mt-1.5 text-[14.5px] text-ink hover:underline">{r.value}</button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="frame p-5 md:p-7">
            <p className="mono text-[12px] uppercase text-soft">Ask about this candidate</p>
            <form onSubmit={(e) => { e.preventDefault(); setActiveKey("answer"); setEditing(false); }} className="mt-3 flex gap-2">
              <input value={q} onChange={(e) => setQ(e.target.value)} className="flex-1 min-w-0 rounded-lg border border-line px-3.5 py-2.5 text-[15px] outline-none focus:border-violet" aria-label="Question" />
              <button className="btn btn-p !py-2">Ask</button>
            </form>
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
              {QUESTIONS.map((x) => <button key={x} onClick={() => { setQ(x); setActiveKey("answer"); setEditing(false); }} className={`text-[13.5px] ${q === x ? "text-violet font-semibold" : "text-mute hover:text-ink"}`}>{x}</button>)}
            </div>
            <AnimatePresence mode="wait">
              <motion.div key={answer.answer} initial={{ opacity: 0, y: 8, filter: "blur(6px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} exit={{ opacity: 0 }} transition={{ duration: .45, ease: easeOut }}
                className="mt-5 rounded-xl bg-[#f4f2ff] border border-lilac p-4">
                <p className="text-[16.5px] leading-relaxed">{answer.answer}</p>
                {answer.cite.length > 0 && (
                  <button onClick={() => { setActiveKey("answer"); setEditing(false); document.getElementById("desk")?.scrollIntoView({ behavior: "smooth" }); }} className="mt-2 mono text-[12px] text-violet hover:underline">
                    from {answer.cite.length} {answer.cite.length === 1 ? "line" : "lines"} in the notes, highlighted above
                  </button>
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="frame p-5 md:p-7">
            <div className="flex items-baseline justify-between gap-3">
              <p className="mono text-[12px] uppercase text-soft">Client update</p>
              <button onClick={() => copy("sum", summary)} className="text-[14px] font-semibold text-violet hover:underline">{copied === "sum" ? "Copied" : "Copy"}</button>
            </div>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-[14px]">
              {[["blind", "Blind (hide name and employer)"], ["comp", "Include comp"], ["process", "Include other processes"]].map(([k, l]) => (
                <label key={k} className="inline-flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={opts[k]} onChange={(e) => setOpts((o) => ({ ...o, [k]: e.target.checked }))} className="accent-[#4e29ee] w-4 h-4" />{l}
                </label>
              ))}
            </div>
            <p className="mt-4 text-[16px] leading-relaxed text-ink">{summary || "Nothing to share yet."}</p>
            <p className="mt-3 text-[13px] text-mute">Risks never go in. Comp and rival processes only when you tick them.</p>
          </div>
        </div>

        <div className="mt-5 frame p-5 md:p-7">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <div>
              <p className="mono text-[12px] uppercase text-soft">As Stardex custom fields</p>
              <p className="mt-1 text-[14px] text-mute">Names and data types as they'd sit in Settings → Data Model on a candidate.</p>
            </div>
            <button onClick={() => copy("csv", csv)} className="text-[14px] font-semibold text-violet hover:underline">{copied === "csv" ? "Copied" : "Copy as CSV"}</button>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-[14px]">
              <thead><tr className="text-left mono text-[11px] uppercase text-soft"><th className="py-2 pr-4 font-normal">Field</th><th className="hidden sm:table-cell py-2 pr-4 font-normal">Type</th><th className="py-2 font-normal">Value</th></tr></thead>
              <tbody>
                {FIELDS.filter(([k]) => rec[k]).map(([k, l, t]) => (
                  <tr key={k} className="border-t border-line"><td className="py-2 pr-4">{l}</td><td className="hidden sm:table-cell py-2 pr-4 text-mute whitespace-nowrap">{t}</td><td className="py-2">{rec[k].value}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
