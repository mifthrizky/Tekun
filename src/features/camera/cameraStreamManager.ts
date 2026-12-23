export type CameraErrorReason =
  | 'permission_denied'
  | 'not_found'
  | 'in_use'
  | 'unsupported'
  | 'unknown';

export interface StartCameraResult {
  ok: true;
  stream: MediaStream;
}

export interface StartCameraFailure {
  ok: false;
  reason: CameraErrorReason;
}

type StreamListener = (stream: MediaStream | null) => void;

let activeStream: MediaStream | null = null;
const listeners = new Set<StreamListener>();

function notifyListeners() {
  for (const listener of listeners) {
    listener(activeStream);
  }
}

export function getActiveCameraStream(): MediaStream | null {
  return activeStream;
}

export function subscribeCameraStream(listener: StreamListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function classifyError(err: unknown): CameraErrorReason {
  if (err && typeof err === 'object' && 'name' in err) {
    const name = String((err as { name: unknown }).name);
    if (name === 'NotAllowedError' || name === 'SecurityError') {
      return 'permission_denied';
    }
    if (name === 'NotFoundError' || name === 'OverconstrainedError') {
      return 'not_found';
    }
    if (name === 'NotReadableError' || name === 'AbortError') {
      return 'in_use';
    }
  }
  return 'unknown';
}

export async function startCameraStream(
  onTrackEnded?: () => void,
): Promise<StartCameraResult | StartCameraFailure> {
  if (activeStream && activeStream.active) {
    return { ok: true, stream: activeStream };
  }

  if (
    typeof navigator === 'undefined' ||
    !navigator.mediaDevices ||
    typeof navigator.mediaDevices.getUserMedia !== 'function'
  ) {
    return { ok: false, reason: 'unsupported' };
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        width: { ideal: 640 },
        height: { ideal: 480 },
        facingMode: 'user',
      },
      audio: false,
    });

    activeStream = stream;
    for (const track of stream.getVideoTracks()) {
      track.addEventListener('ended', () => {
        if (activeStream === stream) {
          activeStream = null;
          notifyListeners();
          onTrackEnded?.();
        }
      });
    }
    notifyListeners();
    return { ok: true, stream };
  } catch (err) {
    activeStream = null;
    notifyListeners();
    return { ok: false, reason: classifyError(err) };
  }
}

export function stopCameraStream(): void {
  if (!activeStream) return;
  for (const track of activeStream.getTracks()) {
    try {
      track.stop();
    } catch {
      // Ignore already-stopped tracks
    }
  }
  activeStream = null;
  notifyListeners();
}
