/**
 * High-Intent SEO & Generative Engine Optimization (GEO / AEO) Topic & Question Hubs.
 *
 * Generates:
 *   - public/topics.html               Directory of all high-intent AI-for-science topic trackers
 *   - public/topics/<slug>.html        Zero-JS static HTML hub pages with Answer-First summaries,
 *                                      comparison tables, ranked entries, BreadcrumbList, ItemList & FAQPage JSON-LD
 *   - public/topics/<slug>.md          Clean Markdown companions for LLM chat search & RAG retrievers
 */
import fs from 'node:fs';
import path from 'node:path';
import { escapeHtml, formatDate } from '../src/scoring.js';
import { formatVolume } from '../src/modelAnalytics.js';

const SITE_URL = 'https://novumindex.org';
const REPO_URL = 'https://github.com/cole-dexter/novum-index';

export function getTopicDefinitions({ ranked, stats, topFamilies, topLabs, audits, meta }) {
  const mathOpen = ranked.filter(
    (b) => b.discipline === 'Mathematics' && typeof b.yearsUnsolved === 'number' && b.yearsUnsolved > 0
  );
  const mathOpenYears = mathOpen.reduce((s, b) => s + b.yearsUnsolved, 0);
  const mathVerified = mathOpen.filter((b) => b.verificationStatus === 'Formally Verified').length;

  const erdosEntries = ranked.filter((b) =>
    /erd[oő]s/i.test(`${b.title} ${b.shortTitle} ${b.whyItMatters} ${b.subfields.join(' ')}`)
  );
  const erdosYears = erdosEntries.reduce((s, b) => s + (b.yearsUnsolved || 0), 0);

  const millenniumEntries = ranked.filter((b) =>
    /millennium|riemann hypothesis|\berh\b|navier[–-]stokes|incompressible euler|yang[–-]mills|4d poincar[eé]|exotic.*sphere|birch.*swinnerton|\babc\b.*vojta|schanuel/i.test(
      `${b.title} ${b.subfields.join(' ')} ${b.whyItMatters}`
    )
  );

  const verifiedEntries = ranked.filter((b) => b.verificationStatus === 'Formally Verified');

  const frontierComparisonEntries = ranked
    .filter((b) =>
      /openai|gpt-|astra|claude|anthropic|deepmind|gemini|alphafold|alphaproof|alphaevolve|alphageometry|alphatensor|funsearch|gnome/i.test(
        `${b.aiSystem} ${b.institutions.join(' ')}`
      )
    )
    .slice(0, 80);

  const autonomousEntries = ranked.filter((b) => b.aiRole === 'Autonomous AI');
  const autonomous2026 = autonomousEntries.filter((b) => b.date.startsWith('2026')).length;

  const bioEntries = ranked.filter((b) => b.discipline === 'Biology & Medicine');
  const bioReviewed = bioEntries.filter((b) => b.verificationStatus === 'Peer-Reviewed').length;

  const physicsEntries = ranked.filter((b) => b.discipline === 'Physics & Quantum');
  const chemEntries = ranked.filter((b) => b.discipline === 'Chemistry & Materials');

  const auditLinkedEntries = ranked.filter((b) =>
    /paperlib|formal-papers|oss-fuzz|libcrux|crypto-weaknesses|autoformaliz|audit|lean/i.test(
      `${b.id} ${b.title} ${b.subfields.join(' ')}`
    )
  ).slice(0, 35);

  const gptFamily = topFamilies.find((f) => f.id === 'openai-gpt');
  const claudeFamily = topFamilies.find((f) => f.id === 'anthropic-claude');
  const geminiFamily = topFamilies.find((f) => f.id === 'google-gemini');

  return [
    {
      slug: 'math-problems-solved-by-ai',
      shortTitle: 'Math Problems Solved by AI',
      disciplineTag: 'Mathematics',
      title: `Open Math Problems & Conjectures Solved by AI (1969–2026): ${mathOpen.length} Verified Resolutions`,
      metaDescription: `Complete primary-source-verified list of ${mathOpen.length} open mathematical problems and conjectures resolved or refuted with AI (${mathOpenYears.toLocaleString('en-US')} cumulative years unsolved, ${mathVerified} formally verified in Lean/Coq/SAT).`,
      directAnswer: `As of ${meta.lastUpdated}, Novum Index tracks ${mathOpen.length} named open mathematical problems and conjectures resolved or disproved with substantive AI involvement across 1969–2026, representing ${mathOpenYears.toLocaleString('en-US')} cumulative human years unsolved. Of these ${mathOpen.length} resolutions, ${mathVerified} are machine-checked in formal proof kernels (Lean 4, Coq, Isabelle/HOL, or DRAT SAT certificates), spanning number theory, discrete geometry, combinatorics, algebra, topology, and nonlinear PDEs.`,
      filterUrl: '/?discipline=Mathematics&open=1',
      entries: mathOpen,
      faqs: [
        {
          q: 'How many open math problems has AI helped solve as of 2026?',
          a: `Novum Index documents ${mathOpen.length} named open mathematical problems and conjectures solved or refuted via autonomous or AI-assisted workflows through ${meta.lastUpdated} (out of ${stats.byDiscipline['Mathematics'] || 0} total indexed mathematics breakthroughs, which also include major Lean 4 formalizations of previously known theorems such as Fermat’s Last Theorem and the Classification of Finite Simple Groups).`,
        },
        {
          q: 'Which AI-solved math problems are formally verified in Lean 4 or Coq?',
          a: `${mathVerified} of the ${mathOpen.length} open mathematical resolutions carry machine-checked formal proofs (Formally Verified tier), including the Reinhardt conjecture optimal smoothed-octagon packing, Connes’s 1982 rigidity conjecture disproof, Köthe conjecture disproof, OpenAI’s Lean 4 formalizations of Extended Riemann Hypothesis / abc / Vojta / Schanuel (audited across 6 independent Lean kernels at MIT), and early SAT/ATP landmarks like Robbins’ conjecture.`,
        },
        {
          q: 'Does Novum Index separate peer-reviewed theorems from unrefereed AI math preprints?',
          a: 'Yes. Every mathematical entry is explicitly classified into one of four epistemic tiers—Formally Verified, Peer-Reviewed, Preprint / Active Review, or Contested / Partial—with candid caveats noting any axiomatized prerequisites, definition-alignment audits, or pending journal refereeing.',
        },
      ],
    },
    {
      slug: 'erdos-problems-solved-by-ai',
      shortTitle: 'Erdős Problems Solved by AI',
      disciplineTag: 'Mathematics',
      title: `Erdős Problems Solved by AI (${erdosEntries.length} Indexed Resolutions & Surveys, 2014–2026)`,
      metaDescription: `Verified tracker of Paul Erdős’s open problems solved or disproved by AI systems including GPT-5/6, Claude, Gemini/Aletheia, Aristotle, AlphaEvolve, and SAT solvers.`,
      directAnswer: `Through ${meta.lastUpdated}, Novum Index tracks ${erdosEntries.length} landmark breakthroughs and systematic sweeps resolving open problems posed by Paul Erdős (${erdosYears.toLocaleString('en-US')}+ cumulative years open across individually tracked conjectures). Beginning with SAT-solver resolution of the Erdős Discrepancy Conjecture (2014) and igniting into a neural-symbolic surge after GPT-5 Pro’s prime-density insight on Erdős Problem #848 (November 2025), frontier reasoning LLMs paired with Lean 4 (GPT-5.2/6, Claude, Google DeepMind Aletheia, Harmonic Aristotle) have settled dozens of long-standing Erdős problems across additive number theory, extremal combinatorics, and discrete geometry.`,
      filterUrl: '/?q=Erd%C5%91s',
      entries: erdosEntries,
      faqs: [
        {
          q: 'What started the 2025–2026 wave of AI solving Erdős problems?',
          a: 'The watershed moment was November 2025, when Mehtaab Sawhney and Mark Sellke resolved Erdős Problem #848 (open for 33 years) after GPT-5 Pro generated the decisive prime-square modular density constraint (arXiv:2511.16072), followed in early 2026 by fully autonomous GPT + Lean 4 (Aristotle) and DeepMind Aletheia sweeps audited on Terence Tao and Thomas Bloom’s erdosproblems.com ledger.',
        },
        {
          q: 'Are all claimed AI solutions to Erdős problems genuine breakthroughs?',
          a: 'No—community audits on erdosproblems.com and DeepMind’s Aletheia survey revealed that some early viral claims merely rediscovered obscure existing literature or solved trivially under-specified problem variants. Novum Index filters strictly for verified new mathematical resolutions and documents literature-overlap caveats transparently.',
        },
      ],
    },
    {
      slug: 'millennium-prize-problems-ai',
      shortTitle: 'Millennium Prize & Century Conjectures',
      disciplineTag: 'Mathematics',
      title: 'AI & the Millennium Prize Problems: Riemann Hypothesis, Navier–Stokes, Euler, Poincaré & abc Tracker',
      metaDescription: 'Objective, verification-graded tracker of 2026 AI proofs and claims targeting Clay Millennium Prize Problems and century-scale conjectures (RH, ERH, Navier–Stokes, 3D Euler, Yang–Mills, 4D Poincaré, abc/Vojta).',
      directAnswer: `In late 2026, frontier neuro-symbolic AI systems produced unprecedented formalizations and preprints targeting Clay Millennium Prize Problems and century-old conjectures—tracked across ${millenniumEntries.length} dedicated dossiers on Novum Index. Crucially, verification rigor varies sharply by problem: OpenAI’s 1.86-million-line Lean 4 libraries for the Extended Riemann Hypothesis, abc/Vojta, and Schanuel passed MIT’s independent 6-kernel audit (December 2026) pending human definition-alignment review, whereas the unforced 3D Navier–Stokes finite-time blow-up claim awaits public release of its numerical interval-arithmetic certificate.`,
      filterUrl: '/?q=Millennium',
      entries: millenniumEntries,
      faqs: [
        {
          q: 'Has AI officially won a Clay Millennium Prize as of December 2026?',
          a: 'No official Clay Mathematics Institute prize has been awarded yet, because Clay rules require publication in a qualifying refereed mathematics journal and a two-year broad community acceptance period. However, several 2026 releases—most notably machine-checked Lean 4 proofs for the Riemann Hypothesis / Extended RH and analytical + Lean blow-up constructions for 3D fluid equations—are under intensive specialist audit.',
        },
        {
          q: 'What is the difference between formal kernel verification and full mathematical acceptance on Millennium claims?',
          a: 'Independent multi-kernel verification (such as MIT professor Andrew Sutherland’s Dec 2026 audit using lean4lean, nanoda, con-leche, and leanchecker-paranoid) guarantees 100% logical soundness with zero sorrys or custom axioms from the stated Lean definitions, while human domain specialists still audit whether every formal definition faithfully matches the classical conjecture without subtle edge-case restrictions.',
        },
      ],
    },
    {
      slug: 'lean-formal-verification-ai-proofs',
      shortTitle: 'Lean 4 & Formal Verification Proofs',
      disciplineTag: 'Mathematics & CS',
      title: `Formally Verified AI Proofs in Lean 4, Coq, Isabelle & SAT (${verifiedEntries.length} Machine-Checked Breakthroughs)`,
      metaDescription: `Explore all ${verifiedEntries.length} machine-checked, formally verified AI breakthroughs in Lean 4, Mathlib, Coq, Isabelle/HOL, and DRAT/LRAT SAT verification tracked by Novum Index.`,
      directAnswer: `Novum Index catalogs ${verifiedEntries.length} breakthroughs in its highest epistemic tier—Formally Verified—meaning every core theorem or certificate has been machine-checked by a formal proof kernel (predominantly Lean 4 + Mathlib, alongside Coq, Isabelle/HOL, HOL Light, and verified DRAT/LRAT SAT checkers). Driven by neuro-symbolic loops pairing frontier reasoning LLMs with Lean 4 compiler feedback, formally verified discoveries surged from historical multi-year human-assisted milestones (Four Color Coq 2005, CompCert 2006, seL4 2009, Flyspeck 2014, Liquid Tensor 2022) to over 95 machine-checked breakthroughs in 2026 alone.`,
      filterUrl: '/?status=Formally+Verified',
      entries: verifiedEntries,
      faqs: [
        {
          q: 'Why is Lean 4 so central to 2025–2026 AI mathematical discovery?',
          a: 'Lean 4 and its unified Mathlib library act as an infallible step-by-step reward environment and hallucination filter: neural models can explore aggressive proof strategies at high speed while the Lean kernel rejects any invalid logical leap, turning theorem proving into closed-loop search.',
        },
        {
          q: 'Can a formally verified Lean 4 proof still contain errors?',
          a: 'A sound proof kernel eliminates logical deduction errors, provided no extra axioms or sorry placeholders are used. The remaining risk is specification mismatch—formalizing a slightly different or vacuously satisfied theorem statement—which is why Novum Index tracks independent multi-kernel and specification audits (such as MIT’s 6-kernel audit and lake comparator checks).',
        },
      ],
    },
    {
      slug: 'openai-vs-anthropic-vs-deepmind-science',
      shortTitle: 'OpenAI vs. Anthropic vs. DeepMind in Science',
      disciplineTag: 'AI Systems Comparison',
      title: 'OpenAI vs. Anthropic Claude vs. Google DeepMind: Scientific Breakthroughs Leaderboard (2026)',
      metaDescription: 'Data-driven comparison of OpenAI (GPT / Astra), Anthropic (Claude), Google DeepMind (AlphaFold, Gemini, AlphaProof, AlphaEvolve), UW IPD (RFdiffusion), and academic AI systems across 517 verified scientific breakthroughs.',
      directAnswer: `Under Novum Index’s Nature Index–style fractional attribution (1/k credit split on multi-model discoveries across ${stats.total} verified breakthroughs), OpenAI’s GPT lineage ranks #1 in cumulative scientific impact (${gptFamily ? gptFamily.cumulativeImpact.toFixed(1) : '8,900+'} impact across ${gptFamily ? gptFamily.rawCount : '120+'} breakthroughs; ${gptFamily ? gptFamily.verifiedRate : 34}% formally verified), Anthropic’s Claude lineage ranks #2 (${claudeFamily ? claudeFamily.cumulativeImpact.toFixed(1) : '5,100+'} impact across ${claudeFamily ? claudeFamily.rawCount : '75+'} breakthroughs; ${claudeFamily ? claudeFamily.verifiedRate : 45}% formally verified), and Google DeepMind’s combined ecosystem—spanning Gemini/Gemma (${geminiFamily ? geminiFamily.cumulativeImpact.toFixed(1) : '2,060+'}) plus specialized scientific engines AlphaFold, AlphaProof, AlphaEvolve, GNoME, and GraphCast—leads in peer-reviewed experimental science and highest single breakthrough score (AlphaFold 2 at 98.3/100).`,
      filterUrl: '/models',
      isModelComparison: true,
      topFamilies: topFamilies.slice(0, 20),
      topLabs: topLabs.slice(0, 15),
      entries: frontierComparisonEntries,
      faqs: [
        {
          q: 'Which AI lab has contributed the most scientific breakthroughs?',
          a: 'By cumulative fractional impact across individual model families, OpenAI’s GPT/Astra lineage leads on high-velocity 2026 pure mathematics and theoretical computer science proofs, Anthropic’s Claude lineage ranks second with a 45% formal verification rate and strong human-AI pair-proving landmarks, while Google DeepMind leads across peer-reviewed physical, biological, materials, and weather-forecasting foundation models (AlphaFold 2/3, GNoME, GraphCast, AlphaProof, AlphaEvolve, Willow RL-QEC).',
        },
        {
          q: 'How does Novum Index prevent double-counting when researchers use both Claude and GPT on the same discovery?',
          a: 'Novum Index uses fractional (1/k) attribution by default—identical to the Nature Index in bibliometrics—splitting credit equally across the k distinct AI systems documented in primary sources, while also offering a Full Presence toggle on the interactive /models leaderboard.',
        },
      ],
    },
    {
      slug: 'autonomous-ai-scientific-discoveries',
      shortTitle: 'Autonomous AI Scientific Discoveries',
      disciplineTag: 'All Disciplines',
      title: `Autonomous AI Scientific Discoveries: ${autonomousEntries.length} AI-Led Breakthroughs (${autonomous2026} in 2026)`,
      metaDescription: `Complete catalog of ${autonomousEntries.length} scientific and mathematical breakthroughs produced primarily by autonomous AI search, evolutionary coding loops, and multi-agent provers.`,
      directAnswer: `Can AI make genuinely new scientific discoveries autonomously? As of ${meta.lastUpdated}, Novum Index documents ${autonomousEntries.length} primary-source-verified breakthroughs classified as Autonomous AI (${Math.round((autonomousEntries.length / stats.total) * 100)}% of the entire 1969–2026 corpus, including ${autonomous2026} in 2026)—where automated theorem provers, evolutionary coding agents (FunSearch, AlphaEvolve), deep reinforcement learning (AlphaTensor, AlphaDev), robotic closed-loop chemists, or multi-agent neuro-symbolic systems discovered novel theorems, algorithms, antennas, organisms, or catalysts without step-by-step human steering.`,
      filterUrl: '/?role=Autonomous+AI',
      entries: autonomousEntries,
      faqs: [
        {
          q: 'How does Novum Index distinguish Autonomous AI from AI-Assisted breakthroughs?',
          a: 'An entry is tagged Autonomous AI only when primary sources show the core scientific artifact—such as a mathematical proof, counterexample, matrix algorithm, evolved spacecraft antenna, or robotic catalyst formulation—was generated by an automated search, RL, or multi-agent loop without human researchers supplying the key intermediate steps.',
        },
        {
          q: 'What was the earliest autonomous AI scientific discovery?',
          a: 'Early classical milestones include William McCune’s EQP autonomously proving the 63-year-old Robbins conjecture in 1996, NASA’s evolutionary algorithm designing the flight-qualified ST5 spacecraft antenna (2006), and Robot Scientist Adam autonomously formulating and experimentally testing yeast functional-genomics hypotheses (2009).',
        },
      ],
    },
    {
      slug: 'ai-biology-medicine-protein-design',
      shortTitle: 'AI in Biology, Medicine & Protein Design',
      disciplineTag: 'Biology & Medicine',
      title: `AI Breakthroughs in Biology, Medicine, Protein Design & Genomics (${bioEntries.length} Verified Milestones)`,
      metaDescription: `Ranked catalog of ${bioEntries.length} verified AI breakthroughs in structural biology, de novo protein & enzyme design, genomics, connectomics, drug discovery, and clinical medicine (${bioReviewed} peer-reviewed).`,
      directAnswer: `Novum Index tracks ${bioEntries.length} verified AI breakthroughs in Biology & Medicine (${bioReviewed} published in peer-reviewed journals such as Nature, Science, Cell, NEJM, and The Lancet). Major waves span atomic biomolecular structure prediction (AlphaFold 2/3, ESMFold, Cryo-EM reconstruction), de novo functional protein and enzyme design (RFdiffusion, ProteinMPNN, LuxSit luciferases, serine hydrolases, antivenoms, insulin agonists), generative genome design (Evo 2 viable bacteriophages), nanometer whole-brain connectomics (FlyWire, MaleCNS, MICrONS), single-cell perturbation manifolds (CellGemma, scDORI), and randomized clinical trials.`,
      filterUrl: '/?discipline=Biology+%26+Medicine',
      entries: bioEntries,
      faqs: [
        {
          q: 'What is the highest-ranked AI breakthrough in biology and medicine?',
          a: 'Google DeepMind’s AlphaFold 2 (2020, composite impact 98.3/100) holds the highest calibration benchmark across all experimental sciences in Novum Index, having solved the 50-year protein-structure prediction grand challenge and unlocked over 200 million predicted structures worldwide.',
        },
        {
          q: 'Has AI designed completely new functional proteins, enzymes, and viruses verified in wet labs?',
          a: 'Yes—peer-reviewed wet-lab validations indexed here include de novo bioluminescent luciferases (LuxSit, Nature 2023), multi-step serine hydrolases (Science 2025), neutralizing snake-bite antivenom proteins (Nature 2025), receptor-specific insulin agonists (2026), and viable AI-generated bacteriophage genomes (Evo, 2026).',
        },
      ],
    },
    {
      slug: 'ai-physics-quantum-computing',
      shortTitle: 'AI in Physics & Quantum Computing',
      disciplineTag: 'Physics & Quantum',
      title: `AI Breakthroughs in Physics, Quantum Computing, Astrophysics & Fluid Dynamics (${physicsEntries.length} Milestones)`,
      metaDescription: `Explore ${physicsEntries.length} verified AI breakthroughs across quantum error correction, quantum foundations (SIC-POVMs, MUBs), fusion plasma control, particle physics, astrophysics, and weather/climate physics.`,
      directAnswer: `Novum Index records ${physicsEntries.length} AI-enabled breakthroughs in Physics & Quantum science through ${meta.lastUpdated}. Key frontiers include below-threshold reinforcement-learning quantum error correction (Willow RL-QEC) and quantum measurement theory (all-dimension SIC-POVM existence, dimension-6 MUB classification N(6)=3, magic-state stabilizer rank), magnetic tokamak fusion plasma control, global weather and hybrid climate physics (GraphCast, GenCast, NeuralGCM), LHC/NNPDF4.0 intrinsic charm discovery, IceCube’s first Milky Way neutrino map, and AI-discovered gravitational-wave detector designs.`,
      filterUrl: '/?discipline=Physics+%26+Quantum',
      entries: physicsEntries,
      faqs: [
        {
          q: 'How is AI advancing quantum computing and quantum information theory?',
          a: 'AI contributes on both the hardware-control and theoretical fronts: deep reinforcement learning decodes and stabilizes surface-code qubits below the fault-tolerance threshold, while neuro-symbolic LLM + interval/Lean pipelines settled 27-year-old open problems on symmetric informationally complete quantum measurements (SIC-POVMs) and mutually unbiased bases in dimension 6.',
        },
      ],
    },
    {
      slug: 'ai-chemistry-materials-discovery',
      shortTitle: 'AI in Chemistry & Materials Science',
      disciplineTag: 'Chemistry & Materials',
      title: `AI Breakthroughs in Chemistry, Materials Science, Batteries & Catalysis (${chemEntries.length} Milestones)`,
      metaDescription: `Catalog of ${chemEntries.length} verified AI breakthroughs in crystal structure discovery, universal ML force fields, solid-state electrolytes, MOFs, organic synthesis, and autonomous robotic chemistry.`,
      directAnswer: `Novum Index indexes ${chemEntries.length} verified AI breakthroughs in Chemistry & Materials Science (1976–2026), tracing the arc from Meta-DENDRAL’s mass-spectrometry rule induction and Behler–Parrinello neural interatomic potentials (2007) to universal periodic-table force fields (M3GNet, MACE), crystal stability & generative materials discovery (GNoME’s 2.2M stable crystals, MatterGen), solid-state lithium battery electrolytes, retrosynthesis (3N-MCTS), and closed-loop autonomous AI chemists synthesizing record high-entropy electrocatalysts in JACS (2026).`,
      filterUrl: '/?discipline=Chemistry+%26+Materials',
      entries: chemEntries,
      faqs: [
        {
          q: 'Are AI-predicted materials and catalysts physically synthesized or only simulated?',
          a: 'Novum Index explicitly documents experimental synthesis vs. in-silico DFT validation in every dossier’s caveats and Verification & Rigor score—highlighting wet-lab and device-verified discoveries such as 22%-EQE TADF OLEDs, autonomous A-Lab / AI-Chemist synthesized catalysts, and experimentally tested solid-state Li-ion conductors.',
        },
      ],
    },
    {
      slug: 'ai-errors-in-scientific-papers-audits',
      shortTitle: 'AI Audits of Scientific Papers & Verifiers',
      disciplineTag: 'Literature & Verifier Audits',
      title: `AI-Discovered Errors in Scientific Literature & Formal-Verifier Audits (${audits.length} Major Campaigns)`,
      metaDescription: `Structured 3-stage audit ledger tracking AI scans of published scientific papers and formal proof checkers: MIT 6-kernel Lean audit (1.86M lines), DeepMind PaperLib (27,939 papers), FuzzTLA, ETH Math Audit, and Refine Economics Audit.`,
      directAnswer: `How many errors has AI actually found in published scientific papers and formal verifiers? To separate viral social-media claims from confirmed errata, Novum Index maintains a dedicated Companion Audit Ledger tracking ${audits.length} large-scale campaigns across three strict funnel stages: Scanned Volume → AI-Flagged Discrepancies → Human-Confirmed Source Errors. Standout results include MIT’s December 2026 6-kernel audit of 1.86 million lines of OpenAI Lean 4 proofs (8,263 modules checked across lean4lean, nanoda, con-leche, and leanchecker-paranoid), FuzzTLA’s discovery of 110 confirmed bugs (22 soundness bugs) in TLA+ model checkers, systematic error audits in math and economics papers, and Google DeepMind’s autoformalization of 27,939 arXiv papers into Lean 4.`,
      filterUrl: '/?view=audits',
      isAuditHub: true,
      audits,
      entries: auditLinkedEntries,
      faqs: [
        {
          q: 'Did Google DeepMind’s formal-papers project really find AI-discovered errors in math papers back to the 1700s?',
          a: 'No—as documented in Novum Index’s audit caveat, despite viral December 2026 social posts claiming errors dating back to the 1700s, all 19 pre-2004 repositories in google-deepmind/formal-papers hold 0 papers (the 27,939 formalized papers are predominantly 2004–2026 arXiv preprints), and DeepMind’s own README notes that discrepancy logs usually reflect LLM autoformalization translation slips rather than confirmed errors in the original human papers.',
        },
        {
          q: 'Why does Novum Index separate Literature Audits from the main 517 Breakthroughs leaderboard?',
          a: 'Bulk autoformalization sweeps and literature bug-hunting campaigns operate over thousands of existing papers rather than establishing a single standalone scientific theorem or physical discovery; tracking them in a dedicated 3-stage funnel (Scanned → Flagged → Human-Confirmed) prevents metric distortion while preserving complete transparency.',
        },
      ],
    },
  ];
}

export function buildTopicsPages({
  publicDir,
  meta,
  ranked,
  stats,
  topFamilies,
  topLabs,
  audits,
  botPageStyles,
}) {
  const topicsDir = path.join(publicDir, 'topics');
  fs.rmSync(topicsDir, { recursive: true, force: true });
  fs.mkdirSync(topicsDir, { recursive: true });

  const topics = getTopicDefinitions({ ranked, stats, topFamilies, topLabs, audits, meta });

  for (const t of topics) {
    const canonicalUrl = `${SITE_URL}/topics/${t.slug}`;
    const jsonLd = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Novum Index', item: `${SITE_URL}/` },
            { '@type': 'ListItem', position: 2, name: 'Research Topics', item: `${SITE_URL}/topics` },
            { '@type': 'ListItem', position: 3, name: t.shortTitle, item: canonicalUrl },
          ],
        },
        {
          '@type': 'CollectionPage',
          '@id': canonicalUrl,
          url: canonicalUrl,
          name: t.title,
          description: t.metaDescription,
          dateModified: meta.lastUpdated,
          isPartOf: { '@type': 'WebSite', name: 'Novum Index', url: `${SITE_URL}/` },
          mainEntity: {
            '@type': 'ItemList',
            numberOfItems: t.entries.length,
            itemListOrder: 'https://schema.org/ItemListOrderDescending',
            itemListElement: t.entries.slice(0, 50).map((b, idx) => ({
              '@type': 'ListItem',
              position: idx + 1,
              url: `${SITE_URL}/entries/${b.id}`,
              name: `${b.title} (${b.date}, Composite Impact ${b.compositeScore.toFixed(1)}/100)`,
            })),
          },
        },
        {
          '@type': 'FAQPage',
          mainEntity: t.faqs.map((f) => ({
            '@type': 'Question',
            name: f.q,
            acceptedAnswer: {
              '@type': 'Answer',
              text: f.a,
            },
          })),
        },
      ],
    };

    const comparisonHtml = t.isModelComparison
      ? `
      <h2>Head-to-Head AI Model Families Leaderboard (Top 20, Fractional Credit)</h2>
      <div class="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Rank</th>
              <th>AI Model Family</th>
              <th>Primary Lab</th>
              <th>Architecture</th>
              <th>Cum. Impact</th>
              <th>Frac. Vol (Raw)</th>
              <th>Avg</th>
              <th>Peak</th>
              <th>Verified</th>
              <th>Autonomous</th>
            </tr>
          </thead>
          <tbody>
            ${t.topFamilies
              .map(
                (r) => `<tr>
              <td class="mono">#${r.rank}</td>
              <td><strong>${escapeHtml(r.name)}</strong></td>
              <td>${escapeHtml(r.primaryLab)}</td>
              <td>${escapeHtml(r.dominantArchitecture)}</td>
              <td class="mono"><strong>${r.cumulativeImpact.toFixed(1)}</strong></td>
              <td class="mono">${formatVolume(r.volume)} (${r.rawCount})</td>
              <td class="mono">${r.avgImpact.toFixed(1)}</td>
              <td class="mono">${r.peakImpact.toFixed(1)}</td>
              <td class="mono">${r.verifiedRate}%</td>
              <td class="mono">${r.autonomousRate}%</td>
            </tr>`
              )
              .join('\n            ')}
          </tbody>
        </table>
      </div>`
      : '';

    const auditTableHtml = t.isAuditHub
      ? `
      <h2>All ${t.audits.length} AI Literature &amp; Formal-Verifier Audit Campaigns</h2>
      <div class="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Campaign</th>
              <th>AI System</th>
              <th>Funnel (Scanned → Flagged → Confirmed)</th>
              <th>Verdict &amp; Caveat</th>
            </tr>
          </thead>
          <tbody>
            ${t.audits
              .map(
                (a) => `<tr>
              <td class="mono">${escapeHtml(a.date)}</td>
              <td><strong><a href="${escapeHtml(a.sourceUrl)}" rel="noopener noreferrer">${escapeHtml(a.title)}</a></strong><br/><span class="mono">${escapeHtml((a.institutions || []).join(', '))}</span></td>
              <td>${escapeHtml(a.aiSystem)}</td>
              <td class="mono">Scanned: ${a.scannedCount ?? '—'} ${escapeHtml(a.unitLabel)}<br/>Flagged: ${a.flaggedCount ?? '—'}<br/>Confirmed: <strong>${a.confirmedErrors ?? '—'}</strong></td>
              <td><strong>${escapeHtml(a.errorVerdict)}</strong><br/>${escapeHtml(a.summary)} <em>Caveat:</em> ${escapeHtml(a.caveat)}</td>
            </tr>`
              )
              .join('\n            ')}
          </tbody>
        </table>
      </div>`
      : '';

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(t.title)} | Novum Index</title>
  <meta name="description" content="${escapeHtml(t.metaDescription)}" />
  <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
  <link rel="alternate" type="text/markdown" title="${escapeHtml(t.shortTitle)} (Markdown)" href="${SITE_URL}/topics/${escapeHtml(t.slug)}.md" />
  <link rel="alternate" type="text/markdown" title="Novum Index LLMs.txt" href="${SITE_URL}/llms.txt" />
  <meta property="og:type" content="article" />
  <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />
  <meta property="og:title" content="${escapeHtml(t.title)}" />
  <meta property="og:description" content="${escapeHtml(t.metaDescription)}" />
  <meta property="og:image" content="${SITE_URL}/og-card.jpg" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(t.title)}" />
  <meta name="twitter:description" content="${escapeHtml(t.metaDescription)}" />
  <meta name="twitter:image" content="${SITE_URL}/og-card.jpg" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <style>${botPageStyles}</style>
  <script type="application/ld+json">${JSON.stringify(jsonLd).replace(/<\//g, '<\\/')}</script>
</head>
<body>
  <div class="wrap">
    <header class="top">
      <nav class="eyebrow" aria-label="Breadcrumb">
        <a href="/">Novum Index</a> / <a href="/topics">Topics</a> / <span>${escapeHtml(t.shortTitle)}</span>
      </nav>
      <h1>${escapeHtml(t.title)}</h1>
      <div class="entry-card" style="margin-top:0.85rem;border-left:3px solid var(--accent);">
        <div class="eyebrow" style="margin-bottom:0.25rem;">Direct Summary · Updated ${escapeHtml(meta.lastUpdated)}</div>
        <p style="margin:0;color:var(--ink);">${escapeHtml(t.directAnswer)}</p>
      </div>
      <nav class="nav-links" aria-label="Topic actions">
        <a class="btn-link btn-link--primary" href="${escapeHtml(t.filterUrl)}">Explore Filtered Interactive View →</a>
        <a class="btn-link" href="/topics">All Topic Guides</a>
        <a class="btn-link" href="/ai">Full 517-Entry AI/Bot Catalog</a>
        <a class="btn-link" href="/topics/${encodeURIComponent(t.slug)}.md">Raw Markdown (.md)</a>
        <a class="btn-link" href="/llms.txt">llms.txt</a>
      </nav>
    </header>

    <main>
      ${comparisonHtml}
      ${auditTableHtml}

      <h2>Frequently Asked Questions</h2>
      ${t.faqs
        .map(
          (f) => `<div class="entry-card">
        <h3 style="margin-top:0;">${escapeHtml(f.q)}</h3>
        <p style="margin-bottom:0;">${escapeHtml(f.a)}</p>
      </div>`
        )
        .join('\n      ')}

      <h2>Ranked Breakthroughs in This Topic (${t.entries.length} Verified Entries)</h2>
      ${t.entries
        .map(
          (b, idx) => `<article class="entry-card" id="entry-${escapeHtml(b.id)}">
        <div class="entry-head">
          <h3>#${idx + 1} (Global #${b.rank}) · <a href="/entries/${encodeURIComponent(b.id)}">${escapeHtml(b.title)}</a></h3>
          <span class="mono"><strong>${b.compositeScore.toFixed(1)}</strong> / 100</span>
        </div>
        <div class="entry-meta">
          <time datetime="${escapeHtml(b.date)}">${escapeHtml(b.date)}</time> ·
          ${escapeHtml(b.discipline)} ·
          AI: <strong>${escapeHtml(b.aiSystem)}</strong> (${escapeHtml(b.aiRole)} / ${escapeHtml(b.aiParadigm)}) ·
          <span class="badge ${b.verificationStatus === 'Formally Verified' ? 'badge--verified' : ''}">${escapeHtml(b.verificationStatus)}</span>${b.yearsUnsolved != null ? ` · ${b.yearsUnsolved} yrs open` : ''}${b.aiTimeToSolve ? ` → ${escapeHtml(b.aiTimeToSolve)}` : ''}
        </div>
        <p>${escapeHtml(b.whyItMatters)}</p>
        ${b.caveats ? `<p style="font-size:0.83rem;"><em>Verification caveat:</em> ${escapeHtml(b.caveats)}</p>` : ''}
        <div class="entry-links">
          <a href="/entries/${encodeURIComponent(b.id)}">Full Dossier</a>
          <a href="/entries/${encodeURIComponent(b.id)}.md">Markdown</a>
          <a href="/#breakthrough/${encodeURIComponent(b.id)}">Interactive View</a>
          ${b.sources?.[0] ? `<a href="${escapeHtml(b.sources[0].url)}" rel="noopener noreferrer">Primary Source ↗</a>` : ''}
        </div>
      </article>`
        )
        .join('\n      ')}

      <section style="margin-top:2rem;">
        <h2>Related Novum Index Topic Guides</h2>
        <ul>
          ${topics
            .filter((other) => other.slug !== t.slug)
            .map(
              (other) =>
                `<li><a href="/topics/${encodeURIComponent(other.slug)}"><strong>${escapeHtml(other.shortTitle)}</strong></a> — ${escapeHtml(other.metaDescription)}</li>`
            )
            .join('\n          ')}
        </ul>
      </section>

      <section style="margin-top:1.75rem;">
        <h2>How to Cite This Tracker</h2>
        <p class="mono" style="font-size:0.82rem;background:var(--surface);padding:0.75rem 0.9rem;border:1px solid var(--border);border-radius:6px;">
          Novum Index (${meta.lastUpdated.slice(0, 4)}). "${escapeHtml(t.title)}." Open-source MIT dataset of ${stats.total} verified AI-enabled scientific breakthroughs (updated ${escapeHtml(meta.lastUpdated)}). Retrieved from ${escapeHtml(canonicalUrl)}
        </p>
      </section>
    </main>

    <footer class="foot">
      <strong>Novum Index</strong> · Open-source AI-for-science ledger (MIT License) · Updated ${escapeHtml(meta.lastUpdated)} ·
      <a href="/">Interactive Suite</a> ·
      <a href="/topics">Topic Guides</a> ·
      <a href="/models">AI Systems</a> ·
      <a href="/methodology">Methodology</a> ·
      <a href="/ai">AI / Bot Index</a> ·
      <a href="/llms.txt">llms.txt</a> ·
      <a href="${REPO_URL}">GitHub</a>
    </footer>
  </div>
</body>
</html>
`;

    const mdLines = [
      `# ${t.title}`,
      '',
      `> **Direct Answer (Updated ${meta.lastUpdated}):** ${t.directAnswer}`,
      '',
      `- **Canonical URL:** ${canonicalUrl}`,
      `- **Interactive Filtered View:** ${SITE_URL}${t.filterUrl}`,
      `- **Dataset Source:** Novum Index (${SITE_URL}) — ${stats.total} primary-source-verified AI-enabled breakthroughs (MIT License)`,
      '',
      '## Frequently Asked Questions',
      '',
      ...t.faqs.flatMap((f) => [`### ${f.q}`, '', f.a, '']),
      `## Ranked Breakthroughs (${t.entries.length} Entries)`,
      '',
      ...t.entries.map(
        (b, idx) =>
          `- **#${idx + 1} (Global #${b.rank}, Score ${b.compositeScore.toFixed(1)}/100) [${b.title}](${SITE_URL}/entries/${b.id}.md)** (${b.date} | ${b.aiSystem} | ${b.verificationStatus}${b.yearsUnsolved ? ` | ${b.yearsUnsolved}y open` : ''}): ${b.whyItMatters}`
      ),
      '',
    ];

    fs.writeFileSync(path.join(topicsDir, `${t.slug}.html`), html, 'utf8');
    fs.writeFileSync(path.join(topicsDir, `${t.slug}.md`), mdLines.join('\n'), 'utf8');
  }

  // Write /topics.html index hub
  const topicsIndexJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': `${SITE_URL}/topics`,
    url: `${SITE_URL}/topics`,
    name: 'AI Scientific Breakthrough Topic Guides & Trackers — Novum Index',
    description: `Curated, primary-source-verified trackers covering AI-solved open math conjectures, Erdős problems, Millennium Prize claims, Lean 4 formal verification, OpenAI vs. Anthropic vs. DeepMind in science, biology, physics, materials, and paper error audits.`,
    dateModified: meta.lastUpdated,
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: topics.length,
      itemListElement: topics.map((t, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        url: `${SITE_URL}/topics/${t.slug}`,
        name: t.title,
      })),
    },
  };

  const topicsIndexHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>AI Science Topic Trackers &amp; Question Guides (2026) | Novum Index</title>
  <meta name="description" content="Authoritative, primary-source-verified topic trackers on AI-solved math problems, Erdős problems, Millennium Prize claims, Lean 4 formal proofs, OpenAI vs. Claude vs. DeepMind, protein design, quantum physics, and AI paper audits." />
  <link rel="canonical" href="${SITE_URL}/topics" />
  <link rel="alternate" type="text/markdown" title="Novum Index LLMs.txt" href="${SITE_URL}/llms.txt" />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="${SITE_URL}/topics" />
  <meta property="og:title" content="AI Science Topic Trackers &amp; Question Guides | Novum Index" />
  <meta property="og:description" content="Explore 10 live, primary-source-verified research guides across ${stats.total} AI-enabled scientific breakthroughs." />
  <meta property="og:image" content="${SITE_URL}/og-card.jpg" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <style>${botPageStyles}</style>
  <script type="application/ld+json">${JSON.stringify(topicsIndexJsonLd).replace(/<\//g, '<\\/')}</script>
</head>
<body>
  <div class="wrap">
    <header class="top">
      <p class="eyebrow"><a href="/">Novum Index</a> · Verified Research Guides · Edition ${escapeHtml(meta.lastUpdated)}</p>
      <h1>AI-for-Science Topic Trackers &amp; Question Guides</h1>
      <p>
        Focused, citation-ready digests compiled directly from Novum Index’s ${stats.total} verified breakthroughs and ${audits.length} companion audit campaigns. Available in zero-JavaScript HTML and raw Markdown for researchers and AI search engines.
      </p>
      <nav class="nav-links" aria-label="Primary navigation">
        <a class="btn-link btn-link--primary" href="/">← Interactive Breakthrough Index</a>
        <a class="btn-link" href="/models">AI Systems &amp; Labs Leaderboard</a>
        <a class="btn-link" href="/methodology">Scoring Methodology</a>
        <a class="btn-link" href="/ai">Full 517-Entry AI / Bot Index</a>
        <a class="btn-link" href="/llms.txt">llms.txt</a>
      </nav>
    </header>

    <main>
      ${topics
        .map(
          (t) => `<article class="entry-card">
        <div class="entry-head">
          <h2 style="margin:0;padding:0;border:none;font-size:1.22rem;"><a href="/topics/${encodeURIComponent(t.slug)}">${escapeHtml(t.title)}</a></h2>
          <span class="badge">${escapeHtml(t.disciplineTag)} · ${t.entries.length} entries</span>
        </div>
        <p style="margin-top:0.5rem;">${escapeHtml(t.directAnswer)}</p>
        <div class="entry-links">
          <a href="/topics/${encodeURIComponent(t.slug)}">Read Full Tracker →</a>
          <a href="/topics/${encodeURIComponent(t.slug)}.md">Markdown (.md)</a>
          <a href="${escapeHtml(t.filterUrl)}">Interactive View</a>
        </div>
      </article>`
        )
        .join('\n      ')}
    </main>

    <footer class="foot">
      <strong>Novum Index</strong> · Open-source AI-for-science ledger (MIT License) · Updated ${escapeHtml(meta.lastUpdated)} ·
      <a href="/">Interactive Suite</a> ·
      <a href="/models">AI Systems</a> ·
      <a href="/methodology">Methodology</a> ·
      <a href="/ai">AI / Bot Index</a> ·
      <a href="/llms.txt">llms.txt</a> ·
      <a href="${REPO_URL}">GitHub</a>
    </footer>
  </div>
</body>
</html>
`;

  fs.writeFileSync(path.join(publicDir, 'topics.html'), topicsIndexHtml, 'utf8');
  return topics;
}
