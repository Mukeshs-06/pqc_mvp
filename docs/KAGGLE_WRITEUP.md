# Kaggle Writeup Draft (Under 500-Word Limit)

> **Checklist before submitting on Kaggle:**
> 1. Select **Track 4: Post-Quantum Cryptography (PQC)**.
> 2. Replace `[FILL IN ...]` placeholders below (body is ~385 words, well under the **500-word** cap).
> 3. Attach `docs/thumbnail_560x280.png` as **Cover Image**, `notebooks/pqc_spatial_simulation.ipynb` in **Project Files**, your `<= 3 min` YouTube walkthrough in **Media Gallery**, and **Public Project Link:** `https://pqc-mvp.vercel.app/` + `https://github.com/Mukeshs-06/pqc_mvp`.

---

**Title:** PQC Spatial Lab: 3D Digital Twin for Shor's QFT vs. Lattice Cryptography  
**Subtitle:** Interactive React/Three.js Spatial Simulation Contrasting Classical GPUs, Quantum Period-Finding, and LWE Resistance

**Team Name:** [FILL IN TEAM NAME]  
**Team Members:** [FILL IN ALL REGISTERED TEAM MEMBERS]  
**Institution:** [FILL IN COLLEGE NAME]  
**Selected Track:** Track 4: Post-Quantum Cryptography (PQC)  
**Live Interactive App:** https://pqc-mvp.vercel.app/  
**GitHub Repository:** https://github.com/Mukeshs-06/pqc_mvp  
**Submission Format:** Interactive Web App (React + Three.js + TypeScript, deployed via Vercel) paired with an executable companion Jupyter Notebook (`ipywidgets` + Plotly + Monte Carlo experiments).

### Problem Statement & Solution Summary
Modern HTTPS and banking rely on RSA factoring ($N = p \times q$), where classical GPU clusters hit sub-exponential scaling walls (~decades+ on supercomputers for RSA-2048). Published resource projections show a fault-tolerant quantum computer running **Shor’s Algorithm and the Quantum Fourier Transform (QFT)** could solve this via period-finding (Gidney & Ekerå, 2021)—motivating **Post-Quantum Cryptography (PQC)**.

**PQC Spatial Lab** translates these concepts into an industrial **3D Digital Twin** built with React Three Fiber, InstancedMesh WebGL rendering, and a verified mathematical engine:

1. **Zone 01 — Shor’s QFT Interference & Shot Recovery:** Uses an $O(Q \log Q)$ Radix-2 FFT across **64–512 states** (`N ≤ 221`) with complex statevectors, phase beads, and 4-stage interference animation. Users sample quantum shots, watch **continued fractions** recover period $r$ to factor $N$, run **1,000-shot batches**, and compare sourced GPU vs. Quantum scaling.
2. **Zone 02 — Draggable 3D Lattice & LWE Noise Trap:** Visualizes **125–729 lattice points**, a green private decoding cell, and a skewed amber fundamental parallelepiped ($\det U = \pm 1$). Users drag the target point in 3D/2D, test live fractional rounding and encrypted message handshakes, run **500-trial Monte Carlo sweeps**, and read an explicit scope disclaimer explaining **NIST ML-KEM-768 (768D)**.
3. **Zero-Math Pedagogy & Auto Demo 2.0:** Includes **Auto Demo 2.0** (timed camera fly-tos, Web Speech narration, auto-ducking ambient music, and chapter cards), **Beginner / Engineer** explanations, a 5-card **Guide**, a zero-math animated **Game** (*Wave Lock & Signal Hideout*), a gated **2-Stage Challenge**, `2D CAD` fallback, and our reproducible Kaggle Notebook.
