<div align="center">

<img src="./public/logo.png" alt="Tekun — Study Timer Logo" width="320" />

### A quiet, hand-drawn study timer that gently notices when you drift.

*“Tekun” means **diligent** in Indonesian and Malay.*

[![License: MIT](https://img.shields.io/badge/License-MIT-2b2b2b?style=flat-square&labelColor=fdf6e3)](./LICENSE)
[![React 19](https://img.shields.io/badge/React-19-2456a6?style=flat-square&labelColor=fdf6e3)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-2456a6?style=flat-square&labelColor=fdf6e3)](https://www.typescriptlang.org/)
[![ONNX Runtime Web](https://img.shields.io/badge/ONNX_Runtime-YOLOX--Nano-2f6b3a?style=flat-square&labelColor=fdf6e3)](https://onnxruntime.ai/docs/tutorials/web/)
[![MediaPipe](https://img.shields.io/badge/MediaPipe-Face_Landmarker-b3382c?style=flat-square&labelColor=fdf6e3)](https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker/web_js)

</div>

---

## ✦ What is Tekun?

A normal Pomodoro timer keeps counting even when you pick up your phone, zone out, or walk away from your desk — leaving you with no honest record of how much of a session was actually focused.

**Tekun** combines a calm, study-notebook Pomodoro timer with **100% on-device webcam tracking**. Everything runs locally in your browser using WebAssembly and Web Workers: **no account, no cloud server, and no video is ever recorded or uploaded.**

---

## ✦ What It's Used For

Built for students and self-learners studying at a laptop or desktop who want:

- **Honest Pomodoro focus sessions** — Customizable focus (`25m`), short break (`5m`), long break (`15m`), and cycle interval (`4` sessions), driven by wall-clock timestamps for zero drift even in backgrounded tabs.
- **Gentle, real-time distraction nudges** — On-device detection notices phone use, leaving the desk, looking away, or nodding off — while allowing normal downward posture when writing in a notebook.
- **Corrective acoustic audio cues** — Offline Web Audio chimes (with volume control, preview buttons, and 1-second escalating reminders while a distraction continues) plus live browser tab-title alerts.
- **Actionable session summaries & local history** — Automatic Focus Score calculation, distraction breakdown by type, IndexedDB persistence via Dexie, and one-click JSON export.
- **Timer-only fallback** — Works seamlessly without a webcam whenever you just want a quiet sketchbook Pomodoro timer.

---

## ✦ Screenshots

| Home | First-Visit Guide (2-Slide Popup) |
| :---: | :---: |
| ![Tekun Home](./docs/screenshots/home.png) | ![Tekun How to Use](./docs/screenshots/onboarding.png) |

| Quick Camera Check & Calibration | Focus Session |
| :---: | :---: |
| ![Tekun Camera Check](./docs/screenshots/camera-check.png) | ![Tekun Focus Session](./docs/screenshots/focus-session.png) |

| Break & Summary | Study History |
| :---: | :---: |
| ![Tekun Break & Summary](./docs/screenshots/break-summary.png) | ![Tekun History](./docs/screenshots/history.png) |

| Notebook Settings |
| :---: |
| ![Tekun Settings](./docs/screenshots/settings.png) |

---

## ✦ How On-Device Detection Works

During a tracked focus session, frames are sampled at **~2.5 FPS (`400 ms`)** through two local models:

```text
Webcam (640×480)
  ├─▶ MediaPipe Face Landmarker  ──▶ face presence, 3D head pose, eye blinks
  └─▶ YOLOX-Nano (Web Worker)    ──▶ person (COCO 0), cell phone (COCO 67)
        │
        ▼
  Time-Based Rules Engine (thresholds + hysteresis + sensitivity)
        │
        ▼
  Sticky Note Alert · Escalating Web Audio · Tab Title · Dexie IndexedDB
```

| Distraction | Signal | Default Trigger (`Medium`) | Behaviour |
| --- | --- | :---: | --- |
| **Out of frame** | No person (YOLO) **and** no face (MediaPipe) | `10 s` | Auto-pauses timer & alerts; auto-resumes when you return |
| **Phone use** | YOLO detects `cell phone` (COCO `67`) | `3 s` | Sticky note, repeating nudge every `1 s`, logged *(timer keeps running)* |
| **Looking away** | Head angle deviates strongly from calibrated posture | `8 s` | Soft warning, repeating nudge every `1 s`, logged *(writing downward is allowed)* |
| **Eyes closed** | Both `eyeBlinkLeft` & `eyeBlinkRight` stay high | `5 s` | Wake-up bell chime every `1 s`, sticky note, logged |

> **Focus score** = `(time running without a flagged distraction ÷ time timer was running) × 100`

---

## ✦ Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, TypeScript, Vite 6, Tailwind CSS v4, Zustand |
| **Visual System** | Hand-Drawn / Doodle CSS (SVG `#wavy` border filter, `clip-path` tape, self-hosted `@fontsource` fonts) |
| **Object Detection** | YOLOX-Nano (`yolo.onnx`, Apache-2.0) via `onnxruntime-web/wasm` in a dedicated ES Module Web Worker |
| **Face Tracking** | Google MediaPipe Face Landmarker (`@mediapipe/tasks-vision`) |
| **Local Persistence** | Dexie (IndexedDB `sessions` & `events` tables) + `localStorage` for Settings & Onboarding |
| **Audio Engine** | Pure Web Audio API synthesized chimes with low-pass warmth & `DynamicsCompressorNode` |
| **Testing** | Vitest, React Testing Library, `fake-indexeddb`, `jsdom` |

---

## ✦ Getting Started

### Prerequisites
- **Node.js** `>= 20` and **npm**
- Desktop **Chrome** (recommended) with a webcam for camera tracking

### Setup & Run

```bash
# 1. Clone the repository
git clone https://github.com/your-username/tekun.git
cd tekun

# 2. Install dependencies
npm install

# 3. Download local ML models & copy WASM runtimes (100% offline runtime)
npm run setup:models

# 4. Start the development server
npm run dev
```

Open **http://localhost:5173/** in Chrome.

### Useful Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite development server |
| `npm run setup:models` | Download `yolo.onnx` + `face_landmarker.task` into `public/models/` and copy local WASM files into `public/wasm/` |
| `npm test` | Run the full Vitest unit & component test suite |
| `npm run build` | Type-check (`tsc -b`) and build production assets into `dist/` |
| `npm run preview` | Preview the production build locally |

---

## ✦ Project Structure

```text
Tekun/
├─ public/
│  ├─ models/                 # Local yolo.onnx & face_landmarker.task (via setup:models)
│  ├─ wasm/                   # Self-hosted ONNX Runtime & MediaPipe WASM binaries
│  ├─ logo.png                # Hand-drawn Tekun lockup logo
│  └─ favicon*.png            # Tomato-timer favicons
├─ scripts/
│  └─ setup-models.mjs        # Downloads models & copies WASM files locally
├─ src/
│  ├─ app/                    # App shell, NotebookShell, HowToUseModal, Doodle styles
│  ├─ db/                     # Dexie IndexedDB schema & sessionRepository
│  ├─ features/
│  │  ├─ camera/              # getUserMedia stream manager, CameraPreview, calibration
│  │  ├─ detection/           # YOLO worker (preprocess/postprocess), MediaPipe, rules.ts
│  │  ├─ history/             # BreakSummaryScreen, HistoryScreen, JSON export
│  │  ├─ settings/            # Durations, sensitivity, volume & sound previews
│  │  └─ timer/               # Drift-free timestamp timer, repeating audio loop, tab title
│  └─ shared/                 # Centralized strings, types, doodle icons, audio synth
└─ docs/                      # PRD, Design Spec, and README screenshots
```

---

## ✦ Privacy

- All webcam frames are processed **strictly in-memory on your device**.
- No images, video, or study logs are ever sent over the network.
- All fonts, ML models, and WASM runtimes are self-hosted locally.
- The webcam hardware stream stops immediately on breaks, Home, or timer-only mode.

---

## ✦ License

Distributed under the **MIT License**. See [LICENSE](./LICENSE) for details.

---

<div align="center">
  Built with care by <a href="https://miftah-rizky.vercel.app/"><strong>Miftah Rizky</strong></a>
</div>
