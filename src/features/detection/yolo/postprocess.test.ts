import { describe, expect, it } from 'vitest';
import {
  COCO_CELL_PHONE_ID,
  COCO_PERSON_ID,
  postprocessYoloOutput,
} from '@/features/detection/yolo/postprocess';

describe('postprocessYoloOutput', () => {
  it('parses YOLOX [1, N, 85] output, filters to person & cell phone only, and applies NMS', () => {
    // 2 anchors (yoloxRawGrid=false for synthetic coordinates)
    const numAnchors = 3;
    const data = new Float32Array(numAnchors * 85);

    // Anchor 0: high-confidence cell phone (class 67)
    data[0] = 200;
    data[1] = 200;
    data[2] = 60;
    data[3] = 100;
    data[4] = 0.9;
    data[5 + COCO_CELL_PHONE_ID] = 0.85;

    // Anchor 1: overlapping lower-confidence cell phone -> suppressed by NMS
    data[85 + 0] = 202;
    data[85 + 1] = 202;
    data[85 + 2] = 60;
    data[85 + 3] = 100;
    data[85 + 4] = 0.7;
    data[85 + 5 + COCO_CELL_PHONE_ID] = 0.8;

    // Anchor 2: unrelated COCO class (e.g. class 41 cup) -> ignored
    data[170 + 0] = 100;
    data[170 + 1] = 100;
    data[170 + 2] = 40;
    data[170 + 3] = 40;
    data[170 + 4] = 0.95;
    data[170 + 5 + 41] = 0.95;

    const boxes = postprocessYoloOutput({
      data,
      dims: [1, numAnchors, 85],
      inputSize: 416,
      yoloxRawGrid: false,
    });

    expect(boxes).toHaveLength(1);
    expect(boxes[0].classId).toBe(COCO_CELL_PHONE_ID);
    expect(boxes[0].label).toBe('cell phone');
    expect(boxes[0].confidence).toBeCloseTo(0.765, 2);
  });

  it('parses YOLOv8 [1, 84, N] output cleanly for person and cell phone', () => {
    const numAnchors = 2;
    const data = new Float32Array(84 * numAnchors);

    // Anchor 0: person (class 0)
    data[0] = 320; // cx
    data[numAnchors + 0] = 240; // cy
    data[2 * numAnchors + 0] = 200; // w
    data[3 * numAnchors + 0] = 300; // h
    data[(4 + COCO_PERSON_ID) * numAnchors + 0] = 0.88;

    // Anchor 1: cell phone (class 67)
    data[1] = 120;
    data[numAnchors + 1] = 180;
    data[2 * numAnchors + 1] = 50;
    data[3 * numAnchors + 1] = 90;
    data[(4 + COCO_CELL_PHONE_ID) * numAnchors + 1] = 0.72;

    const boxes = postprocessYoloOutput({
      data,
      dims: [1, 84, numAnchors],
      inputSize: 640,
    });

    expect(boxes).toHaveLength(2);
    expect(boxes.map((b) => b.label)).toEqual(['person', 'cell phone']);
  });
});
