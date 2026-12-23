# Local On-Device ML Models

Run `npm run setup:models` from the repository root to populate this folder with:

- `yolo.onnx` — YOLOX-Nano (Apache-2.0, COCO 80 classes) for on-device `person` and `cell phone` detection. You may also drop in a YOLOv8n/YOLO11n `.onnx` model here; Tekun's postprocessor auto-detects both `[1, N, 85]` (YOLOX) and `[1, 84, N]` (YOLOv8/v11) output layouts.
- `face_landmarker.task` — Google MediaPipe Face Landmarker (float16) for face visibility, 3D head pose, and eye-blink blendshapes.

All inference runs 100% locally in your browser via self-hosted WASM files under `public/wasm/`.
