import { useEffect, useRef } from 'react';
import { useCameraStore } from '@/features/camera/cameraStore';
import { FaceTracker } from '@/features/detection/face/faceLandmarker';
import {
  DistractionRuleEngine,
  SENSITIVITY_PRESETS,
} from '@/features/detection/rules';
import type {
  DetectionMode,
  FrameDetectionResult,
  WorkerInMessage,
  WorkerOutMessage,
  YoloBox,
} from '@/features/detection/types';
import {
  COCO_CELL_PHONE_ID,
  COCO_PERSON_ID,
} from '@/features/detection/yolo/postprocess';
import { useSettingsStore } from '@/features/settings/settingsStore';
import { useTimerStore } from '@/features/timer/timerStore';

const SAMPLE_INTERVAL_MS = 400; // 2.5 FPS (within PRD 2-3 FPS target)

interface PendingYoloRequest {
  resolve: (result: { boxes: YoloBox[]; inferenceMs: number }) => void;
  reject: (err: Error) => void;
}

/**
 * Shared singleton ML runtime so models stay warm across
 * Camera Check -> Focus Session without reloading 7+ MB of weights.
 */
class DetectionRuntime {
  private faceTracker = new FaceTracker();
  private faceInitPromise: Promise<void> | null = null;
  private faceReady = false;

  private worker: Worker | null = null;
  private yoloInitPromise: Promise<void> | null = null;
  private yoloReady = false;
  private nextRequestId = 1;
  private pending = new Map<number, PendingYoloRequest>();

  async ensureFaceReady(): Promise<void> {
    if (this.faceReady) return;
    if (!this.faceInitPromise) {
      this.faceInitPromise = this.faceTracker
        .init('/models/face_landmarker.task', '/wasm/mediapipe')
        .then(() => {
          this.faceReady = true;
        })
        .catch((err) => {
          this.faceInitPromise = null;
          throw err;
        });
    }
    return this.faceInitPromise;
  }

  async ensureYoloReady(): Promise<void> {
    if (this.yoloReady) return;
    if (typeof Worker === 'undefined') {
      throw new Error('Web Workers are not supported in this environment');
    }

    if (!this.yoloInitPromise) {
      this.yoloInitPromise = new Promise<void>((resolve, reject) => {
        const worker = new Worker(
          new URL('./detection.worker.ts', import.meta.url),
          { type: 'module' },
        );
        this.worker = worker;

        const handleMessage = (event: MessageEvent<WorkerOutMessage>) => {
          const msg = event.data;
          if (msg.type === 'init_ok') {
            this.yoloReady = true;
            resolve();
            return;
          }
          if (msg.type === 'init_error') {
            this.yoloInitPromise = null;
            reject(new Error(msg.error));
            return;
          }
          if (msg.type === 'yolo_result') {
            const req = this.pending.get(msg.requestId);
            if (req) {
              this.pending.delete(msg.requestId);
              req.resolve({ boxes: msg.boxes, inferenceMs: msg.inferenceMs });
            }
            return;
          }
          if (msg.type === 'yolo_error') {
            const req = this.pending.get(msg.requestId);
            if (req) {
              this.pending.delete(msg.requestId);
              req.reject(new Error(msg.error));
            }
          }
        };

        worker.addEventListener('message', handleMessage);
        worker.addEventListener('error', (err) => {
          const error = new Error(err.message || 'YOLO worker error');
          if (!this.yoloReady) {
            this.yoloInitPromise = null;
            reject(error);
          }
          for (const req of this.pending.values()) {
            req.reject(error);
          }
          this.pending.clear();
        });

        const initMsg: WorkerInMessage = {
          type: 'init',
          yoloModelUrl: '/models/yolo.onnx',
          ortWasmPrefix: '/wasm/ort/ort-wasm-simd-threaded.wasm',
        };
        worker.postMessage(initMsg);
      });
    }

    return this.yoloInitPromise;
  }

  detectFace(video: HTMLVideoElement, timestampMs: number) {
    return this.faceTracker.detectVideo(video, timestampMs);
  }

  async detectYolo(
    video: HTMLVideoElement,
    timestampMs: number,
    confidenceThreshold: number,
  ): Promise<{ boxes: YoloBox[]; inferenceMs: number }> {
    if (!this.worker || !this.yoloReady) {
      return { boxes: [], inferenceMs: 0 };
    }
    if (typeof createImageBitmap !== 'function') {
      return { boxes: [], inferenceMs: 0 };
    }

    const bitmap = await createImageBitmap(video);
    const requestId = this.nextRequestId++;

    return new Promise((resolve, reject) => {
      this.pending.set(requestId, { resolve, reject });
      const msg: WorkerInMessage = {
        type: 'detect_yolo',
        requestId,
        timestampMs,
        bitmap,
        confidenceThreshold,
      };
      this.worker!.postMessage(msg, [bitmap]);
    });
  }
}

const runtime = new DetectionRuntime();

interface UseDetectionOptions {
  videoElement: HTMLVideoElement | null;
  mode: DetectionMode;
  enabled: boolean;
}

export function useDetection({
  videoElement,
  mode,
  enabled,
}: UseDetectionOptions): void {
  const ruleEngineRef = useRef(new DistractionRuleEngine());
  const inFlightRef = useRef(false);

  const runState = useTimerStore((s) => s.runState);

  // Reset rule timers whenever focus session returns to idle
  useEffect(() => {
    if (mode === 'focus' && runState === 'idle') {
      ruleEngineRef.current.reset();
    }
  }, [mode, runState]);

  useEffect(() => {
    if (!enabled || !videoElement) return;
    // Do not try to load WASM/WebWorkers in jsdom unit test environments
    if (typeof Worker === 'undefined' || typeof createImageBitmap !== 'function') {
      return;
    }

    let cancelled = false;
    let intervalId: number | null = null;
    const cameraStore = useCameraStore.getState();

    const startLoop = async () => {
      cameraStore.setModelStatus('loading', null);

      try {
        await runtime.ensureFaceReady();
        if (cancelled) return;

        // Preload YOLO in background during calibration; await it during focus
        if (mode === 'focus') {
          await runtime.ensureYoloReady();
        } else {
          void runtime.ensureYoloReady().catch(() => {});
        }

        if (cancelled) return;
        useCameraStore.getState().setModelStatus('ready', null);
      } catch (err) {
        if (cancelled) return;
        useCameraStore
          .getState()
          .setModelStatus(
            'error',
            err instanceof Error ? err.message : 'Failed to load local models',
          );
        return;
      }

      const tick = async () => {
        if (cancelled || inFlightRef.current) return;
        if (videoElement.readyState < 2 || videoElement.videoWidth === 0) return;

        inFlightRef.current = true;
        try {
          const nowMs = Date.now();
          const perfMs = performance.now();
          const faceObs = runtime.detectFace(videoElement, perfMs);

          if (cancelled) return;

          useCameraStore.getState().updateFaceObservation({
            faceVisible: faceObs.faceDetected,
            headPose: faceObs.headPose,
          });

          if (mode === 'focus') {
            const timerState = useTimerStore.getState();
            const isTrackingActive =
              timerState.runState === 'running' ||
              timerState.runState === 'auto-paused';

            if (isTrackingActive) {
              const sensitivity = useSettingsStore.getState().sensitivity;
              const phoneConfThreshold =
                SENSITIVITY_PRESETS[sensitivity].phoneConfidence;

              const yoloResult = await runtime.detectYolo(
                videoElement,
                nowMs,
                phoneConfThreshold,
              );
              if (cancelled) return;

              let personDetected = false;
              let phoneDetected = false;
              let phoneConfidence = 0;

              for (const box of yoloResult.boxes) {
                if (box.classId === COCO_PERSON_ID) {
                  personDetected = true;
                } else if (box.classId === COCO_CELL_PHONE_ID) {
                  phoneDetected = true;
                  if (box.confidence > phoneConfidence) {
                    phoneConfidence = box.confidence;
                  }
                }
              }

              const frame: FrameDetectionResult = {
                timestampMs: nowMs,
                personDetected,
                phoneDetected,
                phoneConfidence,
                faceDetected: faceObs.faceDetected,
                headPose: faceObs.headPose,
                eyeBlinkLeft: faceObs.eyeBlinkLeft,
                eyeBlinkRight: faceObs.eyeBlinkRight,
                inferenceMs: yoloResult.inferenceMs,
              };

              const calibratedPose = useCameraStore.getState().calibratedPose;
              const transitions = ruleEngineRef.current.evaluate(frame, {
                calibratedPose,
                sensitivity,
              });

              for (const type of transitions.start) {
                useTimerStore.getState().beginDistraction(type, nowMs);
              }
              for (const type of transitions.end) {
                useTimerStore.getState().endDistraction(type, nowMs);
              }
            }
          }
        } catch {
          // Skip transient frame errors without crashing session
        } finally {
          inFlightRef.current = false;
        }
      };

      void tick();
      intervalId = window.setInterval(() => {
        void tick();
      }, SAMPLE_INTERVAL_MS);
    };

    void startLoop();

    return () => {
      cancelled = true;
      inFlightRef.current = false;
      if (intervalId !== null) {
        window.clearInterval(intervalId);
      }
    };
  }, [enabled, mode, videoElement]);
}
