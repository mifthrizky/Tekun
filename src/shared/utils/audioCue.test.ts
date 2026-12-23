import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_SETTINGS,
  useSettingsStore,
} from '@/features/settings/settingsStore';
import {
  _resetAudioForTests,
  playResumeCue,
  playSessionCompleteCue,
  playSoftAlertCue,
  previewSoundCue,
} from '@/shared/utils/audioCue';

function createMockAudioContext() {
  const oscillators: Array<{
    type: OscillatorType;
    frequency: { setValueAtTime: ReturnType<typeof vi.fn> };
    start: ReturnType<typeof vi.fn>;
    stop: ReturnType<typeof vi.fn>;
    connect: ReturnType<typeof vi.fn>;
  }> = [];

  const gains: Array<{
    gain: {
      setValueAtTime: ReturnType<typeof vi.fn>;
      linearRampToValueAtTime: ReturnType<typeof vi.fn>;
      exponentialRampToValueAtTime: ReturnType<typeof vi.fn>;
    };
    connect: ReturnType<typeof vi.fn>;
  }> = [];

  let compressorCreated = false;

  class FakeAudioContext {
    currentTime = 1.0;
    state: AudioContextState = 'running';
    destination = {};
    resume = vi.fn().mockResolvedValue(undefined);

    createOscillator = vi.fn(() => {
      const osc = {
        type: 'sine' as OscillatorType,
        frequency: { setValueAtTime: vi.fn() },
        detune: { setValueAtTime: vi.fn() },
        start: vi.fn(),
        stop: vi.fn(),
        connect: vi.fn(),
      };
      oscillators.push(osc);
      return osc;
    });

    createGain = vi.fn(() => {
      const g = {
        gain: {
          setValueAtTime: vi.fn(),
          linearRampToValueAtTime: vi.fn(),
          exponentialRampToValueAtTime: vi.fn(),
        },
        connect: vi.fn(),
      };
      gains.push(g);
      return g;
    });

    createBiquadFilter = vi.fn(() => ({
      type: 'lowpass',
      frequency: { setValueAtTime: vi.fn() },
      Q: { setValueAtTime: vi.fn() },
      connect: vi.fn(),
    }));

    createDynamicsCompressor = vi.fn(() => {
      compressorCreated = true;
      return {
        threshold: { setValueAtTime: vi.fn() },
        knee: { setValueAtTime: vi.fn() },
        ratio: { setValueAtTime: vi.fn() },
        attack: { setValueAtTime: vi.fn() },
        release: { setValueAtTime: vi.fn() },
        connect: vi.fn(),
      };
    });

    createDelay = vi.fn(() => ({
      delayTime: { setValueAtTime: vi.fn() },
      connect: vi.fn(),
    }));
  }

  return {
    FakeAudioContext,
    oscillators,
    gains,
    wasCompressorCreated: () => compressorCreated,
  };
}

describe('audioCue corrective acoustic synth', () => {
  const originalAudioContext = window.AudioContext;

  beforeEach(() => {
    _resetAudioForTests();
    useSettingsStore.setState({
      ...DEFAULT_SETTINGS,
      soundEnabled: true,
      soundVolume: 0.75,
    });
  });

  afterEach(() => {
    Object.defineProperty(window, 'AudioContext', {
      value: originalAudioContext,
      configurable: true,
      writable: true,
    });
  });

  it('routes through a dynamics compressor, scales by soundVolume, and escalates note patterns', () => {
    const { FakeAudioContext, oscillators, gains, wasCompressorCreated } =
      createMockAudioContext();
    Object.defineProperty(window, 'AudioContext', {
      value: FakeAudioContext,
      configurable: true,
      writable: true,
    });

    // Level 0 phone_use: 3 notes x 3 oscillators (fundamental + 2 overtones) = 9
    previewSoundCue('phone_use', 0);
    expect(wasCompressorCreated()).toBe(true);
    expect(gains[1].gain.setValueAtTime).toHaveBeenCalledWith(0.75, 1.0);
    const level0Count = oscillators.length;
    expect(level0Count).toBe(9);

    // Level 2 phone_use: 4 insistent taps x 3 oscillators = 12 (more insistent than level 0)
    previewSoundCue('phone_use', 2);
    expect(oscillators.length - level0Count).toBe(12);

    // Level 0 vs Level 2 eyes_closed bell escalates from 2 rings to 4 rings
    const beforeEyes0 = oscillators.length;
    previewSoundCue('eyes_closed', 0);
    const eyes0Osc = oscillators.length - beforeEyes0;

    const beforeEyes2 = oscillators.length;
    previewSoundCue('eyes_closed', 2);
    const eyes2Osc = oscillators.length - beforeEyes2;
    expect(eyes2Osc).toBeGreaterThan(eyes0Osc);

    // Session complete & resume cues schedule cleanly
    const beforeComplete = oscillators.length;
    playSessionCompleteCue();
    expect(oscillators.length - beforeComplete).toBe(8);

    const beforeResume = oscillators.length;
    playResumeCue();
    expect(oscillators.length - beforeResume).toBe(4);
  });

  it('does not create any audio nodes when soundEnabled is false', () => {
    const { FakeAudioContext, oscillators } = createMockAudioContext();
    Object.defineProperty(window, 'AudioContext', {
      value: FakeAudioContext,
      configurable: true,
      writable: true,
    });

    useSettingsStore.setState({ soundEnabled: false });
    playSoftAlertCue('phone_use', 0);
    previewSoundCue('session_complete');
    expect(oscillators).toHaveLength(0);
  });

  it('no-ops gracefully when AudioContext is unavailable', () => {
    Object.defineProperty(window, 'AudioContext', {
      value: undefined,
      configurable: true,
      writable: true,
    });

    expect(() => playSoftAlertCue('looking_away', 1)).not.toThrow();
    expect(() => previewSoundCue('eyes_closed', 2)).not.toThrow();
  });
});
