import { AnimatePresence, motion, useScroll, useTransform } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import { SmoothScroll, Reveal, Arrow, easeOut } from "./motion";
import Desk, { Notes } from "./Desk.jsx";
import { extract, FIELDS } from "../kit/extract.js";

const REPO = "https://github.com/dhruvpaleja/stardex-debrief-desk";

const word = (w, i, cls = "") => (
  <motion.span key={i} className={`inline-block mr-[0.22em] ${cls}`} initial={{ opacity: 0, y: "0.45em", filter: "blur(10px)" }}
    animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ duration: 1, delay: 0.15 + i * 0.07, ease: easeOut }}>{w}</motion.span>
);

const DEMO = `Currently on $285k base plus 20% bonus. Wants $340k base and won't move below $320k. Notice period is 4 weeks, could start mid-April. In final rounds with Ramp, expects an offer next week.`;
const LABEL = Object.fromEntries(FIELDS.map(([k, l]) => [k, l]));

// The live bit: the same engine as the desk below, reading a debrief one field at a time.
function LiveRead() {
  const rec = useMemo(() => extract(DEMO), []);
  const keys = ["current", "currentBonus", "expected", "floor", "notice", "start", "process"].filter((k) => rec[k]);
  const [n, setN] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setN(keys.length); return; }
    const i = setInterval(() => setN((x) => (x >= keys.length + 2 ? 0 : x + 1)), 1100);
    return () => clearInterval(i);
  }, [keys.length]);
  const cur = keys[Math.min(n, keys.length) - 1];
  const spans = keys.slice(0, n).map((k) => ({ key: k, start: rec[k].start, end: rec[k].end }));
  return (
    <div className="frame p-5 md:p-6">
      <div className="flex items-baseline justify-between">
        <p className="mono text-[12px] uppercase text-soft">Debrief, 12 Mar</p>
        <p className="mono text-[12px] text-violet">{Math.min(n, keys.length)} / {keys.length} fields</p>
      </div>
      <div className="mt-3"><Notes text={DEMO} spans={spans} active={cur ? [rec[cur]] : []} onPick={() => {}} /></div>
      <div className="mt-5 border-t border-line">
        {keys.map((k, i) => (
          <div key={k} className="grid grid-cols-[150px_1fr] gap-3 py-2 border-b border-line text-[14px]">
            <span className={k === cur ? "text-violet font-semibold" : "text-mute"}>{LABEL[k]}</span>
            <AnimatePresence>
              {i < n && <motion.span initial={{ opacity: 0, y: 6, filter: "blur(6px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} exit={{ opacity: 0 }} transition={{ duration: .5, ease: easeOut }}>{rec[k].value}</motion.span>}
            </AnimatePresence>
          </div>
        ))}
      </div>
    </div>
  );
}

function Hero() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y1 = useTransform(scrollYProgress, [0, 1], [0, 150]);
  const y2 = useTransform(scrollYProgress, [0, 1], [0, -60]);
  return (
    <section ref={ref} className="relative overflow-hidden">
      <motion.div style={{ y: y1 }} className="pointer-events-none absolute -top-48 right-[-12%] w-[760px] h-[640px] rounded-full bg-[radial-gradient(closest-side,rgba(78,41,238,.16),transparent)]" />
      <motion.div style={{ y: y1 }} className="pointer-events-none absolute top-[45%] -left-48 w-[560px] h-[520px] rounded-full bg-[radial-gradient(closest-side,rgba(189,226,255,.9),transparent)]" />
      <div className="relative max-w-[1320px] mx-auto px-5 md:px-8 pt-14 md:pt-24 pb-20 md:pb-28 grid grid-cols-1 lg:grid-cols-[1.08fr_.92fr] gap-12 items-center">
        <div>
          <motion.p className="mono text-[12px] uppercase text-violet" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: .8 }}>For Stardex's Founding Engineer role</motion.p>
          <h1 className="kin mt-5 text-[clamp(46px,6.6vw,98px)]">
            {"Call notes in.".split(" ").map((w, i) => word(w, i))}
            <br />
            {"A clean".split(" ").map((w, i) => word(w, i + 3))}
            {word("record", 5, "serif italic font-normal text-violet tracking-[-0.03em]")}
            {word("out.", 6)}
          </h1>
          <motion.p className="mt-7 text-[18px] md:text-[20px] text-mute max-w-[50ch] leading-relaxed" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, delay: .7, ease: easeOut }}>
            Your homepage shows Dex answering "what are his comp expectations?" from the last interview notes. I built a small version of that loop to learn it: debrief in, fields out, every value linked to the line it came from, and a client update that leaves the internal stuff out.
          </motion.p>
          <motion.div className="mt-9 flex flex-wrap gap-3" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, delay: .85, ease: easeOut }}>
            <a href="#desk" className="btn btn-p">Try the desk <Arrow className="w-4 h-4" /></a>
            <a href="#me" className="btn btn-ghost">About me</a>
          </motion.div>
        </div>
        <motion.div style={{ y: y2 }} initial={{ opacity: 0, y: 30, filter: "blur(12px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ duration: 1.2, delay: .4, ease: easeOut }}>
          <LiveRead />
          <p className="mt-3 mono text-[11px] text-soft">Live: the same rules as the desk below, reading one field at a time</p>
        </motion.div>
      </div>
    </section>
  );
}

const SHOTS = [["s1", "stardex.com"], ["s2", "Customers"], ["s3", "Pricing"], ["s4", "Help docs: Scorecards"], ["s5", "Your own jobs board"], ["s6", "About"]];
function Marquee() {
  const row = [...SHOTS, ...SHOTS];
  return (
    <section className="border-y border-line py-10 overflow-hidden bg-white/50">
      <p className="max-w-[1320px] mx-auto px-5 md:px-8 mono text-[12px] uppercase text-soft">Read before building: stardex.com and docs.stardex.com</p>
      <div className="mt-6 flex w-max gap-5 marq">
        {row.map(([f, l], i) => (
          <figure key={i} className="w-[300px] md:w-[420px] shrink-0">
            <img src={`./img/${f}.jpg`} alt={i < SHOTS.length ? `Stardex page: ${l}` : ""} loading="lazy" className="w-full aspect-[16/10] object-cover object-top rounded-lg border border-line" />
            <figcaption className="mt-2 text-[13px] text-mute">{l}</figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

const HOW = [
  ["Every value keeps its source", "Each field stores the exact characters it was read from. Click a field and the line lights up in the notes, the way a recruiter would want to check before a client call."],
  ["A number's job comes from its neighbours", "\"Wants $340k and won't move below $320k\" gives two different fields. The words just before and after each amount decide whether it's today's pay, the ask, the floor, the bonus or equity."],
  ["Three ways of writing, one record", "Full sentences, Indian CTC shorthand (42 LPA fixed plus 10 LPA variable) and bullet scraps typed between calls all land in the same fields."],
  ["Gaps stay gaps", "If the notes don't say it, the field says \"not in the notes\" and Ask says it's worth asking on the next call. Nothing is guessed."],
  ["The client sees less than you do", "Risks like a likely counter-offer stay internal. Comp and rival processes go in only when you tick them, and Blind hides the name and employer."],
  ["Rules here, a model in the real thing", "This runs on plain rules so it works offline and can be tested: eight tests over the three debriefs. In Stardex, Dex reads far better; what carries over is the record shape, the citations and the client-safe rules."],
];
function How() {
  return (
    <section className="border-t border-line">
      <div className="max-w-[1320px] mx-auto px-5 md:px-8 py-20 md:py-28">
        <Reveal>
          <p className="mono text-[12px] uppercase text-violet">How it reads</p>
          <h2 className="kin mt-4 text-[clamp(36px,5.2vw,70px)] max-w-[17ch]">Six rules, all <span className="serif italic font-normal text-violet tracking-[-0.03em]">checkable</span>.</h2>
        </Reveal>
        <ol className="mt-12 border-t border-line">
          {HOW.map(([h, t], i) => (
            <Reveal key={h} delay={i * .04}>
              <li className="grid grid-cols-[44px_1fr] md:grid-cols-[80px_360px_1fr] gap-x-4 gap-y-1 py-6 border-b border-line">
                <span className="mono text-[13px] text-violet pt-1">0{i + 1}</span>
                <h3 className="text-[19px] font-semibold tracking-[-0.02em]">{h}</h3>
                <p className="col-start-2 md:col-start-3 text-[16px] text-mute leading-relaxed">{t}</p>
              </li>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}

const ROLE = [
  ["I've sat on the other side of the call", "I've run 600+ interviews and done 20,000+ one-to-one consultations, starting in sales at Go Shoonya at 15. I know what gets lost between the call and the CRM."],
  ["Five years of React and Node", "React, Next.js and NestJS in production. At Soul Yatri I built the Jyotish app, now used by 5,000 astrologers."],
  ["AI plumbing is my day job", "AI automations, WhatsApp API flows and MCP servers. At Taiuo Tech I worked on an AI skin app across FastAPI, Next.js and Expo."],
  ["Honest about the gap", "I'm 20 and a B.Tech AI student at NMIMS, so my years are in shipping, not in a big team. I'm happy to start with a paid trial week to show it."],
];
function Role() {
  return (
    <section id="me" className="border-t border-line bg-[#e6edf6]">
      <div className="max-w-[1320px] mx-auto px-5 md:px-8 py-20 md:py-28">
        <Reveal>
          <p className="mono text-[12px] uppercase text-violet">Why me</p>
          <h2 className="kin mt-4 text-[clamp(36px,5.2vw,70px)] max-w-[17ch]">Recruiting is a job I've <span className="serif italic font-normal text-violet tracking-[-0.03em]">done</span>, not just read about.</h2>
        </Reveal>
        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-4">
          {ROLE.map(([h, t], i) => (
            <Reveal key={h} delay={i * .05} className="frame p-6 md:p-8">
              <h3 className="text-[20px] font-semibold tracking-[-0.02em]">{h}</h3>
              <p className="mt-2 text-[16px] text-mute leading-relaxed">{t}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function Final() {
  return (
    <section className="relative overflow-hidden border-t border-line">
      <div className="pointer-events-none absolute -bottom-72 left-1/2 -translate-x-1/2 w-[1000px] h-[600px] rounded-full bg-[radial-gradient(closest-side,rgba(78,41,238,.18),transparent)]" />
      <div className="relative max-w-[1320px] mx-auto px-5 md:px-8 py-24 md:py-32">
        <Reveal>
          <h2 className="kin text-[clamp(48px,8vw,116px)] max-w-[13ch]">Let me build the <span className="serif italic font-normal text-violet tracking-[-0.03em]">real</span> one with you.</h2>
          <p className="mt-6 text-[18px] text-mute max-w-[58ch]">I'm Dhruv Paleja, 20, from Mumbai. I've applied for the Founding Engineer role on your jobs page, I'm happy to work US hours, and I can join immediately.</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <a href="mailto:chindhru@gmail.com?subject=Stardex%20Founding%20Engineer" className="btn btn-p">chindhru@gmail.com <Arrow className="w-4 h-4" /></a>
            <a href={REPO} className="btn btn-ghost">The code</a>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export default function App() {
  return (
    <>
      <SmoothScroll />
      <div className="bg-ink text-white text-[13px] text-center px-4 py-2.5 mono">Not Stardex's website. A job sample by Dhruv Paleja for the Founding Engineer role.</div>
      <div className="sticky top-0 z-30 bg-bg/85 backdrop-blur border-b border-line">
        <div className="max-w-[1320px] mx-auto px-5 md:px-8 h-14 flex items-center justify-between gap-3">
          <span className="text-[15px] font-semibold tracking-[-0.02em] whitespace-nowrap">Debrief desk <span className="hidden sm:inline text-mute font-normal">for Stardex</span></span>
          <nav className="flex items-center gap-5 text-[14px]">
            <a href="#desk" className="hidden sm:inline text-mute hover:text-ink">Try it</a>
            <a href="#me" className="btn btn-p !py-2 whitespace-nowrap">About me</a>
          </nav>
        </div>
      </div>
      <main>
        <Hero />
        <Marquee />
        <Desk />
        <How />
        <Role />
        <Final />
      </main>
      <footer className="max-w-[1320px] mx-auto px-5 md:px-8 py-8 mono text-[12px] text-mute border-t border-line">Made by Dhruv Paleja as a job sample. Not affiliated with Stardex. The people and companies in the sample debriefs are made up. Page screenshots are from stardex.com and docs.stardex.com.</footer>
    </>
  );
}
