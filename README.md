# PQC Spatial Lab — Shor's QFT vs. 3D Lattice Cryptography

**Track 4: Post-Quantum Cryptography (PQC)** | *Quantum-Learn-A-Thon (`Intrino × SCOPE × TRC × VIT Chennai`)*

An interactive **3D Spatial Digital Twin** that teaches beginners and engineers **why classical Cloud GPUs fail at factoring RSA**, how **Shor’s Algorithm + Quantum Fourier Transform (QFT)** cracks it with wave interference, and why **3D Lattice Geometry + Learning With Errors (LWE / ML-KEM Kyber)** stops even quantum computers cold.

---

## Core Educational Thesis (GPU vs. Quantum vs. PQC)

1. **The Classical / Cloud GPU Bottleneck:** Factoring large semiprimes ($N = p \times q$) scales sub-exponentially. Even massive GPU clusters stall at **2048-bit RSA** (~300 trillion years).
2. **How Quantum Solves It (Shor's QFT):** Quantum superposition + QFT interference finds the modular period $r$ of $f(x) = a^x \bmod N$ in polynomial time, extracting factors via $\gcd(a^{r/2} \pm 1, N)$.
3. **Why 3D Lattices & LWE Resist Quantum Computers:**
   - **Good (Private) Basis** vs. **Skewed (Public) Basis** linked by an exact unimodular transformation ($\det U = \pm 1$) that generates the *exact same* 3D lattice points.
   - Adding **LWE error noise** ($\mathbf{t} = \mathbf{v}_{\text{secret}} + \mathbf{e}$) causes attackers using the skewed public basis to snap to wrong neighbors, while the private basis holder recovers cleanly. Scaled to 512–1024 dimensions, this powers **NIST ML-KEM (Kyber)**.

---

## Key Features

- **3D Digital Twin Facility (`React Three Fiber` + `Three.js`):** Clean architectural lab environment with Zone A (Cloud GPU Rig, Modular Ring, 3D QFT Interference Spectrum) and Zone B (125-point 3D Lattice, Good/Skewed basis vectors, LWE noise sphere, and live attacker miss vector).
- **Intrino-Inspired `Stations` Inspector Dock:** 8 clickable subsystem tiles (`RSA-MOD`, `GPU-RIG`, `QFT-SPEC`, `PERIOD-R`, `BASIS-G`, `BASIS-B`, `LWE-ERR`, `KYBER-KEM`) with live status dots and smooth 3D camera fly-tos.
- **3 Interactive Learning Modes:**
  - `01 · BRIEFING`: 5-card interactive presentation with keyboard `←`/`→` navigation, live 3D camera fly-tos, *"Show Math"* toggles, and quick concept-check quizzes.
  - `02 · LAB`: Full parameter sandbox (Shor $N$ & base $a$, Cloud GPU vs. Quantum scaling table, Basis Skewness, LWE Noise magnitude/angle, and Toy Kyber algebraic readout).
  - `03 · CHALLENGE`: Two hands-on missions—crack $N = 35$ with Shor's QFT, then tune skewness + LWE noise to defeat attackers without breaking Alice's decryption.
- **`3D TWIN` ↔ `2D CAD` Toggle + Lab Glossary (`MANUAL`) + Optional Web Audio Feedback.**
- **Companion Kaggle Notebook:** [`notebooks/pqc_spatial_simulation.ipynb`](notebooks/pqc_spatial_simulation.ipynb)

---

## Local Setup & Verification

```bash
npm install
npm test
npm run dev
```

Build for production:

```bash
npm run build
```

---

## Architecture

```
src/
├── engine/
│   ├── shor.ts          # Exact modular exponentiation, order-finding, QFT probability spectrum, GCD factoring
│   ├── lattice.ts       # 3D lattice generation, unimodular skewed basis, Babai rounding, Toy Kyber LWE
│   └── pqc.test.ts      # Vitest unit tests verifying QFT normalization, factoring, & LWE trap behavior
├── data/
│   └── curriculum.ts    # Stations metadata, 5 Guided Briefing Cards, Lab Presets, 8-term Glossary
├── components/
│   ├── Scene3D.tsx      # Procedural Three.js / R3F Digital Twin with smooth camera fly-tos
│   ├── Schematic2D.tsx  # Crisp 2D SVG CAD schematic projection
│   ├── StationsDock.tsx # Right-side Stations grid + interactive controls + GPU scaling benchmark
│   ├── BreachChallenge.tsx # Interactive 2-stage security mission
│   └── LabManualModal.tsx  # Beginner + technical glossary modal
└── utils/
    └── audio.ts         # Optional Web Audio API tactile lab clicks
```
