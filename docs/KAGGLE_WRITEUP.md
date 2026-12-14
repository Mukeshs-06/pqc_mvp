# Kaggle Writeup — Copy & Paste Ready (Under 500 Words)

**Title:** PQC Spatial Lab: 3D Digital Twin for Shor's QFT vs. Lattice Cryptography
**Subtitle:** Interactive React/Three.js Digital Twin Contrasting Classical GPUs, Quantum Period-Finding, and Lattice PQC Resistance

---

Team Name: PQC-MVP
Team Members: MUKESH S, VISHAL V, PRAKASH, ARVIND NANDAKUMAR
Institution: VELLORE INSTITUTE OF TECHNOLOGY
Track: Track 4: Post-Quantum Cryptography (PQC)
Live App: https://pqc-mvp.vercel.app/
GitHub: https://github.com/Mukeshs-06/pqc_mvp

### Problem Statement

Modern banking, HTTPS, and digital signatures depend on RSA public-key encryption (`N = p × q`). Classical GPU clusters face sub-exponential scaling walls when factoring RSA-2048 keys, requiring decades or more on conventional supercomputers. However, published fault-tolerant resource estimates (Gidney & Ekerå, 2021) project that a scalable quantum computer running Shor's algorithm and the Quantum Fourier Transform (QFT) could factor RSA-2048 in hours via quantum period-finding. Protecting global infrastructure requires migrating to Post-Quantum Cryptography (PQC) such as NIST ML-KEM (FIPS 203). Yet learners and engineers often struggle to visualize why quantum interference breaks RSA while noisy geometric lattices stay resilient.

### Solution — PQC Spatial Lab (3D Digital Twin)

PQC Spatial Lab transforms post-quantum cryptography into an industrial, interactive 3D Digital Twin built with React, TypeScript, and Three.js (React Three Fiber), paired with a reproducible Jupyter Notebook (`notebooks/pqc_spatial_simulation.ipynb`). Rather than showing static formulas, the platform places learners inside two live spatial experiments:

1. **Zone 01 — Shor's QFT Interference & Shot Recovery:** Runs an `O(Q log Q)` Radix-2 FFT across 64–512 states (`N ≤ 221`) with complex statevectors, rotating phase beads, and a 4-stage interference animation (Superposition, Modular Periodicity, Constructive Interference, and Measurement). Users fire single quantum shots or 1,000-shot batches, watch continued fractions recover hidden period `r` (`gcd(a^(r/2) ± 1, N)`), and inspect sourced GPU vs. fault-tolerant quantum scaling curves.
2. **Zone 02 — Draggable 3D Lattice & LWE Noise Trap:** Renders 125–729 instanced lattice points contrasting a green orthogonal private decoding cell with a skewed amber fundamental parallelepiped (`det(U) = ±1`). Users drag the target point in 3D or 2D, inspect live fractional coordinate rounding, simulate encrypted handshakes, run 500-trial Monte Carlo recovery sweeps, and review an explicit scope disclaimer mapping our 3D Learning With Errors (LWE) intuition to NIST ML-KEM-768 (768D).

### Hands-On Accessibility & Storytelling

To serve beginners with zero prior math background alongside technical evaluators, PQC Spatial Lab includes:
- **Auto Demo 2.0:** Synchronized camera fly-tos, Web Speech voice narration, auto-ducking ambient music, and chapter cards across Quick, Standard, Technical, and Exhibition modes.
- **Beginner / Engineer Toggle & 5-Lesson Guide:** Plain-language analogies paired with formal statevector details and interactive checkpoint quizzes.
- **Zero-Math Arcade Game & Gated Challenge:** *Wave Lock & Signal Hideout* lets learners tune interference waves and dodge skewed lattice noise visually, followed by a 2-stage RSA-vs-PQC Breach Challenge and automatic `2D CAD` fallback.
