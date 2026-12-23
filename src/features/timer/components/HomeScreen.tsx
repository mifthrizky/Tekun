import { useNavigationStore } from '@/app/store/navigationStore';
import { useCameraStore } from '@/features/camera/cameraStore';
import { useSettingsStore } from '@/features/settings/settingsStore';
import { useTimerStore } from '@/features/timer/timerStore';
import { DoodleButton } from '@/shared/components/DoodleButton';
import { CameraOnIcon, PlayIcon } from '@/shared/components/DoodleIcons';
import { STRINGS } from '@/shared/strings';

export function HomeScreen() {
  const goToTimerScreen = useNavigationStore((s) => s.goToTimerScreen);
  const cameraTrackingEnabled = useSettingsStore((s) => s.cameraTrackingEnabled);
  const prepareFocusSession = useTimerStore((s) => s.prepareFocusSession);
  const stopCamera = useCameraStore((s) => s.stopCamera);

  const handleStartFocusing = () => {
    if (cameraTrackingEnabled) {
      prepareFocusSession({ tracked: true });
      goToTimerScreen('camera-check');
    } else {
      stopCamera();
      prepareFocusSession({ tracked: false });
      goToTimerScreen('focus');
    }
  };

  const handleTimerOnly = () => {
    stopCamera();
    prepareFocusSession({ tracked: false });
    goToTimerScreen('focus');
  };

  return (
    <section
      aria-labelledby="home-title"
      className="flex-1 flex flex-col items-center justify-center text-center py-8 sm:py-12 gap-8"
    >
      <div className="space-y-4 max-w-xl">
        <h1
          id="home-title"
          className="m-0 text-6xl sm:text-7xl tracking-wide text-[var(--ink-black)]"
          style={{ fontFamily: 'var(--font-marker)' }}
        >
          <span className="highlight">{STRINGS.app.name}</span>
        </h1>

        <p className="m-0 text-2xl sm:text-3xl text-[var(--ink-black)]">
          {STRINGS.home.tagline}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
        <DoodleButton variant="primary" size="lg" onClick={handleStartFocusing}>
          <CameraOnIcon width={22} height={22} />
          <span>{STRINGS.home.startFocusing}</span>
        </DoodleButton>

        <DoodleButton variant="secondary" size="lg" onClick={handleTimerOnly}>
          <PlayIcon width={20} height={20} />
          <span>{STRINGS.home.useTimerOnly}</span>
        </DoodleButton>
      </div>

      <p className="m-0 max-w-md text-base text-[var(--ink-muted)] border-t-2 border-dashed border-[var(--paper-edge)] pt-5">
        {STRINGS.home.privacyNote}
      </p>
    </section>
  );
}
