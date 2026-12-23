import { useSettingsStore } from '@/features/settings/settingsStore';
import { useTimerStore } from '@/features/timer/timerStore';
import { DoodleButton } from '@/shared/components/DoodleButton';
import { DoodleCard } from '@/shared/components/DoodleCard';
import {
  CameraOffIcon,
  CameraOnIcon,
  ResetIcon,
  SoundOffIcon,
  SoundOnIcon,
} from '@/shared/components/DoodleIcons';
import { STRINGS } from '@/shared/strings';
import type { SensitivityLevel } from '@/shared/types';
import {
  previewSoundCue,
  type PreviewableSoundCue,
} from '@/shared/utils/audioCue';

const SENSITIVITY_LEVELS: SensitivityLevel[] = ['low', 'medium', 'high'];
const SOUND_PREVIEW_KEYS: PreviewableSoundCue[] = [
  'phone_use',
  'out_of_frame',
  'looking_away',
  'eyes_closed',
  'session_complete',
];

export function SettingsScreen() {
  const focusMinutes = useSettingsStore((s) => s.focusMinutes);
  const shortBreakMinutes = useSettingsStore((s) => s.shortBreakMinutes);
  const longBreakMinutes = useSettingsStore((s) => s.longBreakMinutes);
  const sessionsBeforeLongBreak = useSettingsStore(
    (s) => s.sessionsBeforeLongBreak,
  );
  const sensitivity = useSettingsStore((s) => s.sensitivity);
  const soundEnabled = useSettingsStore((s) => s.soundEnabled);
  const soundVolume = useSettingsStore((s) => s.soundVolume);
  const cameraTrackingEnabled = useSettingsStore((s) => s.cameraTrackingEnabled);

  const setFocusMinutes = useSettingsStore((s) => s.setFocusMinutes);
  const setShortBreakMinutes = useSettingsStore((s) => s.setShortBreakMinutes);
  const setLongBreakMinutes = useSettingsStore((s) => s.setLongBreakMinutes);
  const setSessionsBeforeLongBreak = useSettingsStore(
    (s) => s.setSessionsBeforeLongBreak,
  );
  const setSensitivity = useSettingsStore((s) => s.setSensitivity);
  const setSoundEnabled = useSettingsStore((s) => s.setSoundEnabled);
  const setSoundVolume = useSettingsStore((s) => s.setSoundVolume);
  const setCameraTrackingEnabled = useSettingsStore(
    (s) => s.setCameraTrackingEnabled,
  );
  const resetDefaults = useSettingsStore((s) => s.resetDefaults);
  const syncIdleDurationFromSettings = useTimerStore(
    (s) => s.syncIdleDurationFromSettings,
  );

  const handleNumberChange = (setter: (n: number) => void, raw: string) => {
    const parsed = Number(raw);
    if (!Number.isNaN(parsed)) {
      setter(parsed);
      syncIdleDurationFromSettings();
    }
  };

  const handleResetDefaults = () => {
    resetDefaults();
    syncIdleDurationFromSettings();
  };

  return (
    <section
      aria-labelledby="settings-title"
      className="flex-1 flex flex-col gap-7 max-w-3xl"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1
            id="settings-title"
            className="m-0 text-3xl sm:text-4xl text-[var(--ink-black)]"
            style={{ fontFamily: 'var(--font-marker)' }}
          >
            {STRINGS.settings.title}
          </h1>
          <p className="m-0 text-lg text-[var(--ink-muted)]">
            {STRINGS.settings.subtitle}
          </p>
        </div>

        <DoodleButton variant="secondary" size="sm" onClick={handleResetDefaults}>
          <ResetIcon width={16} height={16} />
          <span>{STRINGS.settings.resetDefaults}</span>
        </DoodleButton>
      </div>

      {/* Durations (unrotated form controls) */}
      <DoodleCard className="p-6 space-y-5">
        <h2 className="m-0 text-2xl font-bold text-[var(--ink-black)]">
          {STRINGS.settings.durationsHeading}
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <label htmlFor="setting-focus-minutes" className="block font-bold">
              {STRINGS.settings.focusMinutes}
            </label>
            <input
              id="setting-focus-minutes"
              type="number"
              min={1}
              max={120}
              value={focusMinutes}
              onChange={(e) =>
                handleNumberChange(setFocusMinutes, e.target.value)
              }
              className="sketch-input"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="setting-short-break-minutes"
              className="block font-bold"
            >
              {STRINGS.settings.shortBreakMinutes}
            </label>
            <input
              id="setting-short-break-minutes"
              type="number"
              min={1}
              max={60}
              value={shortBreakMinutes}
              onChange={(e) =>
                handleNumberChange(setShortBreakMinutes, e.target.value)
              }
              className="sketch-input"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="setting-long-break-minutes"
              className="block font-bold"
            >
              {STRINGS.settings.longBreakMinutes}
            </label>
            <input
              id="setting-long-break-minutes"
              type="number"
              min={1}
              max={90}
              value={longBreakMinutes}
              onChange={(e) =>
                handleNumberChange(setLongBreakMinutes, e.target.value)
              }
              className="sketch-input"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="setting-sessions-long-break"
              className="block font-bold"
            >
              {STRINGS.settings.sessionsBeforeLongBreak}
            </label>
            <input
              id="setting-sessions-long-break"
              type="number"
              min={1}
              max={12}
              value={sessionsBeforeLongBreak}
              onChange={(e) =>
                handleNumberChange(setSessionsBeforeLongBreak, e.target.value)
              }
              className="sketch-input"
            />
          </div>
        </div>
      </DoodleCard>

      {/* Detection sensitivity, Sound, Camera tracking */}
      <DoodleCard className="p-6 space-y-6">
        <h2 className="m-0 text-2xl font-bold text-[var(--ink-black)]">
          {STRINGS.settings.trackingHeading}
        </h2>

        <fieldset className="border-0 m-0 p-0 space-y-3">
          <legend className="font-bold text-lg p-0">
            {STRINGS.settings.sensitivityLabel}
          </legend>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {SENSITIVITY_LEVELS.map((level) => {
              const isSelected = sensitivity === level;
              const opt = STRINGS.settings.sensitivityOptions[level];
              return (
                <label
                  key={level}
                  className={`cursor-pointer p-3.5 rounded-lg border-2 flex flex-col gap-1 transition-colors ${
                    isSelected
                      ? 'border-[var(--pen-blue)] bg-[var(--paper-bg)]'
                      : 'border-[var(--paper-edge)] bg-[var(--paper-card)]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2 font-bold">
                    <input
                      type="radio"
                      name="sensitivity"
                      value={level}
                      checked={isSelected}
                      onChange={() => setSensitivity(level)}
                      className="accent-[var(--pen-blue)]"
                    />
                    <span>{opt.label}</span>
                  </span>
                  <span className="text-sm text-[var(--ink-muted)]">
                    {opt.hint}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        {/* Sound toggle + volume & preview controls */}
        <div className="space-y-4 pt-4 border-t-2 border-dashed border-[var(--paper-edge)]">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="m-0 font-bold text-lg">{STRINGS.settings.soundLabel}</p>
              <p className="m-0 text-base text-[var(--ink-muted)]">
                {STRINGS.settings.soundHint}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={soundEnabled}
              aria-label={STRINGS.settings.soundLabel}
              onClick={() => setSoundEnabled(!soundEnabled)}
              className={`btn doodle-box px-4 py-2 inline-flex items-center gap-2 font-bold ${
                soundEnabled
                  ? 'doodle-box--accent-green text-[var(--pen-green)]'
                  : 'text-[var(--ink-muted)]'
              }`}
            >
              {soundEnabled ? (
                <SoundOnIcon width={18} height={18} />
              ) : (
                <SoundOffIcon width={18} height={18} />
              )}
              <span>{soundEnabled ? STRINGS.settings.on : STRINGS.settings.off}</span>
            </button>
          </div>

          {soundEnabled && (
            <div className="pl-1 space-y-4">
              {/* Volume slider (unrotated) */}
              <div className="space-y-1.5 max-w-md">
                <div className="flex items-center justify-between text-base">
                  <label htmlFor="setting-sound-volume" className="font-bold">
                    {STRINGS.settings.soundVolumeLabel}
                  </label>
                  <span className="font-bold text-[var(--pen-blue)]">
                    {Math.round(soundVolume * 100)}%
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm text-[var(--ink-muted)]">
                    {STRINGS.settings.soundVolumeLow}
                  </span>
                  <input
                    id="setting-sound-volume"
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.05}
                    value={soundVolume}
                    onChange={(e) => setSoundVolume(Number(e.target.value))}
                    className="flex-1 accent-[var(--pen-blue)] cursor-pointer"
                  />
                  <span className="text-sm text-[var(--ink-muted)]">
                    {STRINGS.settings.soundVolumeHigh}
                  </span>
                </div>
              </div>

              {/* Preview sound cues */}
              <div className="space-y-2">
                <p className="m-0 text-sm font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                  {STRINGS.settings.soundPreviewHeading}
                </p>
                <div className="flex flex-wrap gap-2">
                  {SOUND_PREVIEW_KEYS.map((cue) => (
                    <DoodleButton
                      key={cue}
                      variant="secondary"
                      size="sm"
                      onClick={() => previewSoundCue(cue)}
                    >
                      <SoundOnIcon width={15} height={15} />
                      <span>{STRINGS.settings.soundPreviews[cue]}</span>
                    </DoodleButton>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Camera tracking toggle */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t-2 border-dashed border-[var(--paper-edge)]">
          <div>
            <p className="m-0 font-bold text-lg">
              {STRINGS.settings.cameraTrackingLabel}
            </p>
            <p className="m-0 text-base text-[var(--ink-muted)]">
              {STRINGS.settings.cameraTrackingHint}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={cameraTrackingEnabled}
            aria-label={STRINGS.settings.cameraTrackingLabel}
            onClick={() => setCameraTrackingEnabled(!cameraTrackingEnabled)}
            className={`btn doodle-box px-4 py-2 inline-flex items-center gap-2 font-bold ${
              cameraTrackingEnabled
                ? 'doodle-box--accent-green text-[var(--pen-green)]'
                : 'text-[var(--ink-muted)]'
            }`}
          >
            {cameraTrackingEnabled ? (
              <CameraOnIcon width={18} height={18} />
            ) : (
              <CameraOffIcon width={18} height={18} />
            )}
            <span>
              {cameraTrackingEnabled ? STRINGS.settings.on : STRINGS.settings.off}
            </span>
          </button>
        </div>
      </DoodleCard>
    </section>
  );
}
