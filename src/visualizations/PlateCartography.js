/**
 * Plate I — Novum Index Mathematical & Scientific Cartography
 *
 * Shared analytical geometry engine & interactive cartography component.
 * Powers:
 *   1. scripts/generate-plate.mjs -> public/plate-i.svg & public/og-card.jpg
 *   2. Hero Masthead live interactive Plate I preview (Header.js / main.js)
 *   3. Full-canvas Interactive Plate I Explorer (?view=plate) with pan/zoom,
 *      1969–2026 time-lapse playback, layer toggles, and equation/locus inspector.
 */

import { DISCIPLINE_META, escapeHtml, formatDate } from '../scoring.js';

export const PLATE_W = 1600;
export const PLATE_H = 900;
const W = PLATE_W;
const H = PLATE_H;
const CY = 450;

const X_LEFT = 400;
const X_MID = 800;
const X_RIGHT = 1200;
const X_MIN = 96;
const X_MAX = 1504;

const LDX = 560;
const LDR = 240;
const RDX = 1152;
const RDR = 352;

const f = (n) => Number(n.toFixed(2));

const DISC_CLASS = {
  Mathematics: 'plate-math',
  'Computer Science & AI': 'plate-cs',
  'Physics & Quantum': 'plate-physics',
  'Biology & Medicine': 'plate-bio',
  'Chemistry & Materials': 'plate-chem',
};

/**
 * 14 Named Mathematical & Scientific Loci encoded in Plate I,
 * linking closed-form analytical curves directly to indexed breakthroughs.
 */
export const PLATE_LOCI = [
  {
    id: 'critical-line',
    title: 'Critical Line: Riemann & Extended RH Constellation',
    shortLabel: 'Re(s) = ½ · RH & ERH',
    discipline: 'Mathematics',
    equation: 'ζ(½ + iγₙ) = 0  ·  L(½ + iγ, χ, ρ) = 0',
    description:
      'Central meridian at x = 800 encoding the first 5 classical nontrivial Riemann zeta zeros on the left and 6 conjugate Dedekind, Hecke, and Artin L-function low-lying zeros on the right.',
    landmarkIds: [
      'openai-erh-dedekind-hecke-artin-lean-2026',
      'riemann-hypothesis-lean-2026',
      'landau-siegel-zeros-exclusion-2026',
      'compressing-lean-rh-proof-human-2026',
      'quasi-riemann-hypothesis-2026',
    ],
    labelPos: [808, 108, 'start'],
  },
  {
    id: 'poincare-disk',
    title: 'Poincaré Hyperbolic Disk & Exotic 4-Sphere Fibers',
    shortLabel: 'Poincaré & Exotic S⁴',
    discipline: 'Mathematics',
    equation: 'ds² = 4(dx² + dy²) / (1 − r²)²',
    description:
      'Orthogonal hyperbolic geodesics inside the left Poincaré disk paired with stereographic Hopf fiber circles at the western pole representing geometric topology, Ricci/4D Poincaré claims, and machine-checked group/graph theorems.',
    landmarkIds: [
      'smooth-4d-poincare-exotic-spheres-2026',
      'connes-rigidity-conjecture-disproof-2026',
      'harary-hill-complete-graph-crossing-2026',
      'dying-percolation-conjecture-2026',
      'cfsg-enormous-theorem-lean-2026',
      'liquid-tensor-experiment-lean-2022',
      'four-color-coq-2005',
      'appel-haken-four-color-1976',
    ],
    labelPos: [316, 266, 'end'],
  },
  {
    id: 'diophantine-foliation',
    title: 'Mordell–Vojta Diophantine & Arithmetic Tensor Foliation',
    shortLabel: 'abc · Vojta · Schanuel',
    discipline: 'Mathematics',
    equation: 'y² = x³ − αx + β  ·  h_K(P) ≤ (1 + ε) d(P) + O(1)',
    description:
      'Inscribed real Weierstrass elliptic curves and arithmetic tensor hyperbolas celebrating the Dec 2026 Lean-verified formalizations across abc, Vojta, Zilber–Pink, Schanuel, and polynomial/tensor geometry.',
    landmarkIds: [
      'openai-abc-vojta-zilber-pink-lean-2026',
      'openai-arithmetic-tensor-schanuel-2026',
      'resolution-of-singularities-pos-mixed-char-lean-2026',
      'axiom-minimal-model-program-4d-lean-2026',
      'euclidean-asymptotic-spectrum-tensors-2026',
      'cohen-lenstra-5-torsion-deepmind-2026',
      'erdos-848-gpt5-sawhney-sellke-2025',
    ],
    labelPos: [528, 378, 'middle'],
  },
  {
    id: 'polytope-crown',
    title: 'Polytope Crown, E₈ Rosettes & Reinhardt Octagon',
    shortLabel: 'Reinhardt & E₈ Crown',
    discipline: 'Mathematics',
    equation: 'δ_s(K) ≥ δ_s(Ω₈)  ·  χ(ℝ²) ≥ 6  ·  δ₃ = π / √18',
    description:
      'Symmetric triangulated polytope crests, 8-fold E₈ Coxeter rosettes, and an inscribed smoothed Reinhardt octagon encoding optimal packing, chromatic number of the plane, and discrete geometry.',
    landmarkIds: [
      'reinhardt-conjecture-lean-2026',
      'hadwiger-nelson-plane-6colors-2026',
      'hadwiger-covering-3d-2026',
      'vc-dimension-polygon-visibility-six-lean-2026',
      'petty-equilateral-dim5-hyprover-2026',
      'flyspeck-kepler-conjecture-2014',
    ],
    labelPos: [568, 124, 'middle'],
  },
  {
    id: 'neuro-symbolic-bridge',
    title: 'Bernoulli Lemniscate & Self-Governing Neuro-Symbolic Bridge',
    shortLabel: 'Neuro-Symbolic Bridge',
    discipline: 'Computer Science & AI',
    equation: '(x² + y²)² = a²(x² − y²)',
    description:
      'Figure-eight Lemniscate of Bernoulli and tangent Apollonian circles uniting left-hemisphere formal deduction with right-hemisphere neural synthesis via evolutionary search and self-governing agent swarms.',
    landmarkIds: [
      'alphaevolve-matrix-2025',
      'alphaproof-code-signal-2026',
      'deepmind-ai-agents-self-govern-2026',
      'funsearch-2023',
      'alphazero-general-selfplay-2018',
      'busy-beaver-5-coq-2024',
    ],
    labelPos: [800, 314, 'middle'],
  },
  {
    id: 'algorithmic-octagram',
    title: 'Hypercube Octagrams & Proof-Complexity Chord Web',
    shortLabel: '3SUM · CVP · Verification',
    discipline: 'Computer Science & AI',
    equation: 'T(n) = O(n²⁻δ)  ·  Size(TC⁰-Frege) ≤ 2^{n^ε}',
    description:
      'Coaxial teal Steiner lunes and inscribed 8-vertex hypercube octagrams representing subquadratic fine-grained algorithms, lattice CVP hardness, hypercube noise stability, and formal systems/cryptographic verification.',
    landmarkIds: [
      'subquadratic-3sum-subcubic-apsp-2026',
      'cvp-polynomial-factor-np-hardness-lean-2026',
      'symmetric-q-noise-stability-boolean-lean-2026',
      'aristotle-libcrux-ml-kem-fips203-lean-2026',
      'claude-oss-fuzz-formal-verification-2026',
      'tc0-frege-subexponential-lean-2026',
      'sel4-verified-os-microkernel-2009',
      'compcert-verified-c-compiler-2006',
    ],
    labelPos: [718, 556, 'middle'],
  },
  {
    id: 'audit-vernier',
    title: 'Central Vernier Ring: 8 AI Literature & Verifier Audits',
    shortLabel: '8 Literature & Verifier Audits',
    discipline: 'Computer Science & AI',
    equation: 'Scanned → AI-Flagged → Human-Confirmed',
    description:
      'Graduated r = 118 meridian circle bearing 8 compass vernier diamonds for the companion ledger of multi-kernel Lean verification (MIT 1.86M-line audit), bulk autoformalization (PaperLib, CPython Lean 4), and AI literature error audits.',
    landmarkIds: [
      'openai-erh-dedekind-hecke-artin-lean-2026',
      'deepmind-formal-papers-paperlib-2026',
    ],
    isAuditLocus: true,
    labelPos: [800, 588, 'middle'],
  },
  {
    id: 'biomolecular-helix',
    title: 'Parametric Double-Helical Protein & Genome Ribbon',
    shortLabel: 'AlphaFold · Kinome · Evo',
    discipline: 'Biology & Medicine',
    equation: 'r(t) = γ(t) ± A(t) sin(7πt) n̂(t)',
    description:
      'Conjugate double-stranded helical ribbon weaving from the central singularity through the upper biological focus to the eastern pole, encoding atomic biomolecular structure prediction, 3D kinome signaling, and de novo protein/genome design.',
    landmarkIds: [
      'alphafold-2-2020',
      'alphafold-3-2024',
      'alphafold-kinome-cell-signaling-2026',
      'rfdiffusion-protein-design-2023',
      'yeh-baker-denovo-luciferase-nature-2023',
      'proteinmpnn-sequence-design-2022',
      'evo-2-genome-design-2025',
    ],
    labelPos: [1348, 312, 'start'],
  },
  {
    id: 'cellular-capsid-shell',
    title: 'Icosahedral Phage Capsid & Single-Cell Perturbation Manifold',
    shortLabel: 'Evo Phage · CellGemma · scDORI',
    discipline: 'Biology & Medicine',
    equation: 'T = 1 Icosahedral Symmetry  ·  ∂x/∂t = f_θ(x, u_pert)',
    description:
      'Orthographic 20-facet icosahedral viral capsid and single-cell perturbation trajectories at (1106, 264), representing viable AI-designed bacteriophages, Xenobots synthetic organisms, CellGemma and scDORI cancer plasticity manifolds, and clinical AI.',
    landmarkIds: [
      'evo-viable-bacteriophages-2026',
      'cellgemma-perturbation-cancer-2026',
      'scdori-glioblastoma-myt1l-plasticity-nature-2026',
      'xenobots-reconfigurable-organisms-2020',
      'rf409-insulin-receptor-agonist-2026',
      'screentrustmri-lancet-breast-ai-2026',
      'sted-fm-super-resolution-microscopy-2026',
    ],
    labelPos: [1106, 194, 'middle'],
  },
  {
    id: 'connectome-arc',
    title: 'Whole-Brain Connectome Trajectory & Synaptic Arbor',
    shortLabel: 'FlyWire · MaleCNS · MICrONS',
    discipline: 'Biology & Medicine',
    equation: 'G = (V_neurons, E_synapses)  ·  |E| > 5 × 10⁷',
    description:
      'Lower emerald connectomic arc and 10-fold neural mandala with bifurcating dendritic filaments representing nanometer-scale AI reconstruction of complete Drosophila and mammalian cortical wiring diagrams.',
    landmarkIds: [
      'flywire-malecns-connectome-2024',
      'malecns-complete-fly-connectome-2026',
      'microns-mouse-cortex-connectome-2025',
      'h01-human-cortex-connectome-2024',
    ],
    labelPos: [1034, 676, 'end'],
  },
  {
    id: 'navier-stokes-vortices',
    title: 'Logarithmic Fluid Vortices & Planetary Operator Geodesics',
    shortLabel: 'Euler · Navier–Stokes · Earth AI',
    discipline: 'Physics & Quantum',
    equation: '∂u/∂t + (u·∇)u = −∇p + νΔu + f  ·  r(θ) = r₀ e^{kθ}',
    description:
      'Counter-rotating logarithmic vortex spirals and dipole envelopes encoding Lorenz chaotic attractors, 3D Euler and Navier–Stokes PDE blow-up singularities, particle/neutrino ML physics, and global Earth-system forecasting.',
    landmarkIds: [
      'unforced-3d-euler-blowup-lean-2026',
      'navier-stokes-forced-2026',
      'unforced-navier-stokes-claim-2026',
      'tucker-lorenz-attractor-smale14-2002',
      'icecube-galactic-plane-neutrinos-science-2023',
      'nnpdf-intrinsic-charm-proton-nature-2022',
      'graphcast-weather-2023',
      'neuralgcm-hybrid-climate-2024',
    ],
    labelPos: [956, 514, 'middle'],
  },
  {
    id: 'quantum-stabilizer',
    title: '5-Fold Quantum Stabilizer Stars & Magic-State Polytopes',
    shortLabel: 'Willow QEC · SIC-POVMs · MUBs',
    discipline: 'Physics & Quantum',
    equation: 'S = ⟨g₁,…,g_{n−k}⟩  ·  |⟨ψᵢ|ψⱼ⟩|² = 1/(d+1)',
    description:
      'Dual pentagram stabilizer rosettes and decagonal error-correction shells on the eastern vertical axis representing below-threshold RL quantum error control, all-dimension SIC-POVMs, dimension-6 MUBs, and quantum complexity.',
    landmarkIds: [
      'rl-qec-willow-2026',
      'zauner-sic-povm-all-dimensions-stark-2026',
      'mutually-unbiased-bases-dim6-three-2026',
      'stabilizer-rank-magic-states-2026',
      'quantum-parallel-repetition-astra10-2026',
      'anthropic-lattice-quantum-algorithms-2026',
    ],
    labelPos: [1226, 250, 'start'],
  },
  {
    id: 'crystal-lattice',
    title: 'Bravais Hexagonal Crystal Shell & Reaction PES Loop',
    shortLabel: 'GNoME · MatterGen · AI-Chemist',
    discipline: 'Chemistry & Materials',
    equation: 'E_tot = ∑ᵢ E_θ({rᵢⱼ})  ·  a₁·a₂ = |a|² cos(120°)',
    description:
      'Two-shell hexagonal Bravais coordination lattice and potential-energy-surface osculating loop at (1134, 650) representing universal machine-learning force fields, generative crystal diffusion, solid-state Li⁺ electrolytes, and autonomous robotic electrocatalysis.',
    landmarkIds: [
      'gnome-materials-2023',
      'mattergen-materials-2025',
      'behler-parrinello-nn-potentials-2007',
      'm3gnet-universal-periodic-table-iap-2022',
      'multi-li-clustering-mlff-nature-2026',
      'autonomous-ai-chemist-hec-urea-oxidation-jacs-2026',
      'gomez-bombarelli-ml-tadf-oleds-2016',
    ],
    labelPos: [1170, 712, 'start'],
  },
  {
    id: 'equatorial-cadence',
    title: 'Piecewise Equatorial Cadence Scale (1969–2026)',
    shortLabel: '1969–2026 Cadence Axis',
    discipline: 'All Disciplines',
    equation: '1969–2019 Pioneers  |  2020–2023 Anchors  |  2024–2026 Surge',
    description:
      'Graduated equatorial timeline bearing one vertical micro-engraving tick per indexed breakthrough, capturing the transition from sparse early symbolic milestones to the dense 2024–2026 multi-disciplinary surge.',
    landmarkIds: [
      'alphafold-2-2020',
      'openai-erh-dedekind-hecke-artin-lean-2026',
      'alphazero-general-selfplay-2018',
      'behler-parrinello-nn-potentials-2007',
    ],
    labelPos: [252, 434, 'middle'],
  },
];

export const PLATE_LOCI_MAP = new Map(PLATE_LOCI.map((l) => [l.id, l]));

function samplePath(fn, t0, t1, steps = 220, close = false) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const t = t0 + ((t1 - t0) * i) / steps;
    const [x, y] = fn(t);
    pts.push(`${i === 0 ? 'M' : 'L'}${f(x)} ${f(y)}`);
  }
  if (close) pts.push('Z');
  return pts.join(' ');
}

function hyperbolicGeodesic(cx, cy, R, a1, a2) {
  let da = a2 - a1;
  while (da > Math.PI) da -= 2 * Math.PI;
  while (da < -Math.PI) da += 2 * Math.PI;
  const x1 = cx + R * Math.cos(a1);
  const y1 = cy + R * Math.sin(a1);
  const x2 = cx + R * Math.cos(a2);
  const y2 = cy + R * Math.sin(a2);
  if (Math.abs(Math.abs(da) - Math.PI) < 1e-4) {
    return `M${f(x1)} ${f(y1)} L${f(x2)} ${f(y2)}`;
  }
  const half = Math.abs(da) / 2;
  const rArc = R * Math.tan(half);
  const sweep = da > 0 ? 0 : 1;
  return `M${f(x1)} ${f(y1)} A${f(rArc)} ${f(rArc)} 0 0 ${sweep} ${f(x2)} ${f(y2)}`;
}

function arcGeometry(x1, y1, x2, y2, h) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const chord = Math.hypot(dx, dy);
  const absH = Math.abs(h);
  const r = (chord * chord) / (8 * absH) + absH / 2;
  const largeArc = absH > chord / 2 ? 1 : 0;
  const sweep = h > 0 ? 1 : 0;

  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const ux = -dy / chord;
  const uy = dx / chord;
  const distToCenter = r - absH;
  const s = h > 0 ? 1 : -1;
  const bulgeX = -ux * s;
  const bulgeY = -uy * s;
  const cx = mx - bulgeX * distToCenter;
  const cy = my - bulgeY * distToCenter;

  let a1 = Math.atan2(y1 - cy, x1 - cx);
  let a2 = Math.atan2(y2 - cy, x2 - cx);
  if (sweep === 1) {
    while (a2 <= a1) a2 += 2 * Math.PI;
    if (!largeArc && a2 - a1 > Math.PI) a2 -= 2 * Math.PI;
  } else {
    while (a2 >= a1) a2 -= 2 * Math.PI;
    if (!largeArc && a1 - a2 > Math.PI) a2 += 2 * Math.PI;
  }

  return {
    d: `M${f(x1)} ${f(y1)} A${f(r)} ${f(r)} 0 ${largeArc} ${sweep} ${f(x2)} ${f(y2)}`,
    at: (t) => {
      const a = a1 + t * (a2 - a1);
      return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    },
  };
}

function arcThrough(x1, y1, x2, y2, h) {
  if (Math.abs(h) < 1e-3) return `M${f(x1)} ${f(y1)} L${f(x2)} ${f(y2)}`;
  return arcGeometry(x1, y1, x2, y2, h).d;
}

function logSpiral(cx, cy, rStart, rEnd, thetaStart, thetaEnd, steps = 260) {
  const k = Math.log(rEnd / rStart) / (thetaEnd - thetaStart);
  return samplePath(
    (u) => {
      const th = thetaStart + u * (thetaEnd - thetaStart);
      const r = rStart * Math.exp(k * (th - thetaStart));
      return [cx + r * Math.cos(th), cy + r * Math.sin(th)];
    },
    0,
    1,
    steps
  );
}

function renderRosette(cx, cy, r, variant, colorClass, locusId = '', interactive = false) {
  const els = [];
  els.push(
    `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r * 1.18)}" class="plate-bg-fill" stroke="none" opacity="0.94"/>`
  );

  if (variant === 'coxeter8') {
    const n = 8;
    const pts = Array.from({ length: n }, (_, i) => {
      const a = (i * 2 * Math.PI) / n - Math.PI / 2;
      return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    });
    els.push(
      `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" class="${colorClass}" stroke-width="1.45" fill="none"/>`
    );
    let star = '';
    for (let i = 0; i < n; i++) {
      const p1 = pts[i];
      const p2 = pts[(i + 3) % n];
      star += `M${f(p1[0])} ${f(p1[1])} L${f(p2[0])} ${f(p2[1])} `;
    }
    els.push(`<path d="${star.trim()}" class="${colorClass}" stroke-width="1.2" fill="none"/>`);
    els.push(
      `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r * 0.42)}" class="${colorClass}" stroke-width="1.15" fill="none"/>`
    );
    els.push(
      `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r * 0.17)}" class="${colorClass}-fill" stroke="none"/>`
    );
    for (const [px, py] of pts) {
      els.push(`<circle cx="${f(px)}" cy="${f(py)}" r="1.8" class="${colorClass}-fill" stroke="none"/>`);
    }
  } else if (variant === 'hex6') {
    const n = 6;
    const outer = Array.from({ length: n }, (_, i) => {
      const a = (i * 2 * Math.PI) / n - Math.PI / 6;
      return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    });
    const inner = Array.from({ length: n }, (_, i) => {
      const a = (i * 2 * Math.PI) / n;
      return [cx + r * 0.56 * Math.cos(a), cy + r * 0.56 * Math.sin(a)];
    });
    const polyOut =
      outer.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${f(x)} ${f(y)}`).join(' ') + ' Z';
    const tri1 =
      [0, 2, 4]
        .map((idx, i) => `${i === 0 ? 'M' : 'L'}${f(outer[idx][0])} ${f(outer[idx][1])}`)
        .join(' ') + ' Z';
    const tri2 =
      [1, 3, 5]
        .map((idx, i) => `${i === 0 ? 'M' : 'L'}${f(outer[idx][0])} ${f(outer[idx][1])}`)
        .join(' ') + ' Z';
    const polyIn =
      inner.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${f(x)} ${f(y)}`).join(' ') + ' Z';
    els.push(`<path d="${polyOut}" class="${colorClass}" stroke-width="1.45" fill="none"/>`);
    els.push(`<path d="${tri1} ${tri2}" class="${colorClass}" stroke-width="1.15" fill="none"/>`);
    els.push(
      `<path d="${polyIn}" class="${colorClass}" stroke-width="1.05" fill="none" opacity="0.88"/>`
    );
    els.push(
      `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r * 0.2)}" class="${colorClass}-fill" stroke="none"/>`
    );
    for (const [px, py] of outer) {
      els.push(`<circle cx="${f(px)}" cy="${f(py)}" r="2.1" class="${colorClass}-fill" stroke="none"/>`);
    }
  } else if (variant === 'helix10') {
    const n = 10;
    const pts = Array.from({ length: n }, (_, i) => {
      const a = (i * 2 * Math.PI) / n;
      return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    });
    els.push(
      `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" class="${colorClass}" stroke-width="1.35" fill="none"/>`
    );
    let chords = '';
    for (let i = 0; i < n; i++) {
      const p1 = pts[i];
      const p2 = pts[(i + 3) % n];
      chords += `M${f(p1[0])} ${f(p1[1])} L${f(p2[0])} ${f(p2[1])} `;
    }
    els.push(`<path d="${chords.trim()}" class="${colorClass}" stroke-width="1.05" fill="none"/>`);
    els.push(
      `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r * 0.46)}" class="${colorClass}" stroke-width="1.05" fill="none"/>`
    );
    els.push(
      `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r * 0.17)}" class="${colorClass}-fill" stroke="none"/>`
    );
  } else if (variant === 'quantum5') {
    const n = 5;
    const pts = Array.from({ length: n }, (_, i) => {
      const a = (i * 2 * Math.PI) / n - Math.PI / 2;
      return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    });
    els.push(
      `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" class="${colorClass}" stroke-width="1.4" fill="none"/>`
    );
    const star =
      [0, 2, 4, 1, 3]
        .map((idx, i) => `${i === 0 ? 'M' : 'L'}${f(pts[idx][0])} ${f(pts[idx][1])}`)
        .join(' ') + ' Z';
    els.push(`<path d="${star}" class="${colorClass}" stroke-width="1.2" fill="none"/>`);
    els.push(
      `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r * 0.22)}" class="${colorClass}-fill" stroke="none"/>`
    );
    for (const [px, py] of pts) {
      els.push(`<circle cx="${f(px)}" cy="${f(py)}" r="1.9" class="${colorClass}-fill" stroke="none"/>`);
    }
  } else {
    const n = 8;
    const pts = Array.from({ length: n }, (_, i) => {
      const a = (i * 2 * Math.PI) / n;
      return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    });
    const sq1 =
      [0, 2, 4, 6]
        .map((idx, i) => `${i === 0 ? 'M' : 'L'}${f(pts[idx][0])} ${f(pts[idx][1])}`)
        .join(' ') + ' Z';
    const sq2 =
      [1, 3, 5, 7]
        .map((idx, i) => `${i === 0 ? 'M' : 'L'}${f(pts[idx][0])} ${f(pts[idx][1])}`)
        .join(' ') + ' Z';
    els.push(
      `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" class="${colorClass}" stroke-width="1.3" fill="none"/>`
    );
    els.push(`<path d="${sq1} ${sq2}" class="${colorClass}" stroke-width="1.15" fill="none"/>`);
    els.push(
      `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r * 0.22)}" class="${colorClass}-fill" stroke="none"/>`
    );
  }

  if (interactive && locusId) {
    els.push(
      `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r + 8)}" class="plate-hit-target" data-plate-locus="${locusId}" fill="transparent" stroke="none"/>`
    );
  }

  const dataAttr = locusId ? ` data-locus-group="${locusId}"` : '';
  return `<g class="plate-rosette"${dataAttr}>${els.join('')}</g>`;
}

/**
 * Piecewise-smooth era timeline mapper matching Novum Index's three epochs (1969–2026):
 *   - 1969–2019 (Symbolic & Early Pioneers): x in [124 .. 510]
 *   - 2020–2023 (Early Neural Era):          x in [510 .. 920]
 *   - 2024–2026 (Modern Autonomous Surge):   x in [920 .. 1474]
 */
export function dateToPlateX(dateStr) {
  const parts = String(dateStr || '2024-01-01').split('-').map(Number);
  const yr = parts[0] + ((parts[1] || 1) - 1) / 12 + ((parts[2] || 1) - 1) / 365;
  if (yr < 2020) {
    const u = Math.max(0, Math.min(1, (yr - 1969) / 51));
    return 124 + u * (510 - 124);
  }
  if (yr < 2024) {
    const u = Math.max(0, Math.min(1, (yr - 2020) / 4));
    return 510 + u * (920 - 510);
  }
  const u = Math.max(0, Math.min(1, (yr - 2024) / 3.02));
  return 920 + u * (1474 - 920);
}

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function estimateImpact(b) {
  if (typeof b.compositeScore === 'number') return b.compositeScore;
  const s = b.scores || {};
  return (
    ((s.foundational || 80) * 35 +
      (s.ripple || 80) * 25 +
      (s.verification || 80) * 20 +
      (s.velocity || 80) * 20) /
    100
  );
}

/**
 * Deterministically maps every indexed breakthrough onto its discipline's geometric
 * territory inside Plate I (Left Poincaré Disk, Central Neuro-Symbolic Corridor,
 * or Right Grand Orbital Sphere) with collision-free relaxation.
 */
export function computeConstellationStars(breakthroughs = []) {
  if (!Array.isArray(breakthroughs) || breakthroughs.length === 0) return [];

  const rosetteKeepOut = [
    [497.4, 226.0, 22],
    [497.4, 674.0, 22],
    [670.0, 450.0, 21],
    [706.0, 450.0, 18],
    [974.0, 630.0, 20],
    [1200.0, 256.0, 20],
    [1200.0, 644.0, 19],
    [1053.6, 615.8, 20],
    [1106.0, 264.0, 18],
    [1134.0, 650.0, 26],
  ];

  const byDisc = new Map();
  for (const b of breakthroughs) {
    const list = byDisc.get(b.discipline) || [];
    list.push(b);
    byDisc.set(b.discipline, list);
  }

  const stars = [];
  const golden = 2.399963229728653;

  for (const [disc, list] of byDisc.entries()) {
    const sorted = [...list].sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
    const n = sorted.length;

    sorted.forEach((b, idx) => {
      const u = n > 1 ? idx / (n - 1) : 0.5;
      const h = hashString(b.id);
      const jitter = ((h % 1000) / 1000 - 0.5) * 0.18;
      const impact = estimateImpact(b);
      const normImpact = Math.max(0, Math.min(1, (impact - 74) / 23));
      const sign = idx % 2 === 0 ? -1 : 1;

      let x = X_MID;
      let y = CY;
      let boundCx = LDX;
      let boundCy = CY;
      let boundR = 224;

      if (disc === 'Mathematics') {
        // Left Poincaré Disk: sweep chronologically from western angles toward critical line
        boundCx = LDX;
        boundCy = CY;
        boundR = 224;
        const angleMag = (1 - u) * 0.84 * Math.PI + 0.1 * Math.PI + jitter * 0.35;
        const angle = sign * angleMag;
        const rad = 36 + (0.22 + 0.74 * ((idx * 0.618034) % 1)) * 182 * (1 - 0.14 * normImpact);
        x = LDX + rad * Math.cos(angle);
        y = CY + rad * Math.sin(angle);
      } else if (disc === 'Computer Science & AI') {
        // Steiner Lune & Central Neuro-Symbolic Bridge corridor (x in [430 .. 945])
        boundCx = 685;
        boundCy = CY;
        boundR = 250;
        const angle = idx * golden;
        const t = u;
        const cx = 465 + t * 445;
        const envY = t < 0.68 ? 170 * Math.sin(Math.PI * (t / 0.76 + 0.08)) : 145;
        x = cx + Math.cos(angle) * 26;
        y = CY + sign * (24 + ((idx * 0.381966) % 1) * Math.max(46, envY));
      } else if (disc === 'Biology & Medicine') {
        // Right Grand Sphere: uniform Vogel phyllotaxis across helical & biomolecular sphere
        boundCx = RDX;
        boundCy = CY;
        boundR = 330;
        const theta = idx * golden + 0.35;
        const rad = 46 + Math.sqrt((idx + 0.5) / Math.max(1, n)) * 276 + jitter * 18;
        x = RDX + rad * Math.cos(theta);
        y = CY + rad * Math.sin(theta) * 0.94;
      } else if (disc === 'Physics & Quantum') {
        // Right Grand Sphere: uniform Vogel phyllotaxis across vortex & quantum orbital shells
        boundCx = RDX;
        boundCy = CY;
        boundR = 332;
        const theta = idx * golden + 2.15;
        const rad = 76 + Math.sqrt((idx + 0.5) / Math.max(1, n)) * 248 + jitter * 18;
        x = RDX + rad * Math.cos(theta);
        y = CY + rad * Math.sin(theta);
      } else {
        // Chemistry & Materials: Crystallographic lower-right quadrant & dipole shell
        boundCx = RDX;
        boundCy = CY;
        boundR = 332;
        const localAngle = idx * golden;
        const localR = 28 + Math.sqrt((idx + 0.5) / Math.max(1, n)) * 185;
        x = 1134 + localR * Math.cos(localAngle);
        y = 585 + localR * Math.sin(localAngle) * 0.84;
      }

      stars.push({
        id: b.id,
        discipline: disc,
        cls: DISC_CLASS[disc] || 'plate-math',
        year: Number(String(b.date).slice(0, 4)) || 2024,
        date: b.date,
        impact,
        normImpact,
        verified: b.verificationStatus === 'Formally Verified',
        isTopLandmark: impact >= 92.5,
        x,
        y,
        boundCx,
        boundCy,
        boundR,
      });
    });
  }

  const clampStar = (s) => {
    // Keep clear of equator cadence strip (y in [439..461])
    if (Math.abs(s.y - CY) < 12.5) {
      s.y = s.y < CY ? CY - 12.5 : CY + 12.5;
    }
    // Keep clear of major rosette centers
    for (const [rx, ry, rr] of rosetteKeepOut) {
      const dx = s.x - rx;
      const dy = s.y - ry;
      const d = Math.hypot(dx, dy) || 0.01;
      if (d < rr) {
        s.x = rx + (dx / d) * rr;
        s.y = ry + (dy / d) * rr;
      }
    }
    // Keep strictly inside hemisphere boundary
    if (s.discipline === 'Computer Science & AI') {
      // Allow smooth union of Left Disk (560, 226) and Right Sphere (1152, 334)
      const dL = Math.hypot(s.x - LDX, s.y - CY);
      const dR = Math.hypot(s.x - RDX, s.y - CY);
      if (s.x <= X_MID && dL > 226) {
        s.x = LDX + ((s.x - LDX) / dL) * 226;
        s.y = CY + ((s.y - CY) / dL) * 226;
      } else if (s.x > X_MID && dR > 334) {
        s.x = RDX + ((s.x - RDX) / dR) * 334;
        s.y = CY + ((s.y - CY) / dR) * 334;
      }
    } else {
      const dx = s.x - s.boundCx;
      const dy = s.y - s.boundCy;
      const d = Math.hypot(dx, dy);
      if (d > s.boundR) {
        s.x = s.boundCx + (dx / d) * s.boundR;
        s.y = s.boundCy + (dy / d) * s.boundR;
      }
    }
  };

  // 18-pass deterministic collision relaxation for clean engraving spacing
  const minSep = 10.2;
  for (let iter = 0; iter < 18; iter++) {
    for (let i = 0; i < stars.length; i++) {
      for (let j = i + 1; j < stars.length; j++) {
        const a = stars[i];
        const b = stars[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const distSq = dx * dx + dy * dy;
        if (distSq < minSep * minSep) {
          const dist = Math.sqrt(distSq) || 0.01;
          const push = (minSep - dist) * 0.5;
          const ux = dx / dist;
          const uy = dy / dist;
          a.x -= ux * push;
          a.y -= uy * push;
          b.x += ux * push;
          b.y += uy * push;
        }
      }
    }
    for (const s of stars) clampStar(s);
  }

  return stars;
}

/**
 * Builds the complete Plate I SVG string.
 * Used identically for standalone archival SVG/JPEG generation and live interactive DOM mounting.
 */
export function buildPlateSvg({
  breakthroughs = [],
  audits = [],
  standalone = true,
  interactive = false,
  svgId = '',
  showCurves = true,
  showStars = true,
  showRosettes = true,
  showAudits = true,
  showAnnotations = false,
  activeLocusId = null,
  matchedIds = null,
  maxYear = 2026,
} = {}) {
  const totalCount = breakthroughs.length || 519;
  const auditCount = audits.length || 8;

  const styleBlock = standalone
    ? `
    <style>
      .plate-bg-fill { fill: #f7f4ee; }
      .plate-axis { stroke: #464037; fill: none; }
      .plate-axis-faint { stroke: #9e9587; fill: none; }
      .plate-math { stroke: #1e4b8f; fill: none; }
      .plate-math-fill { fill: #1e4b8f; }
      .plate-cs { stroke: #0f766e; fill: none; }
      .plate-cs-fill { fill: #0f766e; }
      .plate-physics { stroke: #b45309; fill: none; }
      .plate-physics-fill { fill: #b45309; }
      .plate-bio { stroke: #2e6b47; fill: none; }
      .plate-bio-fill { fill: #2e6b47; }
      .plate-chem { stroke: #9a3b3b; fill: none; }
      .plate-chem-fill { fill: #9a3b3b; }
    </style>`
    : `
    <style>
      .plate-i-svg .plate-bg-fill { fill: var(--bg-canvas); }
      .plate-i-svg .plate-axis { stroke: var(--ink-secondary); fill: none; }
      .plate-i-svg .plate-axis-faint { stroke: var(--ink-faint); fill: none; }
      .plate-i-svg .plate-math { stroke: var(--disc-math); fill: none; }
      .plate-i-svg .plate-math-fill { fill: var(--disc-math); }
      .plate-i-svg .plate-cs { stroke: var(--disc-cs); fill: none; }
      .plate-i-svg .plate-cs-fill { fill: var(--disc-cs); }
      .plate-i-svg .plate-physics { stroke: var(--disc-physics); fill: none; }
      .plate-i-svg .plate-physics-fill { fill: var(--disc-physics); }
      .plate-i-svg .plate-bio { stroke: var(--disc-bio); fill: none; }
      .plate-i-svg .plate-bio-fill { fill: var(--disc-bio); }
      .plate-i-svg .plate-chem { stroke: var(--disc-chem); fill: none; }
      .plate-i-svg .plate-chem-fill { fill: var(--disc-chem); }
      .plate-i-svg .plate-hit-target { cursor: pointer; pointer-events: all; }
      .plate-i-svg .plate-hit-stroke { stroke: transparent; fill: none; stroke-width: 16px; cursor: pointer; pointer-events: stroke; }
      .plate-i-svg .plate-locus-dim { opacity: 0.16; transition: opacity 180ms ease; }
      .plate-i-svg .plate-locus-active { filter: drop-shadow(0 0 3px color-mix(in srgb, var(--ink-primary) 28%, transparent)); }
      .plate-i-svg .plate-star-node { cursor: pointer; transition: opacity 160ms ease, transform 160ms ease; transform-box: fill-box; transform-origin: center; }
      .plate-i-svg .plate-star-node:hover { transform: scale(1.65); opacity: 1 !important; }
      .plate-i-svg .plate-audit-diamond { cursor: pointer; transition: transform 160ms ease; transform-box: fill-box; transform-origin: center; }
      .plate-i-svg .plate-audit-diamond:hover { transform: scale(1.45); }
      .plate-i-svg .plate-anno-text { font-family: var(--font-mono); font-size: 10.5px; font-weight: 600; letter-spacing: 0.05em; fill: var(--ink-primary); paint-order: stroke; stroke: var(--bg-canvas); stroke-width: 4.5px; stroke-linejoin: round; cursor: pointer; }
      .plate-i-svg .plate-anno-sub { font-family: var(--font-serif); font-style: italic; font-size: 11px; fill: var(--ink-secondary); paint-order: stroke; stroke: var(--bg-canvas); stroke-width: 4px; pointer-events: none; }
    </style>`;

  const locusClass = (id) => {
    if (!activeLocusId) return '';
    return activeLocusId === id ? ' plate-locus-active' : ' plate-locus-dim';
  };

  const hitPath = (d, locusId) =>
    interactive ? `<path d="${d}" class="plate-hit-stroke" data-plate-locus="${locusId}"/>` : '';

  const hitCircle = (cx, cy, r, locusId) =>
    interactive
      ? `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" class="plate-hit-stroke" data-plate-locus="${locusId}"/>`
      : '';

  const layers = [];

  // 0. BACKGROUND
  layers.push(`<rect width="${W}" height="${H}" class="plate-bg-fill"/>`);
  if (standalone) {
    layers.push(`
      <defs>
        <radialGradient id="paper-vignette" cx="50%" cy="50%" r="72%">
          <stop offset="0%" stop-color="#fbf9f4" stop-opacity="0.55"/>
          <stop offset="100%" stop-color="#ebe3d5" stop-opacity="0.48"/>
        </radialGradient>
        <filter id="paper-grain" x="0%" y="0%" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.82" numOctaves="3" seed="17" result="noise"/>
          <feColorMatrix type="matrix" values="0 0 0 0 0.25  0 0 0 0 0.21  0 0 0 0 0.16  0 0 0 0.028 0" in="noise"/>
        </filter>
      </defs>
      <rect width="${W}" height="${H}" fill="url(#paper-vignette)"/>
      <rect width="${W}" height="${H}" filter="url(#paper-grain)"/>
    `);
  }

  // 1. SUBTLE ARCHIVAL CONSTRUCTION RINGS + 7 AUDIT VERNIER MERIDIAN
  const construction = [];
  construction.push(
    `<circle cx="${LDX}" cy="${CY}" r="292" class="plate-axis-faint" stroke-width="0.7" stroke-dasharray="3 6" opacity="0.32"/>`
  );
  construction.push(
    `<circle cx="${RDX}" cy="${CY}" r="388" class="plate-axis-faint" stroke-width="0.7" stroke-dasharray="3 6" opacity="0.26"/>`
  );
  construction.push(
    `<line x1="600" y1="250" x2="1000" y2="650" class="plate-axis-faint" stroke-width="0.6" stroke-dasharray="2 7" opacity="0.22"/>`
  );
  construction.push(
    `<line x1="600" y1="650" x2="1000" y2="250" class="plate-axis-faint" stroke-width="0.6" stroke-dasharray="2 7" opacity="0.22"/>`
  );
  layers.push(`<g id="construction-grid">${construction.join('\n')}</g>`);

  // 2. GRADUATED CARTOGRAPHIC AXES & DUAL RIEMANN + EXTENDED RH (L-FUNCTION) CONSTELLATION
  const axes = [];
  const yTop = 80;
  const yBot = 820;
  const cap = 12;

  axes.push(
    `<line x1="${X_MIN}" y1="${CY}" x2="${X_MAX}" y2="${CY}" class="plate-axis" stroke-width="1.25" opacity="0.76"/>`
  );
  axes.push(
    `<path d="M${X_MIN} ${CY - 9} L${X_MIN} ${CY + 9} M${X_MAX} ${CY - 9} L${X_MAX} ${CY + 9}" class="plate-axis" stroke-width="1.25" opacity="0.76"/>`
  );

  for (let dx = 44; dx <= 660; dx += 44) {
    const isMajor = dx % 88 === 0;
    const h = isMajor ? 8.5 : 4.5;
    for (const sign of [-1, 1]) {
      const tx = X_MID + sign * dx;
      if (
        tx > X_MIN + 8 &&
        tx < X_MAX - 8 &&
        Math.abs(tx - X_LEFT) > 6 &&
        Math.abs(tx - X_RIGHT) > 6
      ) {
        axes.push(
          `<line x1="${f(tx)}" y1="${f(CY - h)}" x2="${f(tx)}" y2="${f(CY + h)}" class="plate-axis" stroke-width="${isMajor ? 1.05 : 0.8}" opacity="${isMajor ? 0.62 : 0.42}"/>`
        );
      }
    }
  }

  for (const [axX, tickSide] of [
    [X_LEFT, -1],
    [X_RIGHT, 1],
  ]) {
    axes.push(
      `<line x1="${axX}" y1="${yTop}" x2="${axX}" y2="${yBot}" class="plate-axis" stroke-width="1.25" opacity="0.76"/>`
    );
    axes.push(
      `<path d="M${axX} ${yTop} h${tickSide * cap} M${axX} ${yBot} h${tickSide * cap}" class="plate-axis" stroke-width="1.25" opacity="0.76"/>`
    );
    for (let dy = 56; dy <= 336; dy += 56) {
      const isMajor = dy % 112 === 0;
      const len = isMajor ? 10 : 6;
      for (const s of [-1, 1]) {
        const ty = CY + s * dy;
        axes.push(
          `<line x1="${axX}" y1="${ty}" x2="${axX + tickSide * len}" y2="${ty}" class="plate-axis" stroke-width="${isMajor ? 1.05 : 0.85}" opacity="${isMajor ? 0.66 : 0.46}"/>`
        );
      }
    }
  }

  // Critical Line (x = 800): Riemann Zeta Zeros (left) + Extended RH Dedekind/Hecke/Artin L-Zeros (right)
  const critEls = [];
  critEls.push(
    `<line x1="${X_MID}" y1="${yTop}" x2="${X_MID}" y2="${yBot}" class="plate-axis" stroke-width="1.35" opacity="0.82"/>`
  );
  critEls.push(
    `<path d="M${X_MID - cap} ${yTop} h${2 * cap} M${X_MID - cap} ${yBot} h${2 * cap}" class="plate-axis" stroke-width="1.25" opacity="0.76"/>`
  );
  const zetaZeros = [14.1347, 21.022, 25.0109, 30.4249, 32.9351];
  for (const gamma of zetaZeros) {
    const dy = (gamma / 34.5) * 336;
    for (const s of [-1, 1]) {
      const zy = CY + s * dy;
      critEls.push(
        `<line x1="${X_MID}" y1="${f(zy)}" x2="${X_MID - 7.5}" y2="${f(zy)}" class="plate-math" stroke-width="1.2" opacity="0.72"/>`
      );
      critEls.push(
        `<circle cx="${X_MID - 10.8}" cy="${f(zy)}" r="1.75" class="plate-math-fill" opacity="0.76"/>`
      );
    }
  }
  const erhLZeros = [6.52, 11.84, 17.64, 23.18, 28.41, 33.82];
  erhLZeros.forEach((gamma, idx) => {
    const dy = (gamma / 34.5) * 336;
    const cls = idx % 2 === 0 ? 'plate-math' : 'plate-cs';
    for (const s of [-1, 1]) {
      const zy = CY + s * dy;
      critEls.push(
        `<line x1="${X_MID}" y1="${f(zy)}" x2="${X_MID + 7.5}" y2="${f(zy)}" class="${cls}" stroke-width="1.2" opacity="0.72"/>`
      );
      critEls.push(
        `<circle cx="${X_MID + 10.8}" cy="${f(zy)}" r="1.75" class="${cls}-fill" opacity="0.78"/>`
      );
    }
  });
  // Delicate critical-strip harmonic Standing Wave (Re(s) = 1/2 ± δ)
  const critWave = samplePath(
    (u) => {
      const y = yTop + 26 + u * (yBot - yTop - 52);
      const env = Math.sin(Math.PI * u);
      const dx = 11.5 * env * Math.sin(9 * Math.PI * u);
      return [X_MID + dx, y];
    },
    0,
    1,
    180
  );
  critEls.push(`<path d="${critWave}" class="plate-math" stroke-width="0.85" opacity="0.38"/>`);
  if (interactive) {
    critEls.push(
      `<line x1="${X_MID}" y1="${yTop}" x2="${X_MID}" y2="${yBot}" class="plate-hit-stroke" data-plate-locus="critical-line"/>`
    );
  }

  layers.push(`<g id="coordinate-axes">${axes.join('\n')}</g>`);
  layers.push(
    `<g id="locus-critical-line" data-locus-group="critical-line" class="${locusClass('critical-line').trim()}">${critEls.join('\n')}</g>`
  );

  // 3. EQUATORIAL CADENCE PIPS (ALL 490 BREAKTHROUGHS, 1969–2026)
  if (breakthroughs.length > 0) {
    const sorted = [...breakthroughs].sort((a, b) => a.date.localeCompare(b.date));
    const pips = [];
    for (let i = 0; i < sorted.length; i++) {
      const b = sorted[i];
      const yr = Number(String(b.date).slice(0, 4)) || 2024;
      if (yr > maxYear) continue;
      const isMatched = !matchedIds || matchedIds.has(b.id);
      const x = dateToPlateX(b.date);
      const cls = DISC_CLASS[b.discipline] || 'plate-math';
      const dir = i % 2 === 0 ? -1 : 1;
      const len = 3.6 + ((i * 7) % 5) * 1.15;
      const op = isMatched ? 0.54 : 0.1;
      pips.push(
        `<line x1="${f(x)}" y1="${f(CY + dir * 2.1)}" x2="${f(x)}" y2="${f(CY + dir * (2.1 + len))}" class="${cls}" stroke-width="0.9" opacity="${op}"/>`
      );
    }
    if (interactive) {
      pips.push(
        `<line x1="${X_MIN}" y1="${CY}" x2="${X_MAX}" y2="${CY}" class="plate-hit-stroke" data-plate-locus="equatorial-cadence"/>`
      );
    }
    layers.push(
      `<g id="data-cadence-pips" data-locus-group="equatorial-cadence" class="${locusClass('equatorial-cadence').trim()}">${pips.join('')}</g>`
    );
  }

  if (showCurves) {
    // 4. LEFT HEMISPHERE — MATHEMATICS & CS/AI
    const poincareEls = [];
    const poincareCircleD = `M${LDX - LDR} ${CY} A${LDR} ${LDR} 0 1 1 ${LDX + LDR} ${CY} A${LDR} ${LDR} 0 1 1 ${LDX - LDR} ${CY}`;
    poincareEls.push(
      `<circle cx="${LDX}" cy="${CY}" r="${LDR}" class="plate-math" stroke-width="2.1"/>`
    );
    poincareEls.push(hitCircle(LDX, CY, LDR, 'poincare-disk'));

    // Western sweeping involutes + Stereographic Exotic 4-Sphere Hopf Fiber Circles around (400, 450)
    const westArc1 = arcThrough(X_LEFT, CY, 294, CY + 138, 42);
    const westArc2 = arcThrough(X_LEFT, CY, 294, CY - 138, -42);
    poincareEls.push(`<path d="${westArc1}" class="plate-math" stroke-width="1.75"/>`);
    poincareEls.push(`<path d="${westArc2}" class="plate-math" stroke-width="1.35" opacity="0.66"/>`);
    poincareEls.push(
      `<circle cx="364" cy="${CY - 48}" r="54" class="plate-math" stroke-width="1.05" stroke-dasharray="5 3.5" opacity="0.58"/>`
    );
    poincareEls.push(
      `<circle cx="364" cy="${CY + 48}" r="54" class="plate-math" stroke-width="1.05" stroke-dasharray="5 3.5" opacity="0.58"/>`
    );

    // Exact Poincaré hyperbolic geodesics
    const geoPairs = [
      { a1: -Math.PI * 0.72, a2: -Math.PI * 0.08, cls: 'plate-math', sw: 1.5 },
      { a1: Math.PI * 0.72, a2: Math.PI * 0.08, cls: 'plate-math', sw: 1.5 },
      { a1: -Math.PI * 0.88, a2: -Math.PI * 0.28, cls: 'plate-math', sw: 1.35 },
      { a1: Math.PI * 0.88, a2: Math.PI * 0.28, cls: 'plate-math', sw: 1.35 },
      { a1: -Math.PI * 0.62, a2: Math.PI * 0.28, cls: 'plate-cs', sw: 1.3 },
      { a1: Math.PI * 0.62, a2: -Math.PI * 0.28, cls: 'plate-cs', sw: 1.3 },
      { a1: -Math.PI * 0.44, a2: Math.PI * 0.44, cls: 'plate-chem', sw: 1.25 },
      { a1: -Math.PI * 0.3, a2: Math.PI * 0.3, cls: 'plate-physics', sw: 1.25 },
    ];
    for (const { a1, a2, cls, sw } of geoPairs) {
      const gd = hyperbolicGeodesic(LDX, CY, LDR, a1, a2);
      poincareEls.push(`<path d="${gd}" class="${cls}" stroke-width="${sw}" opacity="0.9"/>`);
    }
    poincareEls.push(hitPath(poincareCircleD, 'poincare-disk'));
    layers.push(
      `<g id="locus-poincare-disk" data-locus-group="poincare-disk" class="${locusClass('poincare-disk').trim()}">${poincareEls.join('\n')}</g>`
    );

    // 4b. Mordell–Vojta & abc Diophantine Elliptic Foliation + Arithmetic Tensor Hyperbolas
    const diophEls = [];
    diophEls.push(
      `<circle cx="678" cy="${CY}" r="122" class="plate-math" stroke-width="1.35" opacity="0.84"/>`
    );
    diophEls.push(
      `<circle cx="596" cy="${CY}" r="106" class="plate-physics" stroke-width="1.15" opacity="0.62"/>`
    );
    diophEls.push(
      `<circle cx="508" cy="${CY}" r="108" class="plate-chem" stroke-width="1.15" opacity="0.58"/>`
    );
    // Real elliptic / Cassini-Mordell foliation curves nested around (540, 450)
    for (const [scaleA, scaleB, op] of [
      [88, 62, 0.88],
      [62, 42, 0.68],
    ]) {
      const mordellLoop = samplePath(
        (t) => {
          const c = Math.cos(t);
          const s = Math.sin(t);
          const pinch = 1 + 0.32 * c;
          return [536 + scaleA * c, CY + scaleB * s * pinch];
        },
        0,
        2 * Math.PI,
        160,
        true
      );
      diophEls.push(
        `<path d="${mordellLoop}" class="plate-math" stroke-width="1.3" opacity="${op}"/>`
      );
      diophEls.push(hitPath(mordellLoop, 'diophantine-foliation'));
    }
    // Conjugate arithmetic tensor hyperbola branches
    for (const sign of [-1, 1]) {
      const tensorBranch = samplePath(
        (u) => [536 + 52 * Math.sinh(u), CY + sign * 38 * Math.cosh(u)],
        -1.08,
        1.08,
        90
      );
      diophEls.push(
        `<path d="${tensorBranch}" class="plate-math" stroke-width="1.05" stroke-dasharray="4 3" opacity="0.66"/>`
      );
    }
    layers.push(
      `<g id="locus-diophantine-foliation" data-locus-group="diophantine-foliation" class="${locusClass('diophantine-foliation').trim()}">${diophEls.join('\n')}</g>`
    );

    // 4c. Coaxial Steiner Lunes + Algorithmic Octagram & Proof-Complexity Chord Web
    const algEls = [];
    const luneSagittas = [
      { h: 200, cls: 'plate-math', sw: 1.6, op: 0.92 },
      { h: -200, cls: 'plate-math', sw: 1.6, op: 0.92 },
      { h: 138, cls: 'plate-cs', sw: 1.45, op: 0.88 },
      { h: -138, cls: 'plate-cs', sw: 1.45, op: 0.88 },
      { h: 82, cls: 'plate-bio', sw: 1.25, op: 0.78 },
      { h: -82, cls: 'plate-bio', sw: 1.25, op: 0.78 },
    ];
    for (const { h, cls, sw, op } of luneSagittas) {
      const ld = arcThrough(X_LEFT, CY, X_MID, CY, h);
      algEls.push(`<path d="${ld}" class="${cls}" stroke-width="${sw}" opacity="${op}"/>`);
      if (cls === 'plate-cs') algEls.push(hitPath(ld, 'algorithmic-octagram'));
    }
    algEls.push(
      `<circle cx="718" cy="${CY}" r="82" class="plate-cs" stroke-width="1.35" opacity="0.88"/>`
    );
    // Inscribed 8-vertex TC0-Frege / 3SUM proof-complexity chords inside (718, 450, r=82)
    const octPts = Array.from({ length: 8 }, (_, i) => {
      const a = (i * Math.PI) / 4 + Math.PI / 8;
      return [718 + 82 * Math.cos(a), CY + 82 * Math.sin(a)];
    });
    let chordWeb = '';
    for (let i = 0; i < 8; i++) {
      const p1 = octPts[i];
      const p2 = octPts[(i + 3) % 8];
      chordWeb += `M${f(p1[0])} ${f(p1[1])} L${f(p2[0])} ${f(p2[1])} `;
    }
    algEls.push(
      `<path d="${chordWeb.trim()}" class="plate-cs" stroke-width="0.9" opacity="0.46"/>`
    );
    algEls.push(hitCircle(718, CY, 82, 'algorithmic-octagram'));
    layers.push(
      `<g id="locus-algorithmic-octagram" data-locus-group="algorithmic-octagram" class="${locusClass('algorithmic-octagram').trim()}">${algEls.join('\n')}</g>`
    );

    // 4d. Faceted Polytope / Sphere-Packing Crown + Reinhardt Smoothed Octagon
    const crownEls = [];
    const crestThetaL = Math.PI * 0.57;
    const crestThetaM1 = Math.PI * 0.45;
    const crestThetaM2 = Math.PI * 0.31;
    const crestThetaR = Math.PI * 0.16;

    for (const sign of [-1, 1]) {
      const pL = [
        LDX + LDR * Math.cos(sign * crestThetaL),
        CY + LDR * Math.sin(sign * crestThetaL),
      ];
      const pM1 = [
        LDX + LDR * Math.cos(sign * crestThetaM1),
        CY + LDR * Math.sin(sign * crestThetaM1),
      ];
      const pM2 = [
        LDX + LDR * Math.cos(sign * crestThetaM2),
        CY + LDR * Math.sin(sign * crestThetaM2),
      ];
      const pR = [
        LDX + LDR * Math.cos(sign * crestThetaR),
        CY + LDR * Math.sin(sign * crestThetaR),
      ];

      const apex = [568, CY + sign * 308];
      const ridge1 = [624, CY + sign * 274];
      const ridge2 = [682, CY + sign * 232];
      const ridge3 = [734, CY + sign * 178];
      const pZero = [X_MID, CY];

      const crestD = `M${f(pL[0])} ${f(pL[1])} L${f(apex[0])} ${f(apex[1])} L${f(ridge1[0])} ${f(ridge1[1])} L${f(ridge2[0])} ${f(ridge2[1])} L${f(ridge3[0])} ${f(ridge3[1])} L${f(pZero[0])} ${f(pZero[1])}`;
      crownEls.push(
        `<path d="${crestD}" class="plate-math" stroke-width="1.75" stroke-linejoin="round"/>`
      );
      crownEls.push(hitPath(crestD, 'polytope-crown'));
      crownEls.push(
        `<path d="M${f(apex[0])} ${f(apex[1])} L${f(pM1[0])} ${f(pM1[1])} M${f(ridge1[0])} ${f(ridge1[1])} L${f(pM1[0])} ${f(pM1[1])} M${f(ridge1[0])} ${f(ridge1[1])} L${f(pM2[0])} ${f(pM2[1])} M${f(ridge2[0])} ${f(ridge2[1])} L${f(pM2[0])} ${f(pM2[1])} M${f(ridge2[0])} ${f(ridge2[1])} L${f(pR[0])} ${f(pR[1])} M${f(ridge3[0])} ${f(ridge3[1])} L${f(pR[0])} ${f(pR[1])}" class="plate-math" stroke-width="1.15" opacity="0.78"/>`
      );
      crownEls.push(
        `<path d="M${f(pL[0])} ${f(pL[1])} L${f(ridge1[0])} ${f(ridge1[1])} M${f(pM1[0])} ${f(pM1[1])} L${f(ridge2[0])} ${f(ridge2[1])}" class="plate-physics" stroke-width="1.0" opacity="0.62"/>`
      );
      crownEls.push(
        `<path d="${arcThrough(apex[0], apex[1], X_MID, CY + sign * 336, -sign * 22)}" class="plate-math" stroke-width="1.15" opacity="${sign === 1 ? 0.68 : 0.5}"/>`
      );
    }
    // Reinhardt Smoothed Octagon around (670, 450)
    const reinhardtOct = samplePath(
      (t) => {
        const superR = 26 / Math.pow(Math.pow(Math.abs(Math.cos(2 * t)), 3.2) + Math.pow(Math.abs(Math.sin(2 * t)), 3.2), 0.11);
        return [670 + superR * Math.cos(t), CY + superR * Math.sin(t)];
      },
      0,
      2 * Math.PI,
      128,
      true
    );
    crownEls.push(
      `<path d="${reinhardtOct}" class="plate-math" stroke-width="1.1" opacity="0.74"/>`
    );
    layers.push(
      `<g id="locus-polytope-crown" data-locus-group="polytope-crown" class="${locusClass('polytope-crown').trim()}">${crownEls.join('\n')}</g>`
    );

    // 5. CENTRAL SINGULARITY — BIPOLAR APOLLONIAN RINGS & BERNOULLI LEMNISCATE
    const centerEls = [];
    for (const [r, cls, sw] of [
      [28, 'plate-cs', 1.5],
      [48, 'plate-math', 1.45],
      [72, 'plate-cs', 1.2],
    ]) {
      centerEls.push(
        `<circle cx="${X_MID - r}" cy="${CY}" r="${r}" class="${cls}" stroke-width="${sw}" opacity="0.92"/>`
      );
      centerEls.push(
        `<circle cx="${X_MID + r}" cy="${CY}" r="${r}" class="${cls}" stroke-width="${sw}" opacity="0.92"/>`
      );
    }

    const lemA = 176;
    const evalLemniscate = (t) => {
      const s = Math.sin(t);
      const c = Math.cos(t);
      const denom = 1 + s * s;
      return [X_MID + (lemA * c) / denom, CY + (lemA * s * c) / denom];
    };
    const lemniscate = samplePath(evalLemniscate, 0, 2 * Math.PI, 240, true);
    centerEls.push(`<path d="${lemniscate}" class="plate-physics" stroke-width="1.4" opacity="0.8"/>`);
    // 6 Self-governing multi-agent consensus nodes along the Bernoulli Lemniscate lobes
    for (const lt of [0.35, 1.05, 2.09, 2.79, 3.49, 5.23]) {
      const [lx, ly] = evalLemniscate(lt);
      centerEls.push(`<circle cx="${f(lx)}" cy="${f(ly)}" r="2.2" class="plate-cs-fill" opacity="0.82"/>`);
    }
    centerEls.push(hitPath(lemniscate, 'neuro-symbolic-bridge'));
    layers.push(
      `<g id="central-singularity" data-locus-group="neuro-symbolic-bridge" class="${locusClass('neuro-symbolic-bridge').trim()}">${centerEls.join('\n')}</g>`
    );

    // 6. RIGHT HEMISPHERE — PHYSICS & QUANTUM, BIOLOGY & MEDICINE, CHEMISTRY & MATERIALS
    const rightCrossDy = Math.sqrt(RDR * RDR - (X_RIGHT - RDX) ** 2);
    const yRightTop = CY - rightCrossDy;
    const yRightBot = CY + rightCrossDy;
    const nodeUR = [X_RIGHT, 256];
    const nodeLR = [X_RIGHT, 644];
    const sp1Cx = 944;
    const sp1Cy = 374;
    const sp2Cx = 1106;
    const sp2Cy = 264;
    const sp3Cx = 972;
    const sp3Cy = 574;
    const csNodeLR = [974, 630];
    const chemNode = [1134, 650];
    const lowerBioArc = arcGeometry(csNodeLR[0], csNodeLR[1], chemNode[0], chemNode[1], 24);
    const bioNodeLR = lowerBioArc.at(0.48);

    // 6a. Biomolecular Helix (AlphaFold / RFdiffusion / Evo)
    const helixEls = [];
    helixEls.push(
      `<path d="M${X_MID} ${CY} A${RDR} ${RDR} 0 0 1 ${X_MAX} ${CY}" class="plate-bio" stroke-width="2.15"/>`
    );
    helixEls.push(
      `<path d="${arcThrough(X_MID, CY, X_RIGHT, yRightTop, 92)}" class="plate-cs" stroke-width="1.45" opacity="0.82"/>`
    );
    const bowlR = 126;
    helixEls.push(
      `<path d="M${X_RIGHT - bowlR} ${CY - bowlR} A${bowlR} ${bowlR} 0 0 0 ${X_RIGHT + bowlR} ${CY - bowlR}" class="plate-bio" stroke-width="1.75"/>`
    );
    helixEls.push(
      `<path d="M${X_RIGHT - bowlR} ${CY + bowlR} A${bowlR} ${bowlR} 0 0 1 ${X_RIGHT + bowlR} ${CY + bowlR}" class="plate-math" stroke-width="1.75"/>`
    );

    const helixLeftArc = arcGeometry(X_MID, CY, nodeUR[0], nodeUR[1], 44);
    const helixRightArc = arcGeometry(nodeUR[0], nodeUR[1], X_MAX, CY, 54);
    const evalHelixSpine = (t) => {
      const eps = 1e-4;
      const sample = (u) =>
        u <= 0.56 ? helixLeftArc.at(u / 0.56) : helixRightArc.at((u - 0.56) / 0.44);
      const [x, y] = sample(t);
      const [x0, y0] = sample(Math.max(0, t - eps));
      const [x1, y1] = sample(Math.min(1, t + eps));
      const dx = x1 - x0;
      const dy = y1 - y0;
      const len = Math.hypot(dx, dy) || 1;
      return { x, y, nx: -dy / len, ny: dx / len };
    };
    const helixAmp = (t) => {
      const nodePinch = Math.min(1, Math.abs(t - 0.56) * 5.5);
      return 14.5 * Math.sin(Math.PI * t) * (0.22 + 0.78 * nodePinch);
    };
    const strand1 = samplePath(
      (t) => {
        const { x, y, nx, ny } = evalHelixSpine(t);
        const off = helixAmp(t) * Math.sin(7.0 * Math.PI * t);
        return [x + nx * off, y + ny * off];
      },
      0,
      1,
      280
    );
    const strand2 = samplePath(
      (t) => {
        const { x, y, nx, ny } = evalHelixSpine(t);
        const off = -helixAmp(t) * Math.sin(7.0 * Math.PI * t);
        return [x + nx * off, y + ny * off];
      },
      0,
      1,
      280
    );
    const rungs = [];
    for (let i = 2; i <= 26; i++) {
      const t = i / 28;
      const { x, y, nx, ny } = evalHelixSpine(t);
      const off = helixAmp(t) * Math.sin(7.0 * Math.PI * t);
      if (Math.abs(off) > 3.2) {
        rungs.push(`M${f(x + nx * off)} ${f(y + ny * off)} L${f(x - nx * off)} ${f(y - ny * off)}`);
      }
    }
    helixEls.push(`<path d="${rungs.join(' ')}" class="plate-bio" stroke-width="0.85" opacity="0.36"/>`);
    helixEls.push(`<path d="${strand1}" class="plate-bio" stroke-width="1.65" opacity="0.94"/>`);
    helixEls.push(`<path d="${strand2}" class="plate-cs" stroke-width="1.4" opacity="0.82"/>`);
    helixEls.push(hitPath(strand1, 'biomolecular-helix'));
    layers.push(
      `<g id="locus-biomolecular-helix" data-locus-group="biomolecular-helix" class="${locusClass('biomolecular-helix').trim()}">${helixEls.join('\n')}</g>`
    );

    // 6b. Evo Viable Bacteriophage Capsid + CellGemma Perturbation Manifold around (1106, 264)
    const capsidEls = [];
    capsidEls.push(
      `<circle cx="${sp2Cx}" cy="${sp2Cy}" r="52" class="plate-bio" stroke-width="1.45" opacity="0.86"/>`
    );
    // Orthographic 20-facet icosahedral viral capsid projection (r = 34)
    const hexCap = Array.from({ length: 6 }, (_, i) => {
      const a = (i * Math.PI) / 3 - Math.PI / 2;
      return [sp2Cx + 34 * Math.cos(a), sp2Cy + 34 * Math.sin(a)];
    });
    const triCap = Array.from({ length: 3 }, (_, i) => {
      const a = (i * 2 * Math.PI) / 3 - Math.PI / 2;
      return [sp2Cx + 18 * Math.cos(a), sp2Cy + 18 * Math.sin(a)];
    });
    const hexCapD =
      hexCap.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${f(x)} ${f(y)}`).join(' ') + ' Z';
    const triCapD =
      triCap.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${f(x)} ${f(y)}`).join(' ') + ' Z';
    let capRibs = '';
    for (let i = 0; i < 6; i++) {
      const tPt = triCap[Math.floor(i / 2) % 3];
      const tPt2 = triCap[(Math.floor((i + 1) / 2)) % 3];
      capRibs += `M${f(hexCap[i][0])} ${f(hexCap[i][1])} L${f(tPt[0])} ${f(tPt[1])} `;
      if (i % 2 === 1) {
        capRibs += `M${f(hexCap[i][0])} ${f(hexCap[i][1])} L${f(tPt2[0])} ${f(tPt2[1])} `;
      }
    }
    capsidEls.push(`<path d="${hexCapD} ${triCapD}" class="plate-bio" stroke-width="1.0" opacity="0.68"/>`);
    capsidEls.push(`<path d="${capRibs.trim()}" class="plate-bio" stroke-width="0.8" opacity="0.48"/>`);
    // CellGemma single-cell perturbation response trajectories (outer concentric dashed manifold)
    capsidEls.push(
      `<circle cx="${sp2Cx}" cy="${sp2Cy}" r="66" class="plate-bio" stroke-width="0.95" stroke-dasharray="4 3.5" opacity="0.54"/>`
    );
    capsidEls.push(hitCircle(sp2Cx, sp2Cy, 56, 'cellular-capsid-shell'));
    layers.push(
      `<g id="locus-cellular-capsid-shell" data-locus-group="cellular-capsid-shell" class="${locusClass('cellular-capsid-shell').trim()}">${capsidEls.join('\n')}</g>`
    );

    // 6c. Connectome Arc & Synaptic Arbor
    const connEls = [];
    connEls.push(`<path d="${arcThrough(X_MID, CY, csNodeLR[0], csNodeLR[1], -58)}" class="plate-cs" stroke-width="1.55"/>`);
    connEls.push(`<path d="${lowerBioArc.d}" class="plate-bio" stroke-width="1.65"/>`);
    connEls.push(
      `<path d="${arcThrough(csNodeLR[0], csNodeLR[1], X_RIGHT, yRightBot, -68)}" class="plate-bio" stroke-width="1.45" opacity="0.88"/>`
    );
    connEls.push(
      `<path d="${arcThrough(bioNodeLR[0], bioNodeLR[1], nodeLR[0], nodeLR[1], -28)}" class="plate-bio" stroke-width="1.15" opacity="0.72"/>`
    );
    // Delicate bifurcating dendritic arbor filaments from bioNodeLR
    connEls.push(
      `<path d="${arcThrough(bioNodeLR[0], bioNodeLR[1], 1018, 668, 14)} ${arcThrough(bioNodeLR[0], bioNodeLR[1], 1086, 678, -14)}" class="plate-bio" stroke-width="0.95" opacity="0.58"/>`
    );
    connEls.push(hitPath(lowerBioArc.d, 'connectome-arc'));
    layers.push(
      `<g id="locus-connectome-arc" data-locus-group="connectome-arc" class="${locusClass('connectome-arc').trim()}">${connEls.join('\n')}</g>`
    );

    // 6d. Navier–Stokes Fluid Vortices & Planetary Operator Geodesics
    const fluidEls = [];
    const fluidOuterArc = `M${X_MAX} ${CY} A${RDR} ${RDR} 0 0 1 ${X_MID} ${CY}`;
    fluidEls.push(`<path d="${fluidOuterArc}" class="plate-physics" stroke-width="2.15"/>`);
    fluidEls.push(
      `<path d="${arcThrough(X_MID, CY, X_RIGHT, yRightBot, -108)}" class="plate-math" stroke-width="1.55" opacity="0.88"/>`
    );
    const dipR = 178;
    fluidEls.push(
      `<path d="M${X_RIGHT - dipR} ${CY} A${dipR} ${dipR} 0 0 1 ${X_RIGHT + dipR} ${CY}" class="plate-chem" stroke-width="1.2" opacity="0.58" stroke-dasharray="6 4"/>`
    );
    fluidEls.push(
      `<path d="M${X_RIGHT - dipR} ${CY} A${dipR} ${dipR} 0 0 0 ${X_RIGHT + dipR} ${CY}" class="plate-physics" stroke-width="1.2" opacity="0.58" stroke-dasharray="6 4"/>`
    );

    const sp1Path = logSpiral(
      sp1Cx,
      sp1Cy,
      Math.hypot(X_MID - sp1Cx, CY - sp1Cy),
      4.5,
      Math.atan2(CY - sp1Cy, X_MID - sp1Cx),
      Math.atan2(CY - sp1Cy, X_MID - sp1Cx) + 3.45 * Math.PI,
      260
    );
    fluidEls.push(`<path d="${sp1Path}" class="plate-math" stroke-width="1.6" opacity="0.92"/>`);

    const sp2Start = Math.atan2(CY - sp2Cy, X_MID - sp2Cx);
    const sp2Path = logSpiral(
      sp2Cx,
      sp2Cy,
      Math.hypot(X_MID - sp2Cx, CY - sp2Cy),
      3.6,
      sp2Start,
      sp2Start + 3.05 * Math.PI,
      300
    );
    fluidEls.push(`<path d="${sp2Path}" class="plate-cs" stroke-width="1.55" opacity="0.9"/>`);

    const sp3Start = Math.atan2(CY - sp3Cy, X_MID - sp3Cx);
    const sp3Path = logSpiral(
      sp3Cx,
      sp3Cy,
      Math.hypot(X_MID - sp3Cx, CY - sp3Cy),
      4.2,
      sp3Start,
      sp3Start - 3.65 * Math.PI,
      280
    );
    fluidEls.push(`<path d="${sp3Path}" class="plate-physics" stroke-width="1.6" opacity="0.92"/>`);
    fluidEls.push(hitPath(sp3Path, 'navier-stokes-vortices'));
    fluidEls.push(hitPath(sp1Path, 'navier-stokes-vortices'));
    layers.push(
      `<g id="locus-navier-stokes-vortices" data-locus-group="navier-stokes-vortices" class="${locusClass('navier-stokes-vortices').trim()}">${fluidEls.join('\n')}</g>`
    );

    // 6e. Quantum Stabilizer & Magic-State Shells around (1200, 256) and (1200, 644)
    const quantEls = [];
    const qArc1 = arcThrough(nodeUR[0], nodeUR[1], X_MAX, CY, 74);
    const qArc2 = arcThrough(nodeLR[0], nodeLR[1], X_MAX, CY, -76);
    quantEls.push(`<path d="${qArc1}" class="plate-physics" stroke-width="1.75"/>`);
    quantEls.push(
      `<path d="${arcThrough(X_MID + 96, CY, nodeUR[0], nodeUR[1], -62)}" class="plate-physics" stroke-width="1.5" opacity="0.9"/>`
    );
    quantEls.push(
      `<path d="${arcThrough(sp2Cx, sp2Cy - 52, nodeUR[0], nodeUR[1], 32)}" class="plate-physics" stroke-width="1.45"/>`
    );
    quantEls.push(`<path d="${qArc2}" class="plate-physics" stroke-width="1.75"/>`);
    quantEls.push(
      `<path d="${arcThrough(nodeLR[0], nodeLR[1], X_RIGHT, yRightBot, 58)}" class="plate-physics" stroke-width="1.4" opacity="0.84"/>`
    );
    // Stabilizer magic-state decagonal rings around nodeUR and nodeLR
    for (const [qx, qy, qr] of [
      [nodeUR[0], nodeUR[1], 25],
      [nodeLR[0], nodeLR[1], 23],
    ]) {
      const deca =
        Array.from({ length: 10 }, (_, i) => {
          const a = (i * Math.PI) / 5 - Math.PI / 2;
          return `${i === 0 ? 'M' : 'L'}${f(qx + qr * Math.cos(a))} ${f(qy + qr * Math.sin(a))}`;
        }).join(' ') + ' Z';
      quantEls.push(`<path d="${deca}" class="plate-physics" stroke-width="0.95" opacity="0.62"/>`);
      quantEls.push(hitCircle(qx, qy, qr + 8, 'quantum-stabilizer'));
    }
    quantEls.push(hitPath(qArc1, 'quantum-stabilizer'));
    layers.push(
      `<g id="locus-quantum-stabilizer" data-locus-group="quantum-stabilizer" class="${locusClass('quantum-stabilizer').trim()}">${quantEls.join('\n')}</g>`
    );

    // 6f. Chemistry & Materials — Bravais Hexagonal Shell & PES Osculating Loop
    const chemEls = [];
    const chemMainArc = arcThrough(chemNode[0], chemNode[1], X_MAX, CY, -108);
    chemEls.push(
      `<path d="${arcThrough(X_MID, CY, X_RIGHT, CY - 194, -52)}" class="plate-chem" stroke-width="1.3" opacity="0.72"/>`
    );
    chemEls.push(
      `<path d="${arcThrough(X_RIGHT, CY - 194, X_MAX, CY, 44)}" class="plate-chem" stroke-width="1.3" opacity="0.72"/>`
    );
    chemEls.push(`<path d="${chemMainArc}" class="plate-chem" stroke-width="1.8"/>`);
    chemEls.push(
      `<path d="${arcThrough(X_MID + 96, CY, nodeLR[0], nodeLR[1], 62)}" class="plate-chem" stroke-width="1.5" opacity="0.88"/>`
    );
    chemEls.push(
      `<circle cx="${chemNode[0] - 24}" cy="${chemNode[1] + 18}" r="42" class="plate-chem" stroke-width="1.35" opacity="0.84"/>`
    );
    // Second-shell Bravais honeycomb coordination ring + Li+ vertices around chemNode (1134, 650)
    const bravaisR = 33;
    const bravaisPts = Array.from({ length: 6 }, (_, i) => {
      const a = (i * Math.PI) / 3;
      return [chemNode[0] + bravaisR * Math.cos(a), chemNode[1] + bravaisR * Math.sin(a)];
    });
    const bravaisHex =
      bravaisPts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${f(x)} ${f(y)}`).join(' ') + ' Z';
    chemEls.push(`<path d="${bravaisHex}" class="plate-chem" stroke-width="1.05" opacity="0.68"/>`);
    for (const [bx, by] of bravaisPts) {
      chemEls.push(`<circle cx="${f(bx)}" cy="${f(by)}" r="1.9" class="plate-chem-fill" opacity="0.78"/>`);
    }
    chemEls.push(hitPath(chemMainArc, 'crystal-lattice'));
    chemEls.push(hitCircle(chemNode[0], chemNode[1], 38, 'crystal-lattice'));
    layers.push(
      `<g id="locus-crystal-lattice" data-locus-group="crystal-lattice" class="${locusClass('crystal-lattice').trim()}">${chemEls.join('\n')}</g>`
    );
  }

  // 7. 7 LITERATURE AUDIT VERNIER MERIDIAN RING (r = 118 around (800, 450))
  if (showAudits) {
    const auditEls = [];
    const vernierR = 118;
    auditEls.push(
      `<circle cx="${X_MID}" cy="${CY}" r="${vernierR}" class="plate-axis-faint" stroke-width="0.85" stroke-dasharray="2.5 4.5" opacity="0.45"/>`
    );
    const auditList = audits.length > 0 ? audits : Array.from({ length: auditCount }, (_, i) => ({ id: `audit-${i}` }));
    auditList.forEach((a, idx) => {
      const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / auditList.length;
      const ax = X_MID + vernierR * Math.cos(angle);
      const ay = CY + vernierR * Math.sin(angle);
      const cls =
        a.verdictTone === 'verified'
          ? 'plate-bio'
          : a.verdictTone === 'caution'
            ? 'plate-physics'
            : 'plate-math';
      const dSize = 4.6;
      const diamond = `M${f(ax)} ${f(ay - dSize)} L${f(ax + dSize)} ${f(ay)} L${f(ax)} ${f(ay + dSize)} L${f(ax - dSize)} ${f(ay)} Z`;
      const auditAttr =
        interactive && a.id
          ? ` class="plate-audit-diamond" data-plate-audit="${escapeHtml(a.id)}" data-plate-locus="audit-vernier"`
          : '';
      auditEls.push(
        `<g${auditAttr}><path d="${diamond}" class="plate-bg-fill" stroke="none"/><path d="${diamond}" class="${cls}" stroke-width="1.35"/></g>`
      );
    });
    if (interactive) {
      auditEls.push(hitCircle(X_MID, CY, vernierR, 'audit-vernier'));
    }
    layers.push(
      `<g id="locus-audit-vernier" data-locus-group="audit-vernier" class="${locusClass('audit-vernier').trim()}">${auditEls.join('\n')}</g>`
    );
  }

  // 8. ALL 490 BREAKTHROUGH CONSTELLATION STARS
  if (showStars && breakthroughs.length > 0) {
    const stars = computeConstellationStars(breakthroughs);
    const activeLocus = activeLocusId ? PLATE_LOCI_MAP.get(activeLocusId) : null;
    const locusFeaturedSet = activeLocus ? new Set(activeLocus.landmarkIds || []) : null;

    const starEls = [];
    for (const s of stars) {
      if (s.year > maxYear) continue;
      const isFilterMatch = !matchedIds || matchedIds.has(s.id);
      const isLocusMatch =
        !activeLocus ||
        locusFeaturedSet.has(s.id) ||
        activeLocus.discipline === 'All Disciplines' ||
        activeLocus.discipline === s.discipline;

      const isFeatured = locusFeaturedSet && locusFeaturedSet.has(s.id);
      const r = isFeatured ? 4.4 : f(1.45 + s.normImpact * 1.65);
      const op = !isFilterMatch || !isLocusMatch ? 0.11 : isFeatured ? 1 : f(0.5 + s.normImpact * 0.42);

      if (interactive) {
        starEls.push(
          `<g class="plate-star-node" data-plate-star="${escapeHtml(s.id)}" opacity="${op}">` +
            (s.verified || isFeatured
              ? `<circle cx="${f(s.x)}" cy="${f(s.y)}" r="${f(Number(r) + 2.3)}" class="${s.cls}" stroke-width="${isFeatured ? 1.3 : 0.7}" opacity="${isFeatured ? 0.95 : 0.48}"/>`
              : '') +
            `<circle cx="${f(s.x)}" cy="${f(s.y)}" r="${r}" class="${s.cls}-fill" stroke="none"/>` +
            `<circle cx="${f(s.x)}" cy="${f(s.y)}" r="6.5" fill="transparent" stroke="none"/>` +
          `</g>`
        );
      } else {
        if (s.verified) {
          starEls.push(
            `<circle cx="${f(s.x)}" cy="${f(s.y)}" r="${f(Number(r) + 2.0)}" class="${s.cls}" stroke-width="0.65" opacity="${f(Number(op) * 0.56)}"/>`
          );
        }
        starEls.push(
          `<circle cx="${f(s.x)}" cy="${f(s.y)}" r="${r}" class="${s.cls}-fill" stroke="none" opacity="${op}"/>`
        );
      }
    }
    layers.push(`<g id="plate-constellation-stars">${starEls.join('')}</g>`);
  }

  // 9. CRISP MATHEMATICAL & SCIENTIFIC ROSETTE NODES (All 5 Disciplines)
  if (showRosettes) {
    const nodes = [];
    const crestThetaL = Math.PI * 0.57;
    const pLTop = [LDX + LDR * Math.cos(-crestThetaL), CY + LDR * Math.sin(-crestThetaL)];
    const pLBot = [LDX + LDR * Math.cos(crestThetaL), CY + LDR * Math.sin(crestThetaL)];
    const csNodeLR = [974, 630];
    const chemNode = [1134, 650];
    const lowerBioArc = arcGeometry(csNodeLR[0], csNodeLR[1], chemNode[0], chemNode[1], 24);
    const bioNodeLR = lowerBioArc.at(0.48);

    nodes.push(renderRosette(pLTop[0], pLTop[1], 14.5, 'coxeter8', 'plate-math', 'polytope-crown', interactive));
    nodes.push(renderRosette(pLBot[0], pLBot[1], 14.5, 'coxeter8', 'plate-math', 'polytope-crown', interactive));
    nodes.push(renderRosette(670, CY, 13.5, 'coxeter8', 'plate-math', 'polytope-crown', interactive));

    nodes.push(renderRosette(706, CY, 11.5, 'hyper4', 'plate-cs', 'algorithmic-octagram', interactive));
    nodes.push(renderRosette(csNodeLR[0], csNodeLR[1], 12.5, 'hyper4', 'plate-cs', 'algorithmic-octagram', interactive));

    nodes.push(renderRosette(X_RIGHT, 256, 12.5, 'quantum5', 'plate-physics', 'quantum-stabilizer', interactive));
    nodes.push(renderRosette(X_RIGHT, 644, 11.5, 'quantum5', 'plate-physics', 'quantum-stabilizer', interactive));

    nodes.push(renderRosette(bioNodeLR[0], bioNodeLR[1], 12.5, 'helix10', 'plate-bio', 'connectome-arc', interactive));
    nodes.push(renderRosette(1106, 264, 10, 'helix10', 'plate-bio', 'cellular-capsid-shell', interactive));

    nodes.push(renderRosette(chemNode[0], chemNode[1], 17.5, 'hex6', 'plate-chem', 'crystal-lattice', interactive));

    const pins = [
      [X_LEFT, CY, 'plate-math'],
      [X_MID, CY, 'plate-axis'],
      [X_RIGHT, CY, 'plate-bio'],
      [X_MAX, CY, 'plate-physics'],
      [944, 374, 'plate-math'],
      [972, 574, 'plate-physics'],
    ];
    for (const [px, py, cls] of pins) {
      nodes.push(`<circle cx="${f(px)}" cy="${f(py)}" r="3.6" class="plate-bg-fill" stroke="none"/>`);
      nodes.push(`<circle cx="${f(px)}" cy="${f(py)}" r="3.4" class="${cls}" stroke-width="1.4"/>`);
    }

    layers.push(`<g id="focal-rosettes">${nodes.join('\n')}</g>`);
  }

  // 10. OPTIONAL ARCHIVAL COPPERPLATE ANNOTATIONS (for Interactive Explorer)
  if (showAnnotations && !standalone) {
    const annos = PLATE_LOCI.map((l) => {
      const [lx, ly, anchor] = l.labelPos;
      const isDim = activeLocusId && activeLocusId !== l.id;
      return `
        <g class="${isDim ? 'plate-locus-dim' : ''}" data-plate-locus="${l.id}">
          <text x="${lx}" y="${ly}" text-anchor="${anchor}" class="plate-anno-text">${escapeHtml(l.shortLabel.toUpperCase())}</text>
        </g>
      `;
    });
    layers.push(`<g id="plate-annotations">${annos.join('')}</g>`);
  }

  const idAttr = svgId ? ` id="${svgId}"` : '';
  const attrs = standalone
    ? `xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-labelledby="plate-i-title plate-i-desc"`
    : `class="plate-i-svg"${idAttr} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="plate-i-title plate-i-desc"`;

  return `<svg ${attrs}>
  <title id="plate-i-title">Plate I — Novum Index Mathematical &amp; Scientific Cartography</title>
  <desc id="plate-i-desc">Mathematical vector engraving uniting all five Novum Index disciplines across ${totalCount} verified AI-enabled breakthroughs (1969–2026) and ${auditCount} literature-audit campaigns: Riemann &amp; Extended RH L-function zeros, Poincaré hyperbolic geodesics, exotic 4-sphere Hopf fibers, Mordell–Vojta Diophantine curves, Reinhardt &amp; E8 Coxeter rosettes (Mathematics); Bernoulli neuro-symbolic lemniscate and TC0-Frege algorithmic octagrams (Computer Science &amp; AI); Navier–Stokes vortex spirals and Willow quantum stabilizer stars (Physics &amp; Quantum); AlphaFold double-helical ribbons, Evo icosahedral phage capsids, CellGemma perturbation shells, and whole-brain connectome arbors (Biology &amp; Medicine); and hexagonal Bravais crystal lattices (Chemistry &amp; Materials).</desc>
  ${styleBlock}
  ${layers.join('\n  ')}
</svg>
`;
}

function buildStarTooltipHtml(item) {
  const disc = DISCIPLINE_META[item.discipline];
  return `
    <div class="viz-tooltip__title">${escapeHtml(item.shortTitle || item.title)}</div>
    <div class="viz-tooltip__meta">
      #${String(item.rank).padStart(2, '0')} · ${escapeHtml(disc?.short || item.discipline)} · ${formatDate(item.date)}
    </div>
    <div>
      Impact <span class="viz-tooltip__score">${item.compositeScore.toFixed(1)}/100</span>
      · ${escapeHtml(item.verificationStatus)}
    </div>
    <div style="margin-top:0.25rem;font-size:0.73rem;color:var(--ink-muted);">Click to open breakthrough dossier →</div>
  `;
}

function buildLocusTooltipHtml(locus, rankedMap) {
  const topNames = (locus.landmarkIds || [])
    .map((id) => rankedMap.get(id))
    .filter(Boolean)
    .slice(0, 3)
    .map((b) => `<div>• #${String(b.rank).padStart(2, '0')} ${escapeHtml(b.shortTitle)} (${b.compositeScore.toFixed(1)})</div>`)
    .join('');

  return `
    <div class="viz-tooltip__title">${escapeHtml(locus.title)}</div>
    <div class="viz-tooltip__meta">${escapeHtml(locus.equation)}</div>
    <div style="font-size:0.77rem;color:var(--ink-secondary);line-height:1.42;">${escapeHtml(locus.description)}</div>
    ${topNames ? `<div class="viz-tooltip__list">${topNames}</div>` : ''}
  `;
}

function buildAuditTooltipHtml(audit) {
  return `
    <div class="viz-tooltip__title">${escapeHtml(audit.shortTitle || audit.title)}</div>
    <div class="viz-tooltip__meta">Companion Audit · ${escapeHtml(audit.domain)} · ${formatDate(audit.date)}</div>
    <div><span class="viz-tooltip__score">${escapeHtml(audit.errorVerdict)}</span></div>
    <div style="margin-top:0.25rem;font-size:0.73rem;color:var(--ink-muted);">Click to inspect Literature Audits →</div>
  `;
}

/**
 * Binds hover tooltips & click-to-inspect interactions onto any rendered Plate I SVG
 * (works for both the Hero Masthead preview and the Full Interactive Plate I stage).
 */
export function bindPlateSvgEvents(
  svgEl,
  rankedMap,
  audits = [],
  { showTooltip, hideTooltip, onSelectLocus, onOpenDossier, onOpenAudits } = {}
) {
  if (!svgEl) return;
  const auditMap = new Map((audits || []).map((a) => [a.id, a]));

  svgEl.addEventListener('pointermove', (ev) => {
    const starEl = ev.target.closest('[data-plate-star]');
    if (starEl) {
      const item = rankedMap.get(starEl.dataset.plateStar);
      if (item && showTooltip) showTooltip(ev, buildStarTooltipHtml(item));
      return;
    }

    const auditEl = ev.target.closest('[data-plate-audit]');
    if (auditEl) {
      const audit = auditMap.get(auditEl.dataset.plateAudit);
      if (audit && showTooltip) showTooltip(ev, buildAuditTooltipHtml(audit));
      return;
    }

    const locusEl = ev.target.closest('[data-plate-locus]');
    if (locusEl) {
      const locus = PLATE_LOCI_MAP.get(locusEl.dataset.plateLocus);
      if (locus && showTooltip) showTooltip(ev, buildLocusTooltipHtml(locus, rankedMap));
      return;
    }

    if (hideTooltip) hideTooltip();
  });

  svgEl.addEventListener('pointerleave', () => {
    if (hideTooltip) hideTooltip();
  });

  svgEl.addEventListener('click', (ev) => {
    const starEl = ev.target.closest('[data-plate-star]');
    if (starEl && onOpenDossier) {
      ev.stopPropagation();
      if (hideTooltip) hideTooltip();
      onOpenDossier(starEl.dataset.plateStar);
      return;
    }

    const auditEl = ev.target.closest('[data-plate-audit]');
    if (auditEl && onOpenAudits) {
      ev.stopPropagation();
      if (hideTooltip) hideTooltip();
      onOpenAudits(auditEl.dataset.plateAudit);
      return;
    }

    const locusEl = ev.target.closest('[data-plate-locus]');
    if (locusEl && onSelectLocus) {
      ev.stopPropagation();
      if (hideTooltip) hideTooltip();
      onSelectLocus(locusEl.dataset.plateLocus);
    }
  });
}

/**
 * Renders the Full-Width Interactive Plate I Scientific Cartography View (?view=plate).
 */
export function renderInteractivePlateView(filtered, allRanked, audits, plateState) {
  const matchedIds =
    filtered.length < allRanked.length ? new Set(filtered.map((b) => b.id)) : null;

  const visibleByYearCount = allRanked.filter((b) => {
    const yr = Number(String(b.date).slice(0, 4)) || 2024;
    return yr <= plateState.maxYear && (!matchedIds || matchedIds.has(b.id));
  }).length;

  const activeLocus = plateState.activeLocusId
    ? PLATE_LOCI_MAP.get(plateState.activeLocusId)
    : null;
  const rankedMap = new Map(allRanked.map((b) => [b.id, b]));
  const locusLandmarks = activeLocus
    ? (activeLocus.landmarkIds || []).map((id) => rankedMap.get(id)).filter(Boolean)
    : [];

  const svgMarkup = buildPlateSvg({
    breakthroughs: allRanked,
    audits,
    standalone: false,
    interactive: true,
    svgId: 'interactive-plate-svg',
    showCurves: plateState.showCurves,
    showStars: plateState.showStars,
    showRosettes: plateState.showRosettes,
    showAudits: plateState.showAudits,
    showAnnotations: plateState.showAnnotations,
    activeLocusId: plateState.activeLocusId,
    matchedIds,
    maxYear: plateState.maxYear,
  });

  return `
    <section class="viz-card viz-card--plate ${plateState.fullscreen ? 'viz-card--plate-fullscreen' : ''}" id="plate-explorer-card" aria-labelledby="plate-explorer-heading">
      <div class="viz-card__header plate-explorer__header">
        <div>
          <h2 class="viz-card__title" id="plate-explorer-heading">Plate I — Interactive Mathematical &amp; Scientific Cartography</h2>
          <p class="viz-card__desc">
            Every analytical curve, rosette, and celestial star encodes real discoveries across all 5 disciplines (${visibleByYearCount} of ${allRanked.length} breakthroughs illuminated through <strong class="mono">${plateState.maxYear}</strong>). Hover or click any curve, star, or vernier diamond to inspect.
          </p>
        </div>

        <div class="viz-toolbar">
          <button
            type="button"
            class="viz-share-btn"
            data-share-chart="plate"
            title="Export or share Plate I cartography"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg>
            <span>Share Plate</span>
          </button>
          <a
            href="./plate-i.svg"
            target="_blank"
            rel="noopener noreferrer"
            class="nav-btn nav-btn--xs"
            title="Open standalone archival vector SVG"
          >Vector SVG ↗</a>
          <button
            type="button"
            class="nav-btn nav-btn--xs ${plateState.fullscreen ? 'nav-btn--primary' : ''}"
            id="plate-fullscreen-btn"
            aria-pressed="${plateState.fullscreen ? 'true' : 'false'}"
          >${plateState.fullscreen ? 'Exit Fullscreen' : '⤢ Fullscreen'}</button>
        </div>
      </div>

      <div class="viz-subcontrols plate-controls-bar">
        <div class="viz-subcontrols__group">
          <span class="viz-ctrl-label">Layers</span>
          <div class="segmented-ctrl segmented-ctrl--sm" role="group" aria-label="Toggle cartographic layers">
            <button type="button" data-plate-layer="showCurves" aria-pressed="${plateState.showCurves ? 'true' : 'false'}">Curves</button>
            <button type="button" data-plate-layer="showStars" aria-pressed="${plateState.showStars ? 'true' : 'false'}">${allRanked.length} Stars</button>
            <button type="button" data-plate-layer="showRosettes" aria-pressed="${plateState.showRosettes ? 'true' : 'false'}">Rosettes</button>
            <button type="button" data-plate-layer="showAnnotations" aria-pressed="${plateState.showAnnotations ? 'true' : 'false'}">Labels</button>
            <button type="button" data-plate-layer="showAudits" aria-pressed="${plateState.showAudits ? 'true' : 'false'}">${audits.length} Audits</button>
          </div>
        </div>

        <div class="viz-subcontrols__group plate-time-group">
          <button
            type="button"
            class="nav-btn nav-btn--xs ${plateState.playing ? 'nav-btn--primary' : ''}"
            id="plate-play-btn"
            title="Animate 57 years of AI scientific discovery across Plate I (1969–2026)"
          >${plateState.playing ? '⏸ Pause' : '▶ Replay 1969–2026'}</button>
          <input
            type="range"
            id="plate-year-slider"
            class="plate-year-slider"
            min="1969"
            max="2026"
            step="1"
            value="${plateState.maxYear}"
            aria-label="Filter Plate I constellation through year"
          />
          <span class="mono plate-year-readout">1969–${plateState.maxYear}</span>
        </div>

        <div class="viz-subcontrols__group viz-subcontrols__group--right">
          <span class="viz-ctrl-label">Zoom</span>
          <div class="viz-zoom-controls">
            <button type="button" class="viz-icon-btn" id="plate-zoom-in" title="Zoom in">+</button>
            <button type="button" class="viz-icon-btn" id="plate-zoom-out" title="Zoom out">−</button>
            <button type="button" class="viz-icon-btn viz-icon-btn--text" id="plate-zoom-reset" title="Reset view">Reset</button>
          </div>
        </div>
      </div>

      <div class="plate-loci-strip" role="tablist" aria-label="Highlight mathematical or scientific locus">
        <button
          type="button"
          class="plate-locus-pill ${!plateState.activeLocusId ? 'plate-locus-pill--active' : ''}"
          data-select-plate-locus=""
        >All 14 Loci</button>
        ${PLATE_LOCI.map((l) => {
          const discMeta = DISCIPLINE_META[l.discipline];
          const dotColor = discMeta ? discMeta.colorVar : 'var(--ink-secondary)';
          const isActive = plateState.activeLocusId === l.id;
          return `
            <button
              type="button"
              class="plate-locus-pill ${isActive ? 'plate-locus-pill--active' : ''}"
              data-select-plate-locus="${l.id}"
            >
              <span class="disc-pill__swatch" style="background:${dotColor};"></span>
              <span>${escapeHtml(l.shortLabel)}</span>
            </button>
          `;
        }).join('')}
      </div>

      <div class="viz-stage viz-stage--interactive viz-stage--pan plate-stage" id="plate-stage-wrap">
        ${svgMarkup}
      </div>

      ${
        activeLocus
          ? `
        <div class="plate-inspector" role="region" aria-label="Selected cartographic locus details">
          <div class="plate-inspector__head">
            <div>
              <div class="plate-inspector__eyebrow">${escapeHtml(activeLocus.discipline)} · Analytical Locus</div>
              <h3 class="plate-inspector__title">${escapeHtml(activeLocus.title)}</h3>
            </div>
            <div class="plate-inspector__eq-row">
              <code class="plate-inspector__eq">${escapeHtml(activeLocus.equation)}</code>
              <button type="button" class="nav-btn nav-btn--xs" data-select-plate-locus="">Clear Focus ×</button>
            </div>
          </div>
          <p class="plate-inspector__desc">${escapeHtml(activeLocus.description)}</p>
          <div class="plate-inspector__landmarks">
            <span class="plate-inspector__landmarks-lbl">Anchored Breakthroughs:</span>
            ${locusLandmarks
              .map(
                (b) => `
                <button type="button" class="lineage-chip" data-open-dossier="${escapeHtml(b.id)}">
                  <span class="mono" style="color:var(--accent-primary);">#${String(b.rank).padStart(2, '0')}</span>
                  <span>${escapeHtml(b.shortTitle)}</span>
                  <span class="mono" style="color:var(--ink-muted);">${b.compositeScore.toFixed(1)}</span>
                </button>
              `
              )
              .join('')}
            ${
              activeLocus.isAuditLocus
                ? `<button type="button" class="nav-btn nav-btn--xs nav-btn--primary" data-view="audits">Open All ${audits.length} Literature Audits →</button>`
                : ''
            }
          </div>
        </div>
      `
          : `
        <div class="viz-hint-bar">
          <span>Scroll or pinch to zoom · Drag canvas to pan · Click any star for Dossier · Click any curve or pill above to inspect its mathematical equation</span>
          <span>5 Disciplines · 14 Analytical Loci · ${allRanked.length} Stars · ${audits.length} Audit Verniers</span>
        </div>
      `
      }
    </section>
  `;
}

/**
 * Binds pan, wheel-zoom, tooltip, and locus/star click interactions on the full Interactive Plate I stage.
 */
export function bindInteractivePlateInteractions(
  svgEl,
  rankedMap,
  audits,
  plateState,
  { showTooltip, hideTooltip, onSelectLocus, onOpenDossier, onOpenAudits } = {}
) {
  if (!svgEl) return;

  bindPlateSvgEvents(svgEl, rankedMap, audits, {
    showTooltip,
    hideTooltip,
    onSelectLocus,
    onOpenDossier,
    onOpenAudits,
  });

  // Apply persisted pan/zoom viewBox
  const applyViewBox = () => {
    const vb = plateState.viewBox || { x: 0, y: 0, w: W, h: H };
    svgEl.setAttribute('viewBox', `${f(vb.x)} ${f(vb.y)} ${f(vb.w)} ${f(vb.h)}`);
  };
  applyViewBox();

  const clampVb = (vb) => {
    const w = Math.max(260, Math.min(W, vb.w));
    const h = (w * H) / W;
    const x = Math.max(0, Math.min(W - w, vb.x));
    const y = Math.max(0, Math.min(H - h, vb.y));
    return { x, y, w, h };
  };

  const zoomBy = (factor, cx = W / 2, cy = H / 2) => {
    const cur = plateState.viewBox || { x: 0, y: 0, w: W, h: H };
    const nw = cur.w * factor;
    const nh = cur.h * factor;
    const rx = (cx - cur.x) / cur.w;
    const ry = (cy - cur.y) / cur.h;
    plateState.viewBox = clampVb({
      x: cx - rx * nw,
      y: cy - ry * nh,
      w: nw,
      h: nh,
    });
    applyViewBox();
  };

  const stageWrap = document.getElementById('plate-stage-wrap');
  if (stageWrap) {
    stageWrap.addEventListener(
      'wheel',
      (ev) => {
        ev.preventDefault();
        const rect = svgEl.getBoundingClientRect();
        const cur = plateState.viewBox || { x: 0, y: 0, w: W, h: H };
        const mx = cur.x + ((ev.clientX - rect.left) / Math.max(1, rect.width)) * cur.w;
        const my = cur.y + ((ev.clientY - rect.top) / Math.max(1, rect.height)) * cur.h;
        const factor = ev.deltaY < 0 ? 0.84 : 1.19;
        zoomBy(factor, mx, my);
      },
      { passive: false }
    );
  }

  let dragStart = null;
  svgEl.addEventListener('pointerdown', (ev) => {
    if (ev.button !== 0) return;
    if (ev.target.closest('[data-plate-star], [data-plate-audit]')) return;
    const cur = plateState.viewBox || { x: 0, y: 0, w: W, h: H };
    if (cur.w >= W - 1) return; // only pan when zoomed in so locus clicks stay crisp at 1x
    dragStart = {
      clientX: ev.clientX,
      clientY: ev.clientY,
      vb: { ...cur },
    };
    svgEl.classList.add('is-panning');
    svgEl.setPointerCapture?.(ev.pointerId);
  });

  svgEl.addEventListener('pointermove', (ev) => {
    if (!dragStart) return;
    const rect = svgEl.getBoundingClientRect();
    const dx = ((ev.clientX - dragStart.clientX) / Math.max(1, rect.width)) * dragStart.vb.w;
    const dy = ((ev.clientY - dragStart.clientY) / Math.max(1, rect.height)) * dragStart.vb.h;
    plateState.viewBox = clampVb({
      x: dragStart.vb.x - dx,
      y: dragStart.vb.y - dy,
      w: dragStart.vb.w,
      h: dragStart.vb.h,
    });
    applyViewBox();
  });

  const endDrag = () => {
    dragStart = null;
    svgEl.classList.remove('is-panning');
  };
  svgEl.addEventListener('pointerup', endDrag);
  svgEl.addEventListener('pointercancel', endDrag);

  document.getElementById('plate-zoom-in')?.addEventListener('click', () => zoomBy(0.76));
  document.getElementById('plate-zoom-out')?.addEventListener('click', () => zoomBy(1.32));
  document.getElementById('plate-zoom-reset')?.addEventListener('click', () => {
    plateState.viewBox = { x: 0, y: 0, w: W, h: H };
    applyViewBox();
  });
}
