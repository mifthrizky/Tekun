import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';
import { extractHeadPoseDegrees } from '@/features/camera/calibration';
import type { HeadPose } from '@/features/detection/types';

export interface FaceFrameObservation {
  faceDetected: boolean;
  headPose: HeadPose | null;
  eyeBlinkLeft: number;
  eyeBlinkRight: number;
}

export class FaceTracker {
  private landmarker: FaceLandmarker | null = null;
  private lastTimestampMs = 0;

  async init(
    modelUrl = '/models/face_landmarker.task',
    wasmBasePath = '/wasm/mediapipe',
  ): Promise<void> {
    if (this.landmarker) return;

    const vision = await FilesetResolver.forVisionTasks(wasmBasePath);

    try {
      this.landmarker = await FaceLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: modelUrl,
          delegate: 'GPU',
        },
        runningMode: 'VIDEO',
        numFaces: 1,
        outputFaceBlendshapes: true,
        outputFacialTransformationMatrixes: true,
        minFaceDetectionConfidence: 0.5,
        minFacePresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });
    } catch {
      // Fallback to CPU delegate when WebGL2 GPU delegate is unavailable
      this.landmarker = await FaceLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: modelUrl,
          delegate: 'CPU',
        },
        runningMode: 'VIDEO',
        numFaces: 1,
        outputFaceBlendshapes: true,
        outputFacialTransformationMatrixes: true,
        minFaceDetectionConfidence: 0.5,
        minFacePresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });
    }
  }

  detectVideo(
    video: HTMLVideoElement,
    timestampMs: number,
  ): FaceFrameObservation {
    if (!this.landmarker || video.readyState < 2 || video.videoWidth === 0) {
      return {
        faceDetected: false,
        headPose: null,
        eyeBlinkLeft: 0,
        eyeBlinkRight: 0,
      };
    }

    // MediaPipe VIDEO mode requires strictly increasing timestamps
    const safeTs =
      timestampMs > this.lastTimestampMs
        ? timestampMs
        : this.lastTimestampMs + 1;
    this.lastTimestampMs = safeTs;

    const result = this.landmarker.detectForVideo(video, safeTs);
    const faceDetected = result.faceLandmarks.length > 0;

    if (!faceDetected) {
      return {
        faceDetected: false,
        headPose: null,
        eyeBlinkLeft: 0,
        eyeBlinkRight: 0,
      };
    }

    const matrix = result.facialTransformationMatrixes?.[0]?.data;
    const headPose = matrix
      ? extractHeadPoseDegrees(matrix, 'column-major')
      : null;

    const categories = result.faceBlendshapes?.[0]?.categories ?? [];
    let eyeBlinkLeft = 0;
    let eyeBlinkRight = 0;
    for (const cat of categories) {
      if (cat.categoryName === 'eyeBlinkLeft') {
        eyeBlinkLeft = cat.score;
      } else if (cat.categoryName === 'eyeBlinkRight') {
        eyeBlinkRight = cat.score;
      }
    }

    return {
      faceDetected: true,
      headPose,
      eyeBlinkLeft,
      eyeBlinkRight,
    };
  }

  dispose(): void {
    if (this.landmarker) {
      this.landmarker.close();
      this.landmarker = null;
    }
    this.lastTimestampMs = 0;
  }
}
