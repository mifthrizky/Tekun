import { useNavigationStore } from '@/app/store/navigationStore';
import { useCameraStore } from '@/features/camera/cameraStore';
import { CameraPreview } from '@/features/camera/components/CameraPreview';
import { CameraStatusBadge } from '@/features/camera/components/CameraStatusBadge';
import { useCamera } from '@/features/camera/useCamera';
import { useDetection } from '@/features/detection/useDetection';
import { useTimerStore } from '@/features/timer/timerStore';
import { DoodleButton } from '@/shared/components/DoodleButton';
import { DoodleCard } from '@/shared/components/DoodleCard';
import {
  ArrowLeftIcon,
  CameraBlockedIcon,
  CameraOnIcon,
  CheckDoodleIcon,
  CirclePendingIcon,
  PlayIcon,
} from '@/shared/components/DoodleIcons';
import { STRINGS } from '@/shared/strings';

export function CameraCheckScreen() {
  const goToTimerScreen = useNavigationStore((s) => s.goToTimerScreen);
  const prepareFocusSession = useTimerStore((s) => s.prepareFocusSession);

  const { status, videoElement, handleVideoReady, requestCamera, stopCamera } =
    useCamera();
  const faceVisible = useCameraStore((s) => s.faceVisible);
  const headPositionSaved = useCameraStore((s) => s.headPositionSaved);
  const modelStatus = useCameraStore((s) => s.modelStatus);
  const saveHeadPosition = useCameraStore((s) => s.saveHeadPosition);
  const resetCalibration = useCameraStore((s) => s.resetCalibration);

  useDetection({
    videoElement,
    mode: 'calibration',
    enabled: status === 'on',
  });

  const canBeginFocus = status === 'on' && faceVisible && headPositionSaved;

  const handleRequestCamera = () => {
    void requestCamera();
  };

  const handleUseTimerOnly = () => {
    stopCamera();
    prepareFocusSession({ tracked: false });
    goToTimerScreen('focus');
  };

  const handleBeginFocus = () => {
    prepareFocusSession({ tracked: true });
    goToTimerScreen('focus');
  };

  const handleBackToHome = () => {
    stopCamera();
    goToTimerScreen('home');
  };

  return (
    <section
      aria-labelledby="camera-check-title"
      className="flex-1 flex flex-col gap-6"
    >
      <div>
        <DoodleButton variant="ghost" size="sm" onClick={handleBackToHome} className="px-0">
          <ArrowLeftIcon width={18} height={18} />
          <span>{STRINGS.app.backToHome}</span>
        </DoodleButton>
      </div>

      <div className="space-y-2 max-w-2xl">
        <h1
          id="camera-check-title"
          className="m-0 text-3xl sm:text-4xl text-[var(--ink-black)]"
          style={{ fontFamily: 'var(--font-marker)' }}
        >
          {STRINGS.cameraCheck.title}
        </h1>
        <p className="m-0 text-lg text-[var(--ink-muted)]">
          {STRINGS.cameraCheck.explainer}
        </p>
      </div>

      {status === 'blocked' ? (
        <DoodleCard
          tone="red"
          className="p-6 max-w-2xl space-y-5"
          data-testid="camera-blocked-panel"
        >
          <div className="flex items-start gap-3 text-[var(--pen-red)]">
            <CameraBlockedIcon width={26} height={26} className="shrink-0 mt-0.5" />
            <div className="space-y-2">
              <CameraStatusBadge status="blocked" />
              <p className="m-0 text-xl font-bold text-[var(--ink-black)]">
                {STRINGS.cameraCheck.blockedMessage}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <DoodleButton variant="primary" onClick={handleUseTimerOnly}>
              <PlayIcon width={18} height={18} />
              <span>{STRINGS.cameraCheck.useTimerOnly}</span>
            </DoodleButton>
            <DoodleButton variant="secondary" onClick={handleRequestCamera}>
              <CameraOnIcon width={18} height={18} />
              <span>{STRINGS.cameraCheck.retryCamera}</span>
            </DoodleButton>
          </div>
        </DoodleCard>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_1fr] gap-8 items-start pt-2">
          {/* Taped preview wrapper — .tape is on wrapper, never on <video> */}
          <div className="space-y-3">
            <div className="tape pt-1">
              <div className="camera-frame aspect-[4/3] w-full overflow-hidden flex flex-col items-center justify-center text-center gap-3">
                {status === 'on' ? (
                  <CameraPreview
                    onVideoReady={handleVideoReady}
                    fallback={
                      <div className="p-6 flex flex-col items-center gap-3">
                        <div
                          className="w-24 h-28 rounded-full border-2 border-dashed border-[var(--pen-green)] flex items-center justify-center text-[var(--pen-green)]"
                          aria-hidden="true"
                        >
                          <CameraOnIcon width={32} height={32} />
                        </div>
                        <p className="m-0 text-lg font-bold text-[var(--pen-green)]">
                          {STRINGS.cameraCheck.previewLiveStub}
                        </p>
                      </div>
                    }
                  />
                ) : (
                  <div className="p-6 flex flex-col items-center gap-3">
                    <CameraOnIcon
                      width={36}
                      height={36}
                      className="text-[var(--ink-muted)]"
                    />
                    <p className="m-0 text-lg text-[var(--ink-muted)] max-w-xs">
                      {STRINGS.cameraCheck.previewPlaceholder}
                    </p>
                    <DoodleButton
                      variant="primary"
                      size="md"
                      onClick={handleRequestCamera}
                    >
                      <CameraOnIcon width={18} height={18} />
                      <span>{STRINGS.cameraCheck.requestPermission}</span>
                    </DoodleButton>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between flex-wrap gap-2">
              <CameraStatusBadge status={status} />
              {status === 'on' && modelStatus === 'loading' && (
                <span className="text-sm text-[var(--ink-muted)]">
                  {STRINGS.cameraCheck.loadingModels}
                </span>
              )}
              {status === 'on' && modelStatus === 'error' && (
                <span className="text-sm font-bold text-[var(--pen-red)]">
                  {STRINGS.cameraCheck.modelError}
                </span>
              )}
            </div>
          </div>

          {/* Two checks: Face visible + Head position saved */}
          <DoodleCard className="p-6 space-y-5">
            <h2 className="m-0 text-2xl font-bold text-[var(--ink-black)]">
              {STRINGS.cameraCheck.checksHeading}
            </h2>

            <ul className="m-0 p-0 list-none space-y-4">
              <li
                className="flex items-start gap-3"
                data-testid="check-face-visible"
                data-passed={String(faceVisible)}
              >
                <span
                  className={`mt-0.5 shrink-0 ${
                    faceVisible
                      ? 'text-[var(--pen-green)]'
                      : 'text-[var(--ink-muted)]'
                  }`}
                >
                  {faceVisible ? (
                    <CheckDoodleIcon width={22} height={22} />
                  ) : (
                    <CirclePendingIcon width={22} height={22} />
                  )}
                </span>
                <div>
                  <p className="m-0 text-lg font-bold">
                    {STRINGS.cameraCheck.faceVisible}
                  </p>
                  <p className="m-0 text-base text-[var(--ink-muted)]">
                    {STRINGS.cameraCheck.faceVisibleHint}
                  </p>
                </div>
              </li>

              <li
                className="flex items-start gap-3"
                data-testid="check-head-position"
                data-passed={String(headPositionSaved)}
              >
                <span
                  className={`mt-0.5 shrink-0 ${
                    headPositionSaved
                      ? 'text-[var(--pen-green)]'
                      : 'text-[var(--ink-muted)]'
                  }`}
                >
                  {headPositionSaved ? (
                    <CheckDoodleIcon width={22} height={22} />
                  ) : (
                    <CirclePendingIcon width={22} height={22} />
                  )}
                </span>
                <div className="space-y-2">
                  <div>
                    <p className="m-0 text-lg font-bold">
                      {STRINGS.cameraCheck.headPositionSaved}
                    </p>
                    <p className="m-0 text-base text-[var(--ink-muted)]">
                      {STRINGS.cameraCheck.headPositionHint}
                    </p>
                  </div>

                  {status === 'on' && (
                    <DoodleButton
                      variant="accent-blue"
                      size="sm"
                      disabled={!faceVisible}
                      onClick={
                        headPositionSaved ? resetCalibration : saveHeadPosition
                      }
                    >
                      {headPositionSaved
                        ? STRINGS.cameraCheck.recalibrate
                        : STRINGS.cameraCheck.saveHeadPosition}
                    </DoodleButton>
                  )}
                </div>
              </li>
            </ul>

            <div className="pt-3 border-t-2 border-dashed border-[var(--paper-edge)] flex flex-wrap items-center gap-3">
              <DoodleButton
                variant="primary"
                disabled={!canBeginFocus}
                onClick={handleBeginFocus}
              >
                <PlayIcon width={18} height={18} />
                <span>{STRINGS.cameraCheck.continueToFocus}</span>
              </DoodleButton>

              <DoodleButton variant="ghost" size="sm" onClick={handleUseTimerOnly}>
                {STRINGS.cameraCheck.useTimerOnly}
              </DoodleButton>
            </div>
          </DoodleCard>
        </div>
      )}
    </section>
  );
}
