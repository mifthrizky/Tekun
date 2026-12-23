import * as ort from 'onnxruntime-web/wasm';
import type { YoloBox } from '@/features/detection/types';
import { postprocessYoloOutput } from '@/features/detection/yolo/postprocess';
import {
  preprocessBitmapForYolo,
  type YoloLayout,
} from '@/features/detection/yolo/preprocess';

export class YoloDetector {
  private session: ort.InferenceSession | null = null;
  private inputName = 'images';
  private outputName = 'output';
  private inputSize = 416;
  private layout: YoloLayout = 'yolox';
  private canvas: OffscreenCanvas | null = null;

  async init(
    modelUrl: string,
    ortWasmFileUrl: string,
  ): Promise<{
    inputSize: number;
    layout: YoloLayout;
  }> {
    // Pass ONLY the .wasm path object so onnxruntime-web/wasm uses its bundled
    // JS glue instead of dynamically importing .mjs files from /public (which Vite blocks).
    ort.env.wasm.wasmPaths = {
      wasm: ortWasmFileUrl,
    };
    // Keep CPU calm and avoid requiring COOP/COEP SharedArrayBuffer headers
    ort.env.wasm.numThreads = 1;
    ort.env.wasm.simd = true;

    const session = await ort.InferenceSession.create(modelUrl, {
      executionProviders: ['wasm'],
      graphOptimizationLevel: 'all',
    });

    this.session = session;
    this.inputName = session.inputNames[0] ?? 'images';
    this.outputName = session.outputNames[0] ?? 'output';

    // Detect input size and output layout from model metadata
    const inputMeta = (
      session as unknown as {
        inputMetadata?: Array<{ shape?: Array<number | string> }>;
      }
    ).inputMetadata?.[0];
    const shapeH = inputMeta?.shape?.[2];
    if (typeof shapeH === 'number' && shapeH > 0) {
      this.inputSize = shapeH;
    } else {
      this.inputSize = 416;
    }

    const outputMeta = (
      session as unknown as {
        outputMetadata?: Array<{ shape?: Array<number | string> }>;
      }
    ).outputMetadata?.[0];
    const outD1 = outputMeta?.shape?.[1];
    this.layout = outD1 === 84 ? 'yolov8' : 'yolox';

    this.canvas = new OffscreenCanvas(this.inputSize, this.inputSize);
    return { inputSize: this.inputSize, layout: this.layout };
  }

  async detect(
    bitmap: ImageBitmap,
    phoneThreshold = 0.4,
  ): Promise<{ boxes: YoloBox[]; inferenceMs: number }> {
    if (!this.session || !this.canvas) {
      throw new Error('YOLO detector not initialized');
    }

    const t0 = performance.now();
    const { tensorData } = preprocessBitmapForYolo(
      bitmap,
      this.inputSize,
      this.layout,
      this.canvas,
    );

    const inputTensor = new ort.Tensor('float32', tensorData, [
      1,
      3,
      this.inputSize,
      this.inputSize,
    ]);

    const outputs = await this.session.run({ [this.inputName]: inputTensor });
    const outputTensor = outputs[this.outputName] ?? Object.values(outputs)[0];
    const rawData = outputTensor.data as Float32Array;
    const dims = outputTensor.dims;

    const boxes = postprocessYoloOutput({
      data: rawData,
      dims,
      inputSize: this.inputSize,
      personThreshold: 0.45,
      phoneThreshold,
      yoloxRawGrid: this.layout === 'yolox',
    });

    inputTensor.dispose();
    outputTensor.dispose();

    return {
      boxes,
      inferenceMs: Math.round(performance.now() - t0),
    };
  }

  async dispose(): Promise<void> {
    if (this.session) {
      await this.session.release();
      this.session = null;
    }
    this.canvas = null;
  }
}
