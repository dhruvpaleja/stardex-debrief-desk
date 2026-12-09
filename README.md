# Debrief desk for Stardex

A job sample by Dhruv Paleja for Stardex's Founding Engineer role. Not Stardex's website and not affiliated with Stardex.

Paste interview notes and get a candidate record:

- 20 fields (comp today / ask / floor, bonus, equity, notice, start, location, work arrangement, relocation, other processes, why they'd move, next step), each linked to the exact characters it was read from
- Ask: plain-English answers to the questions asked before a client call, with the lines they came from
- Client update: risks never go in; comp and rival processes only when ticked; Blind hides name and employer
- The record as custom fields with Stardex data types, copyable as CSV

It runs on plain rules (`kit/extract.js`), entirely in the browser, so it can be tested: `npm test` runs 8 tests over three made-up debriefs written three ways (full sentences, Indian CTC shorthand, bullet scraps). The people and companies in the samples are fictional.

```
npm install
npm test
npm run dev
```
