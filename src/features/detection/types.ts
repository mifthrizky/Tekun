export interface HeadPose {
  /** Horizontal turn in degrees (left/right). */
  yaw: number;
  /** Vertical tilt in degrees (+ up, - down). */
  pitch: number;
  /** Side tilt in degrees. */
  roll: number;
}

export type YoloTargetLabel = 'person' | 'cell phone';

export interface YoloBox {
  classId: number;
  label: YoloTargetLabel;
  confidence: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface FrameDetectionResult {
  timestampMs: number;
  personDetected: boolean;
  phoneDetected: boolean;
  phoneConfidence: number;
  faceDetected: boolean;
  headPose: HeadPose | null;
  eyeBlinkLeft: number;
  eyeBlinkRight: number;
  inferenceMs: number;
}

export type DetectionMode = 'calibration' | 'focus';

export type ModelStatus = 'idle' | 'loading' | 'ready' | 'error';

export type WorkerInMessage =
  | { type: 'init'; yoloModelUrl: string; ortWasmPrefix: string }
  | {
      type: 'detect_yolo';
      requestId: number;
      timestampMs: number;
      bitmap: ImageBitmap;
      confidenceThreshold: number;
    }
  | { type: 'dispose' };

export type WorkerOutMessage =
  | { type: 'init_ok'; inputSize: number; layout: 'yolox' | 'yolov8' }
  | { type: 'init_error'; error: string }
  | {
      type: 'yolo_result';
      requestId: number;
      timestampMs: number;
      boxes: YoloBox[];
      inferenceMs: number;
    }
  | { type: 'yolo_error'; requestId: number; error: string };
