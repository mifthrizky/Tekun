# Tekun: Product Requirements Document

Draft v1 · 22 December 2026

## Overview

Tekun is a web app that helps students stay focused. It combines a Pomodoro timer with on-device camera tracking that notices when the user leaves the frame, uses a phone, looks away or appears sleepy.

## Problem

A normal Pomodoro timer keeps counting even when the user is scrolling on a phone or has left the desk. Students get no honest record of how much of a session was focused.

## Goals and non-goals

Goals for version 1:

- Run Pomodoro focus and break sessions.
- Detect common distractions and alert the user gently.
- Show a summary of each session.
- Keep all camera processing on the device.

Not in version 1: accounts, cloud sync, mobile apps, desktop app, social features, website blocking and video recording.

## Target users

Students and self-learners who study alone at a laptop or desktop with a webcam.

## User flow

1. The user opens Tekun and allows camera access.
2. A short check confirms the face is visible and sets the normal head position.
3. The user starts a focus session.
4. Tekun tracks activity and alerts the user when a distraction lasts too long.
5. At the break, the camera stops and the session summary appears.

## Features

| Feature         | Requirement                                                                               | Priority |
| --------------- | ----------------------------------------------------------------------------------------- | -------- |
| Timer           | Default 25 min focus, 5 min short break, 15 min long break after 4 sessions; all editable | Must     |
| Timer controls  | Start, pause, resume, reset                                                               | Must     |
| Camera setup    | Permission request, preview, clear message if the camera is denied or unavailable         | Must     |
| Out of frame    | Pause the timer and alert; resume when the user returns                                   | Must     |
| Phone use       | Alert and log the event                                                                   | Must     |
| Looking away    | Soft warning and log                                                                      | Should   |
| Eyes closed     | Alert and log                                                                             | Should   |
| Session summary | Focus time, distraction count by type, focus score                                        | Must     |
| History         | List of past sessions                                                                     | Should   |
| Settings        | Sensitivity, sound on or off, camera tracking on or off                                   | Should   |
| Export          | Download history as JSON                                                                  | Could    |

## Detection rules

These are starting values to tune during testing.

| Event        | Signal                                                   | Trigger after |
| ------------ | -------------------------------------------------------- | ------------- |
| Out of frame | No person detected by YOLO and no face by MediaPipe      | 10 s          |
| Phone use    | YOLO detects a cell phone                                | 3 s           |
| Looking away | Head angle differs strongly from the calibrated position | 8 s           |
| Eyes closed  | High eye-blink values for both eyes                      | 5 s           |

Looking down may mean the user is writing, so it must not count as phone use on its own.

Focus score = time without a flagged distraction ÷ time the timer was running × 100.

## Tech stack

- Frontend: React, TypeScript, Vite, Tailwind, Zustand
- Object detection: YOLO with ONNX Runtime Web
- Face tracking: MediaPipe Face Landmarker
- Database: Dexie (IndexedDB)

Data flow: webcam → frames sampled 2–3 times per second → YOLO and Face Landmarker → time-based rules → Zustand state → timer, alerts and Dexie.

## Data model

| Table    | Fields                                               |
| -------- | ---------------------------------------------------- |
| sessions | id, startedAt, endedAt, plannedSeconds, focusSeconds |
| events   | id, sessionId, type, startedAt, durationSeconds      |

## Non-functional requirements

- Privacy: no image or video is stored or uploaded.
- Performance: the interface stays responsive during detection; run models in a Web Worker if it lags.
- Reliability: timer time is calculated from timestamps.
- Fallback: the timer still works without a camera.
- Browser: support current desktop Chrome first.

## Milestones

1. Timer and webcam preview.
2. YOLO detection for person and phone.
3. Face Landmarker for head angle and eyes.
4. Alerts, session history and summary.
5. Testing and threshold tuning.

## Success criteria

Proposed targets for a test with your own scripted scenarios:

- At least 90% of deliberate phone use and leaving the desk is detected.
- No more than 1 false alert per 25-minute session.
- A 25-minute session runs without crashes or timer drift of more than 1 second.

## Risks

| Risk                                                  | Response                                              |
| ----------------------------------------------------- | ----------------------------------------------------- |
| Hidden browser tabs are slowed or paused              | Test on day one; consider Electron if tracking breaks |
| Phone is missed when small, covered or below the desk | Test camera positions; document the limit             |
| False alerts annoy users                              | Calibration, time thresholds, sensitivity setting     |
| Two models use too much CPU                           | Use small models and lower the frame rate             |
| Ultralytics YOLO is AGPL-3.0                          | Open-source the project, buy a license, or use YOLOX  |

## Open questions

- Will Tekun be open source or closed source? This decides which YOLO model to use.
- Should phone use pause the timer, or only be logged?
- Which interface language should version 1 use?

Tekun/
├─ public/
│  └─ models/             # yolo .onnx, face_landmarker.task
├─ src/
│  ├─ app/                # App.tsx, main.tsx, global styles
│  ├─ features/
│  │  ├─ timer/           # components, useTimer, timerStore
│  │  ├─ camera/          # CameraPreview, useCamera, calibration
│  │  ├─ detection/
│  │  │  ├─ yolo/         # load model, preprocess, postprocess
│  │  │  ├─ face/         # landmarker, head pose, eye blink
│  │  │  ├─ rules.ts      # time thresholds → distraction events
│  │  │  └─ detection.worker.ts
│  │  ├─ history/         # session list and summary
│  │  └─ settings/        # sensitivity, sound, durations
│  ├─ db/                 # Dexie schema and queries
│  └─ shared/             # reusable UI, utils, types
├─ package.json
└─ vite.config.ts