import { useEffect, useRef, useState } from 'react';
import {
  getActiveCameraStream,
  subscribeCameraStream,
} from '@/features/camera/cameraStreamManager';

interface CameraPreviewProps {
  onVideoReady?: (video: HTMLVideoElement | null) => void;
  fallback?: React.ReactNode;
}

/**
 * Unrotated, non-filtered mirrored webcam video preview.
 * Always place .tape on an outer wrapper div, never directly on <video>.
 */
export function CameraPreview({ onVideoReady, fallback }: CameraPreviewProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(() =>
    getActiveCameraStream(),
  );

  useEffect(() => {
    setStream(getActiveCameraStream());
    return subscribeCameraStream((next) => {
      setStream(next);
    });
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (stream) {
      if (video.srcObject !== stream) {
        video.srcObject = stream;
      }
      void video.play().catch(() => {});
      onVideoReady?.(video);
    } else {
      video.srcObject = null;
      onVideoReady?.(null);
    }

    return () => {
      onVideoReady?.(null);
    };
  }, [stream, onVideoReady]);

  if (!stream) {
    return <>{fallback ?? null}</>;
  }

  return (
    <video
      ref={videoRef}
      autoPlay
      playsInline
      muted
      aria-label="Live webcam preview"
      data-testid="camera-video"
      className="w-full h-full object-cover -scale-x-100 block rounded-[4px]"
    />
  );
}
