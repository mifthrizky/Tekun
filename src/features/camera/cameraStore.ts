import { create } from 'zustand';
import { averageHeadPoses } from '@/features/camera/calibration';
import {
  startCameraStream,
  stopCameraStream,
} from '@/features/camera/cameraStreamManager';
import type { HeadPose, ModelStatus } from '@/features/detection/types';
import type { CameraStatus } from '@/shared/types';

const MAX_POSE_SAMPLES = 5;

interface CameraState {
  status: CameraStatus;
  permissionRequested: boolean;
  faceVisible: boolean;
  headPositionSaved: boolean;
  calibratedPose: HeadPose | null;
  currentPose: HeadPose | null;
  recentPoseSamples: HeadPose[];
  modelStatus: ModelStatus;
  modelError: string | null;

  setStatus: (status: CameraStatus) => void;
  requestCamera: () => Promise<boolean>;
  requestPreviewStub: () => void;
  markCameraBlocked: () => void;
  updateFaceObservation: (obs: {
    faceVisible: boolean;
    headPose: HeadPose | null;
  }) => void;
  saveHeadPosition: () => void;
  resetCalibration: () => void;
  stopCamera: () => void;
  setModelStatus: (status: ModelStatus, error?: string | null) => void;
  setChecksForPreview: (checks: {
    faceVisible?: boolean;
    headPositionSaved?: boolean;
  }) => void;
}

export const useCameraStore = create<CameraState>((set, get) => ({
  status: 'off',
  permissionRequested: false,
  faceVisible: false,
  headPositionSaved: false,
  calibratedPose: null,
  currentPose: null,
  recentPoseSamples: [],
  modelStatus: 'idle',
  modelError: null,

  setStatus: (status) =>
    set((state) => ({
      status,
      faceVisible: status === 'on' ? state.faceVisible : false,
      headPositionSaved: status === 'on' ? state.headPositionSaved : false,
    })),

  requestCamera: async () => {
    set({ permissionRequested: true });
    const result = await startCameraStream(() => {
      // If webcam is unplugged or permission revoked mid-session
      if (get().status === 'on') {
        set({
          status: 'blocked',
          faceVisible: false,
          headPositionSaved: false,
        });
      }
    });

    if (result.ok) {
      set({
        status: 'on',
        faceVisible: false,
        headPositionSaved: false,
        calibratedPose: null,
        recentPoseSamples: [],
      });
      return true;
    }

    set({
      status: 'blocked',
      faceVisible: false,
      headPositionSaved: false,
      calibratedPose: null,
      recentPoseSamples: [],
    });
    return false;
  },

  // Preserved for unit tests and DevPreviewBar simulation
  requestPreviewStub: () =>
    set({
      permissionRequested: true,
      status: 'on',
      faceVisible: true,
      headPositionSaved: false,
      currentPose: { yaw: 0, pitch: 0, roll: 0 },
      recentPoseSamples: [{ yaw: 0, pitch: 0, roll: 0 }],
    }),

  markCameraBlocked: () => {
    stopCameraStream();
    set({
      permissionRequested: true,
      status: 'blocked',
      faceVisible: false,
      headPositionSaved: false,
      calibratedPose: null,
      currentPose: null,
      recentPoseSamples: [],
    });
  },

  updateFaceObservation: ({ faceVisible, headPose }) =>
    set((state) => {
      if (!faceVisible || !headPose) {
        return {
          faceVisible: false,
          currentPose: null,
        };
      }
      const nextSamples = [...state.recentPoseSamples, headPose].slice(
        -MAX_POSE_SAMPLES,
      );
      return {
        faceVisible: true,
        currentPose: headPose,
        recentPoseSamples: nextSamples,
      };
    }),

  saveHeadPosition: () =>
    set((state) => {
      if (state.status !== 'on' || !state.faceVisible) {
        return {};
      }
      const averaged =
        averageHeadPoses(state.recentPoseSamples) ??
        state.currentPose ?? { yaw: 0, pitch: 0, roll: 0 };
      return {
        calibratedPose: averaged,
        headPositionSaved: true,
      };
    }),

  resetCalibration: () =>
    set({
      calibratedPose: null,
      headPositionSaved: false,
      recentPoseSamples: [],
    }),

  stopCamera: () => {
    stopCameraStream();
    set({
      status: 'off',
      faceVisible: false,
      headPositionSaved: false,
      currentPose: null,
      recentPoseSamples: [],
    });
  },

  setModelStatus: (modelStatus, modelError = null) =>
    set({ modelStatus, modelError }),

  setChecksForPreview: (checks) =>
    set((state) => ({
      faceVisible: checks.faceVisible ?? state.faceVisible,
      headPositionSaved: checks.headPositionSaved ?? state.headPositionSaved,
      calibratedPose:
        checks.headPositionSaved === true
          ? (state.calibratedPose ?? { yaw: 0, pitch: 0, roll: 0 })
          : checks.headPositionSaved === false
            ? null
            : state.calibratedPose,
    })),
}));
