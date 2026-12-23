import { useNavigationStore } from '@/app/store/navigationStore';
import { useCameraStore } from '@/features/camera/cameraStore';
import { CameraPreview } from '@/features/camera/components/CameraPreview';
import { CameraStatusBadge } from '@/features/camera/components/CameraStatusBadge';
import { useCamera } from '@/features/camera/useCamera';
import { useDetection } from '@/features/detection/useDetection';
import { useSettingsStore } from '@/features/settings/settingsStore';
import { AlertStickyNote } from '@/features/timer/components/AlertStickyNote';
import { TimerDigits } from '@/features/timer/components/TimerDigits';
import { useTimerStore } from '@/features/timer/timerStore';
import { DoodleButton } from '@/shared/components/DoodleButton';
import {
  ArrowLeftIcon,
  CameraBlockedIcon,
  CameraOffIcon,
  CameraOnIcon,
  PauseIcon,
  PlayIcon,
  ResetIcon,
} from '@/shared/components/DoodleIcons';
import { STRINGS } from '@/shared/strings';

export function FocusSessionScreen() {
  const goToTimerScreen = useNavigationStore((s) => s.goToTimerScreen);
  const completedFocusCount = useTimerStore((s) => s.completedFocusCount);
  const remainingSeconds = useTimerStore((s) => s.remainingSeconds);
  const runState = useTimerStore((s) => s.runState);
  const trackingForSession = useTimerStore((s) => s.trackingForSession);
  const activeAlert = useTimerStore((s) => s.activeAlert);
  const start = useTimerStore((s) => s.start);
  const pause = useTimerStore((s) => s.pause);
  const resume = useTimerStore((s) => s.resume);
  const reset = useTimerStore((s) => s.reset);
  const finishFocusSession = useTimerStore((s) => s.finishFocusSession);
  const clearAlert = useTimerStore((s) => s.clearAlert);

  const sessionsBeforeLongBreak = useSettingsStore(
    (s) => s.sessionsBeforeLongBreak,
  );
  const {
    status: cameraStatus,
    videoElement,
    handleVideoReady,
    stopCamera,
  } = useCamera();
  const modelStatus = useCameraStore((s) => s.modelStatus);

  const currentCycleIndex = (completedFocusCount % sessionsBeforeLongBreak) + 1;
  const effectiveCameraStatus = trackingForSession ? cameraStatus : 'off';

  useDetection({
    videoElement,
    mode: 'focus',
    enabled: trackingForSession && effectiveCameraStatus === 'on',
  });

  const handleBackToHome = () => {
    stopCamera();
    reset();
    goToTimerScreen('home');
  };

  return (
    <section
      aria-label="Focus session"
      className="flex-1 flex flex-col justify-between gap-8"
    >
      <div>
        <DoodleButton variant="ghost" size="sm" onClick={handleBackToHome} className="px-0">
          <ArrowLeftIcon width={18} height={18} />
          <span>{STRINGS.app.backToHome}</span>
        </DoodleButton>
      </div>

      {/* Main 2-column desktop workspace, stacking into 1 column on narrow viewports */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-8 items-center pt-4">
        {/* Left: Phase heading, quiet unrotated TimerDigits, and primary controls */}
        <div className="flex flex-col items-center text-center gap-6">
          <div className="inline-flex items-center gap-2.5">
            <span className="text-2xl font-bold text-[var(--ink-black)]">
              {STRINGS.focus.phaseFocus(
                currentCycleIndex,
                sessionsBeforeLongBreak,
              )}
            </span>
            {runState === 'auto-paused' && (
              <span className="px-2.5 py-0.5 rounded-full text-sm font-bold border-2 border-[var(--pen-red)] text-[var(--pen-red)] bg-[var(--paper-card)]">
                {STRINGS.focus.autoPausedBadge}
              </span>
            )}
          </div>

          <TimerDigits seconds={remainingSeconds} size="lg" tone="ink" />

          {/* Unrotated timer controls: Start, Pause, Resume, Reset */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            {runState === 'idle' && (
              <DoodleButton variant="primary" size="lg" onClick={() => start()}>
                <PlayIcon width={20} height={20} />
                <span>{STRINGS.focus.start}</span>
              </DoodleButton>
            )}

            {runState === 'running' && (
              <DoodleButton variant="primary" size="lg" onClick={() => pause()}>
                <PauseIcon width={20} height={20} />
                <span>{STRINGS.focus.pause}</span>
              </DoodleButton>
            )}

            {(runState === 'paused' || runState === 'auto-paused') && (
              <DoodleButton variant="primary" size="lg" onClick={() => resume()}>
                <PlayIcon width={20} height={20} />
                <span>{STRINGS.focus.resume}</span>
              </DoodleButton>
            )}

            <DoodleButton variant="secondary" size="lg" onClick={reset}>
              <ResetIcon width={20} height={20} />
              <span>{STRINGS.focus.reset}</span>
            </DoodleButton>

            {runState !== 'idle' && (
              <DoodleButton
                variant="ghost"
                size="sm"
                onClick={() => finishFocusSession()}
              >
                {STRINGS.focus.finishEarly}
              </DoodleButton>
            )}
          </div>
        </div>

        {/* Right: Taped camera preview wrapper + always-visible camera status */}
        <aside
          aria-label="Camera monitor"
          className="flex flex-col items-center gap-3 w-full max-w-xs mx-auto"
        >
          <div className="tape w-full pt-1">
            <div className="camera-frame aspect-[4/3] w-full overflow-hidden flex flex-col items-center justify-center text-center gap-2">
              {effectiveCameraStatus === 'on' && (
                <CameraPreview
                  onVideoReady={handleVideoReady}
                  fallback={
                    <div className="p-4 flex flex-col items-center gap-2">
                      <CameraOnIcon
                        width={30}
                        height={30}
                        className="text-[var(--pen-green)]"
                      />
                      <p className="m-0 text-base font-bold text-[var(--pen-green)]">
                        {STRINGS.focus.cameraPreviewStub}
                      </p>
                    </div>
                  }
                />
              )}

              {effectiveCameraStatus === 'off' && (
                <div className="p-4 flex flex-col items-center gap-2">
                  <CameraOffIcon
                    width={30}
                    height={30}
                    className="text-[var(--ink-muted)]"
                  />
                  <p className="m-0 text-base font-bold text-[var(--ink-black)]">
                    {STRINGS.focus.timerOnlyTitle}
                  </p>
                  <p className="m-0 text-sm text-[var(--ink-muted)]">
                    {STRINGS.focus.timerOnlyNote}
                  </p>
                </div>
              )}

              {effectiveCameraStatus === 'blocked' && (
                <div className="p-4 flex flex-col items-center gap-2">
                  <CameraBlockedIcon
                    width={30}
                    height={30}
                    className="text-[var(--pen-red)]"
                  />
                  <p className="m-0 text-sm font-bold text-[var(--pen-red)]">
                    {STRINGS.cameraCheck.blockedMessage}
                  </p>
                </div>
              )}
            </div>
          </div>

          <CameraStatusBadge status={effectiveCameraStatus} />
          {effectiveCameraStatus === 'on' && modelStatus === 'loading' && (
            <p className="m-0 text-sm text-[var(--ink-muted)]">
              {STRINGS.cameraCheck.loadingModels}
            </p>
          )}
          {effectiveCameraStatus === 'on' && modelStatus === 'error' && (
            <p className="m-0 text-xs text-center font-bold text-[var(--pen-red)]">
              {STRINGS.cameraCheck.modelError}
            </p>
          )}
        </aside>
      </div>

      {/* Alert sticky note slot (aria-live="polite") */}
      <AlertStickyNote alert={activeAlert} onDismiss={clearAlert} />
    </section>
  );
}
