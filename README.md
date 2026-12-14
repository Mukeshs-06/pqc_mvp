# PQC Spatial Lab — Shor's QFT vs. 3D Lattice Cryptography

**Live Interactive Demo:** [https://pqc-mvp.vercel.app/](https://pqc-mvp.vercel.app/)  
**Track 4: Post-Quantum Cryptography (PQC)** | *Quantum-Learn-A-Thon (`Intrino × SCOPE × TRC × VIT Chennai`)*

An interactive **3D Spatial Digital Twin** built with React, TypeScript, Tailwind CSS, and Three.js (`@react-three/fiber`) to teach beginners and engineers **why classical Cloud GPUs stall on RSA-2048**, how **Shor’s QFT + Continued Fractions** solves period-finding via wave interference, and why **high-dimensional Lattice Geometry + LWE Noise (NIST ML-KEM-768)** resists quantum computers.

---

## Core Educational & Scientific Highlights

1. **64-State QFT Interference & True Shot Recovery (`src/engine/shor.ts`):**
   - Renders **all 64 computational basis states** via WebGL `InstancedMesh` (no subsampled missing peaks).
   - **4-Stage Playback:** `01 Superposition` $\rightarrow$ `02 Periodicity` $\rightarrow$ `03 QFT Interference` $\rightarrow$ `04 Measurement Sampling + Continued Fractions`.
   - Separates live browser toy simulations ($N \le 55$) from asymptotic complexity and published projections (*Gidney & Ekerå 2021*, *NIST FIPS 203*).
2. **Draggable 3D Lattice & LWE Noise Trap (`src/engine/lattice.ts`):**
   - Renders 125 instanced 3D lattice points shared identically by an orthogonal private basis and a unimodular skewed public basis ($\det U = \pm 1$).
   - **Direct 3D/2D Manipulation:** Drag the cyan target point directly in space to see private recovery vs. skewed public rounding failure in real time.
   - *Educational Scope Note:* 3D lattices illustrate geometric intuition; standardized **ML-KEM-768** secures real traffic in 768-dimensional module lattices.
3. **Pedagogy, Challenges & Accessibility:**
   - **30-Second Onboarding Hook** + **Beginner / Engineer** explanation toggle.
   - **Gated 2-Stage Breach Challenge:** Prevents auto-completion by starting in unsolved states, unlocking Mission 02 after Mission 01 passes, and validating explicit submissions.
   - **Resilience:** Lazy-loaded 3D scene (`React.lazy`), automatic WebGL `ErrorBoundary` fallback to `2D CAD`, `prefers-reduced-motion` support, camera reset, and fullscreen presentation mode.
4. **Reproducible Companion Notebook (`notebooks/pqc_spatial_simulation.ipynb`):**
   - Runs **1,024-shot QFT sampling**, continued-fractions period recovery, **Monte Carlo** noise sensitivity across 50 random 3D directions, and a **Basis Skewness vs. LWE Noise Heatmap**.

---

## Local Setup & Verification

```bash
npm install
npm test      # 11 unit tests covering Shor QFT, continued fractions, and 3D LWE edge cases
npm run build # TypeScript strict check + Vite production bundle
npm run dev
```
