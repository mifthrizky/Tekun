import { useCallback, useEffect, useState } from 'react';
import { useCameraStore } from '@/features/camera/cameraStore';
import { stopCameraStream } from '@/features/camera/cameraStreamManager';

/**
 * Coordinates the live HTMLVideoElement ref and ensures hardware webcam tracks
 * always stop when the browser tab closes or hides permanently.
 */
export function useCamera() {
  const [videoElement, setVideoElement] = useState<HTMLVideoElement | null>(
    null,
  );
  const status = useCameraStore((s) => s.status);
  const requestCamera = useCameraStore((s) => s.requestCamera);
  const stopCamera = useCameraStore((s) => s.stopCamera);

  const handleVideoReady = useCallback((el: HTMLVideoElement | null) => {
    setVideoElement(el);
  }, []);

  useEffect(() => {
    const handlePageHide = () => {
      stopCameraStream();
    };
    window.addEventListener('pagehide', handlePageHide);
    return () => {
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, []);

  return {
    status,
    videoElement,
    handleVideoReady,
    requestCamera,
    stopCamera,
  };
}
