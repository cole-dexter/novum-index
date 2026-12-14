# Novum Index

**Live Tracker:** **[https://novumindex.org](https://novumindex.org)** · **[AI Systems & Model Leaderboard](https://novumindex.org/models)** · **[10 Research Topic Guides](https://novumindex.org/topics)** · **[Scoring Methodology](https://novumindex.org/methodology)** · **[Zero-JS AI / Bot Edition](https://novumindex.org/ai)** · **[`llms.txt`](https://novumindex.org/llms.txt)**

**An open-source (MIT), primary-source-verified ledger, 4-axis impact ranking, and interactive scientific cartography tracking 517 AI-assisted and autonomous breakthroughs across Mathematics, Computer Science, Physics, Biology, and Chemistry/Materials (1969–2026).**

> Named after *novum* (Latin for *"the genuinely new thing"*, honoring Francis Bacon’s 1620 *Novum Organum* as AI becomes science’s new instrument), **Novum Index** exclusively tracks AI-assisted and AI-led scientific discoveries—separating machine-checked proofs in Lean 4, Coq, Isabelle/HOL, and SAT (`112` entries) and peer-reviewed *Nature* / *Science* landmarks (`258` entries) from active preprints (`141` entries) and contested claims (`6` entries).

[![Novum Index — Plate I Scientific Cartography](./public/og-card.jpg)](https://novumindex.org/?view=plate)

## Curated Research Topic & Question Trackers

Direct, citation-ready digests compiled automatically from the live corpus (available in both zero-JS HTML and `.md` Markdown):

- **[Open Math Problems & Conjectures Solved by AI](https://novumindex.org/topics/math-problems-solved-by-ai)** ([`.md`](https://novumindex.org/topics/math-problems-solved-by-ai.md)) — 133 named open mathematical conjectures resolved or refuted with AI
- **[Erdős Problems Solved by AI](https://novumindex.org/topics/erdos-problems-solved-by-ai)** ([`.md`](https://novumindex.org/topics/erdos-problems-solved-by-ai.md)) — Verified tracker from SAT discrepancy proofs to GPT-5/6, Claude, Aletheia & Aristotle
- **[AI & the Millennium Prize Problems](https://novumindex.org/topics/millennium-prize-problems-ai)** ([`.md`](https://novumindex.org/topics/millennium-prize-problems-ai.md)) — Verification-graded dossiers on RH/ERH, Navier–Stokes, 3D Euler, Yang–Mills, 4D Poincaré & abc/Vojta
- **[Formally Verified AI Proofs in Lean 4, Coq, Isabelle & SAT](https://novumindex.org/topics/lean-formal-verification-ai-proofs)** ([`.md`](https://novumindex.org/topics/lean-formal-verification-ai-proofs.md)) — All 112 machine-checked breakthroughs
- **[OpenAI vs. Anthropic Claude vs. Google DeepMind in Science](https://novumindex.org/topics/openai-vs-anthropic-vs-deepmind-science)** ([`.md`](https://novumindex.org/topics/openai-vs-anthropic-vs-deepmind-science.md)) — Fractional-attribution model & lab leaderboard
- **[Autonomous AI Scientific Discoveries](https://novumindex.org/topics/autonomous-ai-scientific-discoveries)** ([`.md`](https://novumindex.org/topics/autonomous-ai-scientific-discoveries.md)) — 188 breakthroughs generated via autonomous search, RL, evolutionary coding & multi-agent provers
- **[AI in Biology, Medicine & Protein Design](https://novumindex.org/topics/ai-biology-medicine-protein-design)** ([`.md`](https://novumindex.org/topics/ai-biology-medicine-protein-design.md)) — 131 milestones across AlphaFold, RFdiffusion, LuxSit, Evo, connectomics & clinical trials
- **[AI in Physics & Quantum Computing](https://novumindex.org/topics/ai-physics-quantum-computing)** ([`.md`](https://novumindex.org/topics/ai-physics-quantum-computing.md)) — 94 milestones across RL-QEC, SIC-POVMs, MUBs, fusion control, astrophysics & Earth-system AI
- **[AI in Chemistry & Materials Discovery](https://novumindex.org/topics/ai-chemistry-materials-discovery)** ([`.md`](https://novumindex.org/topics/ai-chemistry-materials-discovery.md)) — 60 milestones across ML force fields, GNoME, MatterGen, electrolytes & robotic catalysis
- **[AI-Discovered Errors in Scientific Literature & Verifier Audits](https://novumindex.org/topics/ai-errors-in-scientific-papers-audits)** ([`.md`](https://novumindex.org/topics/ai-errors-in-scientific-papers-audits.md)) — 8 companion 3-stage audit funnels (MIT 6-kernel Lean audit, DeepMind PaperLib, FuzzTLA, ETH, Refine)

## Key Features

- **517 Verified AI Breakthroughs Across 57 Years (`1969–2026`)**: Tracks `182` cracked open problems totaling `8,841` cumulative human years unsolved, calibrated against `145` historical symbolic, formal-verification, and early neural anchor milestones (`SAM V` 1969 through `AlphaFold 2`, `Liquid Tensor Experiment`, and `Coq BB(5)`).
- **AI Systems & Model Rankings Ledger ([`/models`](https://novumindex.org/models))**: Compares cumulative impact, fractional volume (`1/k` credit), average quality, peak score, formal verification rate, and autonomy across `229` model families, `344` models, `6` architecture classes, and `198` research labs.
- **Interactive Rubric Weight Tuner**: Re-weight **Foundational Depth (35%)**, **Cross-Field Ripple (25%)**, **Verification & Rigor (20%)**, and **Discovery Velocity (20%)** live and share custom URLs (`?w=35,25,20,20`).
- **Interactive Visualization Suite**:
  - **Plate I — Interactive Scientific Cartography ([`/?view=plate`](https://novumindex.org/?view=plate))**: 14 closed-form analytical curves (Riemann & ERH critical line, Poincaré disk, Mordell–Vojta Diophantine foliation, Bernoulli lemniscate, Navier–Stokes vortices, AlphaFold double helix, Evo capsid, Bravais lattice) encoding all 517 breakthroughs and 8 audit verniers with `1969–2026` time-lapse playback.
  - **Impact × Time Landscape ([`/?view=timeline`](https://novumindex.org/?view=timeline))**, **Acceleration & Paradigm Shift Curve ([`/?view=velocity`](https://novumindex.org/?view=velocity))**, **Catalyst Lineage DAG ([`/?view=lineage`](https://novumindex.org/?view=lineage))**, and **Companion Literature & Verifier Audit Ledger ([`/?view=audits`](https://novumindex.org/?view=audits))**.

## Quick Start

```bash
npm install
npm run validate   # Validates data/meta.json, data/audits.json & data/entries/<year>/<id>.json
npm run dev        # Compiles JSON + AI/bot endpoints to public/ and starts local Vite dev server
npm run plate      # Regenerates public/plate-i.svg, src/components/plateSvg.js & public/og-card.jpg
npm run build      # Compiles data, topic hubs, static dossiers, Vite bundle & SSR SEO pre-rendering
```

## AI, Bot & Machine-Readable Endpoints

Every build compiles a zero-JavaScript, CORS-enabled (`Access-Control-Allow-Origin: *`) machine-accessibility layer:

- **Zero-JS Static HTML Edition**: [`https://novumindex.org/ai`](https://novumindex.org/ai) (`Schema.org/Dataset` JSON-LD)
- **LLMs.txt & Full Markdown Corpus**: [`/llms.txt`](https://novumindex.org/llms.txt) and [`/llms-full.txt`](https://novumindex.org/llms-full.txt)
- **Per-Breakthrough Static Pages & Markdown**: `/entries/<id>` (`Schema.org/ScholarlyArticle` JSON-LD) and `/entries/<id>.md`
- **Open JSON & OpenAPI 3.1**: [`/data/breakthroughs.json`](https://novumindex.org/data/breakthroughs.json), [`/data/index.json`](https://novumindex.org/data/index.json), [`/data/models.json`](https://novumindex.org/data/models.json), [`/data/audits.json`](https://novumindex.org/data/audits.json), [`/data/schema.json`](https://novumindex.org/data/schema.json), and [`/openapi.json`](https://novumindex.org/openapi.json)
- **Feeds & Crawler Discovery**: [`/feed.xml`](https://novumindex.org/feed.xml) (Atom 1.0), [`/sitemap.xml`](https://novumindex.org/sitemap.xml) (`533` canonical URLs), and [`/robots.txt`](https://novumindex.org/robots.txt)

## Contributing a Breakthrough or Challenging a Score

- **No coding required**: Open a [Submit a Breakthrough](https://github.com/cole-dexter/novum-index/issues/new?template=submit-breakthrough.yml) or [Challenge a Score / Verification Status](https://github.com/cole-dexter/novum-index/issues/new?template=challenge-score.yml) issue.
- **Pull requests**: Add or edit a file under [`data/entries/`](./data/entries/) (`data/entries/<year>/<id>.json`), run `npm run validate`, and open a PR. See [CONTRIBUTING.md](./CONTRIBUTING.md) and [METHODOLOGY.md](./METHODOLOGY.md).

## License

[MIT](./LICENSE)
