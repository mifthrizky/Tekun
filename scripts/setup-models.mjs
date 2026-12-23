import { copyFile, mkdir, readdir, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const modelsDir = path.join(rootDir, 'public', 'models');
const ortWasmDir = path.join(rootDir, 'public', 'wasm', 'ort');
const mpWasmDir = path.join(rootDir, 'public', 'wasm', 'mediapipe');

const MODELS = [
  {
    name: 'yolo.onnx',
    minBytes: 500_000,
    urls: [
      'https://github.com/Megvii-BaseDetection/YOLOX/releases/download/0.1.1rc0/yolox_nano.onnx',
    ],
  },
  {
    name: 'face_landmarker.task',
    minBytes: 500_000,
    urls: [
      'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
    ],
  },
];

async function fileExistsWithMinSize(filePath, minBytes) {
  try {
    const info = await stat(filePath);
    return info.isFile() && info.size >= minBytes;
  } catch {
    return false;
  }
}

async function copyMatchingFiles(srcDir, destDir, predicate) {
  await mkdir(destDir, { recursive: true });
  const entries = await readdir(srcDir);
  let copied = 0;
  for (const name of entries) {
    if (!predicate(name)) continue;
    await copyFile(path.join(srcDir, name), path.join(destDir, name));
    copied++;
  }
  return copied;
}

async function downloadFile(urls, destPath, minBytes) {
  let lastError = null;
  for (const url of urls) {
    try {
      console.log(`Downloading ${path.basename(destPath)} from ${url} ...`);
      const res = await fetch(url, { redirect: 'follow' });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} ${res.statusText}`);
      }
      const buffer = Buffer.from(await res.arrayBuffer());
      if (buffer.byteLength < minBytes) {
        throw new Error(
          `Downloaded file too small (${buffer.byteLength} bytes < ${minBytes})`,
        );
      }
      await writeFile(destPath, buffer);
      console.log(
        `Saved ${path.basename(destPath)} (${(buffer.byteLength / 1024 / 1024).toFixed(2)} MB)`,
      );
      return;
    } catch (err) {
      lastError = err;
      console.warn(`Failed URL ${url}:`, err.message);
    }
  }
  throw lastError ?? new Error(`Could not download ${path.basename(destPath)}`);
}

async function main() {
  await mkdir(modelsDir, { recursive: true });

  // 1. Copy ONNX Runtime Web WASM + worker glue files locally
  const ortSrc = path.join(rootDir, 'node_modules', 'onnxruntime-web', 'dist');
  const ortCount = await copyMatchingFiles(
    ortSrc,
    ortWasmDir,
    (name) =>
      name.startsWith('ort-wasm') &&
      (name.endsWith('.wasm') || name.endsWith('.mjs')),
  );
  console.log(`Copied ${ortCount} ONNX Runtime WASM files to public/wasm/ort/`);

  // 2. Copy MediaPipe Tasks Vision WASM files locally
  const mpSrc = path.join(
    rootDir,
    'node_modules',
    '@mediapipe',
    'tasks-vision',
    'wasm',
  );
  const mpCount = await copyMatchingFiles(
    mpSrc,
    mpWasmDir,
    (name) => name.endsWith('.wasm') || name.endsWith('.js'),
  );
  console.log(
    `Copied ${mpCount} MediaPipe WASM files to public/wasm/mediapipe/`,
  );

  // 3. Download ML models locally
  for (const model of MODELS) {
    const dest = path.join(modelsDir, model.name);
    if (await fileExistsWithMinSize(dest, model.minBytes)) {
      const info = await stat(dest);
      console.log(
        `Already present: public/models/${model.name} (${(info.size / 1024 / 1024).toFixed(2)} MB)`,
      );
      continue;
    }
    await downloadFile(model.urls, dest, model.minBytes);
  }

  console.log('Tekun local models & WASM setup complete.');
}

main().catch((err) => {
  console.error('Model setup failed:', err);
  process.exit(1);
});
