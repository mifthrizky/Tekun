import type { YoloBox, YoloTargetLabel } from '@/features/detection/types';

export const COCO_PERSON_ID = 0;
export const COCO_CELL_PHONE_ID = 67;

const TARGET_CLASSES: Record<number, YoloTargetLabel> = {
  [COCO_PERSON_ID]: 'person',
  [COCO_CELL_PHONE_ID]: 'cell phone',
};

const YOLOX_STRIDES = [8, 16, 32] as const;

interface GridMeta {
  gridsX: Float32Array;
  gridsY: Float32Array;
  strides: Float32Array;
  totalAnchors: number;
}

const gridCache = new Map<number, GridMeta>();

function getYoloxGrid(inputSize: number): GridMeta {
  const cached = gridCache.get(inputSize);
  if (cached) return cached;

  let total = 0;
  for (const s of YOLOX_STRIDES) {
    const dim = Math.floor(inputSize / s);
    total += dim * dim;
  }

  const gridsX = new Float32Array(total);
  const gridsY = new Float32Array(total);
  const strides = new Float32Array(total);

  let idx = 0;
  for (const s of YOLOX_STRIDES) {
    const dim = Math.floor(inputSize / s);
    for (let y = 0; y < dim; y++) {
      for (let x = 0; x < dim; x++) {
        gridsX[idx] = x;
        gridsY[idx] = y;
        strides[idx] = s;
        idx++;
      }
    }
  }

  const meta: GridMeta = { gridsX, gridsY, strides, totalAnchors: total };
  gridCache.set(inputSize, meta);
  return meta;
}

function iou(a: YoloBox, b: YoloBox): number {
  const x1 = Math.max(a.x1, b.x1);
  const y1 = Math.max(a.y1, b.y1);
  const x2 = Math.min(a.x2, b.x2);
  const y2 = Math.min(a.y2, b.y2);
  const interW = Math.max(0, x2 - x1);
  const interH = Math.max(0, y2 - y1);
  const interArea = interW * interH;
  if (interArea <= 0) return 0;

  const areaA = Math.max(0, a.x2 - a.x1) * Math.max(0, a.y2 - a.y1);
  const areaB = Math.max(0, b.x2 - b.x1) * Math.max(0, b.y2 - b.y1);
  const denom = areaA + areaB - interArea;
  return denom > 0 ? interArea / denom : 0;
}

export function applyClassAwareNms(
  boxes: YoloBox[],
  iouThreshold = 0.45,
): YoloBox[] {
  if (boxes.length <= 1) return boxes;
  const sorted = [...boxes].sort((a, b) => b.confidence - a.confidence);
  const kept: YoloBox[] = [];

  for (const candidate of sorted) {
    const suppressed = kept.some(
      (existing) =>
        existing.classId === candidate.classId &&
        iou(existing, candidate) > iouThreshold,
    );
    if (!suppressed) {
      kept.push(candidate);
    }
  }

  return kept;
}

export interface PostprocessOptions {
  data: Float32Array;
  dims: readonly number[];
  inputSize: number;
  personThreshold?: number;
  phoneThreshold?: number;
  iouThreshold?: number;
  /** True for Megvii raw YOLOX ONNX exports that emit grid-relative boxes. */
  yoloxRawGrid?: boolean;
}

/**
 * Decodes YOLO ONNX output tensors and keeps only COCO person (0) and cell phone (67).
 * Auto-detects:
 *  - YOLOX / YOLOv5 layout: [1, numAnchors, 85] (cx, cy, w, h, obj, 80 classes)
 *  - YOLOv8 / YOLO11 layout: [1, 84, numAnchors] (cx, cy, w, h, 80 classes)
 */
export function postprocessYoloOutput(options: PostprocessOptions): YoloBox[] {
  const {
    data,
    dims,
    inputSize,
    personThreshold = 0.45,
    phoneThreshold = 0.4,
    iouThreshold = 0.45,
    yoloxRawGrid = true,
  } = options;

  if (dims.length !== 3) {
    return [];
  }

  const d1 = dims[1];
  const d2 = dims[2];
  const candidates: YoloBox[] = [];

  if (d2 === 85) {
    // YOLOX [1, numAnchors, 85]
    const numAnchors = d1;
    const grid = yoloxRawGrid ? getYoloxGrid(inputSize) : null;
    const useGrid = grid !== null && grid.totalAnchors === numAnchors;

    for (let i = 0; i < numAnchors; i++) {
      const base = i * 85;
      const obj = data[base + 4];
      if (obj < Math.min(personThreshold, phoneThreshold) * 0.5) continue;

      for (const classId of [COCO_PERSON_ID, COCO_CELL_PHONE_ID] as const) {
        const score = obj * data[base + 5 + classId];
        const minThresh =
          classId === COCO_PERSON_ID ? personThreshold : phoneThreshold;
        if (score < minThresh) continue;

        let cx = data[base];
        let cy = data[base + 1];
        let w = data[base + 2];
        let h = data[base + 3];

        if (useGrid && grid) {
          const stride = grid.strides[i];
          cx = (cx + grid.gridsX[i]) * stride;
          cy = (cy + grid.gridsY[i]) * stride;
          w = Math.exp(w) * stride;
          h = Math.exp(h) * stride;
        }

        candidates.push({
          classId,
          label: TARGET_CLASSES[classId],
          confidence: score,
          x1: cx - w / 2,
          y1: cy - h / 2,
          x2: cx + w / 2,
          y2: cy + h / 2,
        });
      }
    }
  } else if (d1 === 84) {
    // YOLOv8 / YOLO11 [1, 84, numAnchors]
    const numAnchors = d2;

    for (let i = 0; i < numAnchors; i++) {
      for (const classId of [COCO_PERSON_ID, COCO_CELL_PHONE_ID] as const) {
        const score = data[(4 + classId) * numAnchors + i];
        const minThresh =
          classId === COCO_PERSON_ID ? personThreshold : phoneThreshold;
        if (score < minThresh) continue;

        const cx = data[i];
        const cy = data[numAnchors + i];
        const w = data[2 * numAnchors + i];
        const h = data[3 * numAnchors + i];

        candidates.push({
          classId,
          label: TARGET_CLASSES[classId],
          confidence: score,
          x1: cx - w / 2,
          y1: cy - h / 2,
          x2: cx + w / 2,
          y2: cy + h / 2,
        });
      }
    }
  }

  return applyClassAwareNms(candidates, iouThreshold);
}
