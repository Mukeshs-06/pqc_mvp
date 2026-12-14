# Kaggle Writeup Draft (Under 500-Word Limit)

> **Instructions before clicking Submit on Kaggle:**
> 1. Select **Track 4: Post-Quantum Cryptography (PQC)** in the Track dropdown.
> 2. Replace the bracketed `[FILL IN]` fields below (keep total word count under **500 words** — current body is ~355 words).
> 3. Upload a **Cover Image** screenshot from our 3D Digital Twin, attach `notebooks/pqc_spatial_simulation.ipynb` in **Project Files**, attach your **<= 3 min YouTube demo link** in Media Gallery, and paste your live **Vercel URL** + **GitHub URL** (`https://github.com/Mukeshs-06/pqc_mvp`) in **Public Project Link**.

---

**Title:** PQC Spatial Lab: 3D Digital Twin for Shor's QFT vs. Lattice Cryptography  
**Subtitle:** Interactive React/Three.js Spatial Simulation Contrasting Classical GPUs, Quantum Period-Finding, and LWE Resistance

**Team Name:** [FILL IN TEAM NAME]  
**Team Members:** [FILL IN ALL REGISTERED TEAM MEMBERS]  
**Institution:** [FILL IN COLLEGE NAME]  
**Selected Track:** Track 4: Post-Quantum Cryptography (PQC)  
**Submission Format:** Interactive Web App (React + Three.js + TypeScript, deployed via Vercel) paired with an executable companion Jupyter Notebook (`ipywidgets` + Plotly + Qiskit QFT).

### Problem Statement & Solution Summary
Modern digital security relies on RSA, whose difficulty stems from factoring large semiprimes ($N = p \times q$). Even massive cloud GPU clusters scale sub-exponentially and stall at ~300 trillion years for 2048-bit RSA. However, a fault-tolerant quantum computer solves this problem efficiently using **Shor’s Algorithm and the Quantum Fourier Transform (QFT)**—exposing classical cryptography and creating the urgent need for **Post-Quantum Cryptography (PQC)**.

**PQC Spatial Lab** bridges the intuition gap for beginners and engineers through an industrial **3D Digital Twin** built with React Three Fiber, Three.js, and an exact browser-side mathematical engine:

1. **Zone A — Shor's QFT vs. Cloud GPU Rig:** Simulates modular exponentiation ($f(x) = a^x \bmod N$) and exact 64-state QFT probability amplitudes in real time. Learners watch constructive wave interference spike at multiples of $Q/r$ to extract prime factors via $\gcd(a^{r/2} \pm 1, N)$, contrasted directly against a Cloud GPU complexity scaling benchmark.
2. **Zone B — 3D Spatial Lattice & LWE Noise Trap:** Renders a 125-point 3D lattice generated simultaneously by an orthogonal private basis and an algebraically equivalent unimodular skewed public basis ($\det U = \pm 1$). Interactive sliders for **Basis Skewness** and **Learning With Errors (LWE) Noise** ($\mathbf{t} = \mathbf{v}_{\text{secret}} + \mathbf{e}$) let learners observe Babai rounding succeed with the private basis while attackers snap to wrong lattice neighbors—paired with a live toy **ML-KEM / Kyber** ($b = A\cdot s + e \bmod q$) view.
3. **Pedagogical Design:** Includes a 5-card **Guided Briefing** (`←`/`→` camera fly-tos + inline concept quizzes), an **8-Station Digital Twin Inspector**, a **2D CAD Schematic** toggle, a **2-Stage Breach Challenge**, and an interactive **Field Glossary**.
