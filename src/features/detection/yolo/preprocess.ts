export type YoloLayout = 'yolox' | 'yolov8';

export interface PreprocessedFrame {
  tensorData: Float32Array;
  inputSize: number;
  scale: number;
  padX: number;
  padY: number;
}

/**
 * Pure RGBA ImageData -> CHW Float32Array conversion for unit testing and worker use.
 * - YOLOX (Megvii ONNX): BGR order, [0..255] float32.
 * - YOLOv8 / YOLO11: RGB order, [0..1] float32.
 */
export function rgbaToYoloTensor(
  rgba: Uint8ClampedArray,
  size: number,
  layout: YoloLayout,
): Float32Array {
  const area = size * size;
  const data = new Float32Array(3 * area);

  if (layout === 'yolox') {
    for (let i = 0; i < area; i++) {
      const offset = i * 4;
      data[i] = rgba[offset + 2]; // B
      data[area + i] = rgba[offset + 1]; // G
      data[2 * area + i] = rgba[offset]; // R
    }
  } else {
    const inv255 = 1 / 255;
    for (let i = 0; i < area; i++) {
      const offset = i * 4;
      data[i] = rgba[offset] * inv255; // R
      data[area + i] = rgba[offset + 1] * inv255; // G
      data[2 * area + i] = rgba[offset + 2] * inv255; // B
    }
  }

  return data;
}

/**
 * Letterboxes an ImageBitmap onto an OffscreenCanvas and returns the CHW tensor.
 */
export function preprocessBitmapForYolo(
  bitmap: ImageBitmap,
  inputSize: number,
  layout: YoloLayout,
  canvas: OffscreenCanvas,
): PreprocessedFrame {
  if (canvas.width !== inputSize || canvas.height !== inputSize) {
    canvas.width = inputSize;
    canvas.height = inputSize;
  }

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('Could not acquire 2D OffscreenCanvas context for YOLO');
  }

  const scale = Math.min(inputSize / bitmap.width, inputSize / bitmap.height);
  const resizedW = Math.round(bitmap.width * scale);
  const resizedH = Math.round(bitmap.height * scale);
  const padX = layout === 'yolox' ? 0 : Math.floor((inputSize - resizedW) / 2);
  const padY = layout === 'yolox' ? 0 : Math.floor((inputSize - resizedH) / 2);

  // Standard YOLO letterbox padding (114, 114, 114)
  ctx.fillStyle = 'rgb(114, 114, 114)';
  ctx.fillRect(0, 0, inputSize, inputSize);
  ctx.drawImage(bitmap, padX, padY, resizedW, resizedH);

  const imageData = ctx.getImageData(0, 0, inputSize, inputSize);
  const tensorData = rgbaToYoloTensor(imageData.data, inputSize, layout);

  return { tensorData, inputSize, scale, padX, padY };
}
