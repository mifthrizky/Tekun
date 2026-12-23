/// <reference lib="webworker" />
import type {
  WorkerInMessage,
  WorkerOutMessage,
} from '@/features/detection/types';
import { YoloDetector } from '@/features/detection/yolo/yoloDetector';

const ctx = self as unknown as DedicatedWorkerGlobalScope;
const yolo = new YoloDetector();

function post(msg: WorkerOutMessage) {
  ctx.postMessage(msg);
}

ctx.onmessage = async (event: MessageEvent<WorkerInMessage>) => {
  const msg = event.data;

  if (msg.type === 'init') {
    try {
      const info = await yolo.init(msg.yoloModelUrl, msg.ortWasmPrefix);
      post({
        type: 'init_ok',
        inputSize: info.inputSize,
        layout: info.layout,
      });
    } catch (err) {
      post({
        type: 'init_error',
        error: err instanceof Error ? err.message : String(err),
      });
    }
    return;
  }

  if (msg.type === 'detect_yolo') {
    try {
      const result = await yolo.detect(msg.bitmap, msg.confidenceThreshold);
      post({
        type: 'yolo_result',
        requestId: msg.requestId,
        timestampMs: msg.timestampMs,
        boxes: result.boxes,
        inferenceMs: result.inferenceMs,
      });
    } catch (err) {
      post({
        type: 'yolo_error',
        requestId: msg.requestId,
        error: err instanceof Error ? err.message : String(err),
      });
    } finally {
      msg.bitmap.close();
    }
    return;
  }

  if (msg.type === 'dispose') {
    await yolo.dispose();
  }
};
