import { useSettingsStore } from '@/features/settings/settingsStore';
import type { DistractionType } from '@/shared/types';

export type PreviewableSoundCue = DistractionType | 'session_complete';
export type EscalationLevel = 0 | 1 | 2;

type AudioContextCtor = typeof AudioContext;

interface MasterBus {
  ctx: AudioContext;
  input: GainNode;
  masterGain: GainNode;
}

const ALERT_COOLDOWN_MS = 700;

let sharedBus: MasterBus | null = null;
let lastAlertPlayedAtMs = 0;

function getAudioContextCtor(): AudioContextCtor | null {
  if (typeof window === 'undefined') return null;
  return (
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: AudioContextCtor })
      .webkitAudioContext ??
    null
  );
}

function ensureMasterBus(): MasterBus | null {
  const Ctor = getAudioContextCtor();
  if (!Ctor) return null;

  if (!sharedBus) {
    const ctx = new Ctor();
    const input = ctx.createGain();

    // Wider cutoff (4200 Hz) keeps percussive attacks and bells crisp and clear
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(4200, ctx.currentTime);
    filter.Q.setValueAtTime(0.65, ctx.currentTime);

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.7, ctx.currentTime);

    // Soft studio limiter prevents clipping even at full volume + escalation
    let finalOut: AudioNode = masterGain;
    if (typeof ctx.createDynamicsCompressor === 'function') {
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.setValueAtTime(-16, ctx.currentTime);
      comp.knee.setValueAtTime(12, ctx.currentTime);
      comp.ratio.setValueAtTime(6, ctx.currentTime);
      comp.attack.setValueAtTime(0.004, ctx.currentTime);
      comp.release.setValueAtTime(0.15, ctx.currentTime);
      masterGain.connect(comp);
      comp.connect(ctx.destination);
      finalOut = comp;
    } else {
      masterGain.connect(ctx.destination);
    }

    // Dry punchy path
    input.connect(filter);
    filter.connect(masterGain);

    // Subtle short room tail for acoustic naturalness
    if (typeof ctx.createDelay === 'function') {
      const delay = ctx.createDelay(0.5);
      delay.delayTime.setValueAtTime(0.09, ctx.currentTime);
      const wetGain = ctx.createGain();
      wetGain.gain.setValueAtTime(0.12, ctx.currentTime);
      filter.connect(delay);
      delay.connect(wetGain);
      wetGain.connect(masterGain);
    }

    void finalOut;
    sharedBus = { ctx, input, masterGain };
  }

  if (sharedBus.ctx.state === 'suspended') {
    void sharedBus.ctx.resume().catch(() => {});
  }

  const volume = useSettingsStore.getState().soundVolume;
  const clampedVol = Math.max(
    0.1,
    Math.min(1, Number.isFinite(volume) ? volume : 0.7),
  );
  sharedBus.masterGain.gain.setValueAtTime(clampedVol, sharedBus.ctx.currentTime);

  return sharedBus;
}

interface VoiceNote {
  freq: number;
  offsetSec: number;
  attackSec: number;
  decaySec: number;
  gain: number;
  waveform: OscillatorType;
  /** Optional overtone ratios + relative gains for crisp acoustic timbre. */
  overtones?: Array<{ ratio: number; gain: number }>;
  detuneCents?: number;
}

function scheduleNote(bus: MasterBus, note: VoiceNote): void {
  const { ctx, input } = bus;
  const startAt = ctx.currentTime + note.offsetSec;
  const stopAt = startAt + note.attackSec + note.decaySec + 0.03;

  const osc = ctx.createOscillator();
  const env = ctx.createGain();

  osc.type = note.waveform;
  osc.frequency.setValueAtTime(note.freq, startAt);
  if (note.detuneCents && osc.detune) {
    osc.detune.setValueAtTime(note.detuneCents, startAt);
  }

  env.gain.setValueAtTime(0.0001, startAt);
  env.gain.linearRampToValueAtTime(note.gain, startAt + note.attackSec);
  env.gain.exponentialRampToValueAtTime(
    0.0001,
    startAt + note.attackSec + note.decaySec,
  );

  osc.connect(env);
  env.connect(input);
  osc.start(startAt);
  osc.stop(stopAt);

  if (note.overtones) {
    for (const ot of note.overtones) {
      const overOsc = ctx.createOscillator();
      const overEnv = ctx.createGain();
      overOsc.type = 'sine';
      overOsc.frequency.setValueAtTime(note.freq * ot.ratio, startAt);

      overEnv.gain.setValueAtTime(0.0001, startAt);
      overEnv.gain.linearRampToValueAtTime(
        note.gain * ot.gain,
        startAt + note.attackSec,
      );
      overEnv.gain.exponentialRampToValueAtTime(
        0.0001,
        startAt + note.attackSec + note.decaySec * 0.52,
      );

      overOsc.connect(overEnv);
      overEnv.connect(input);
      overOsc.start(startAt);
      overOsc.stop(stopAt);
    }
  }
}

function renderCue(
  bus: MasterBus,
  cue: PreviewableSoundCue | 'resume',
  level: EscalationLevel = 0,
): void {
  switch (cue) {
    case 'phone_use': {
      // Crisp corrective marimba/woodblock "nope, put it down" motif
      if (level === 0) {
        // F5 -> E5 -> C5 descending alert
        const notes = [
          { freq: 698.46, offset: 0, decay: 0.12, gain: 0.3 },
          { freq: 659.25, offset: 0.11, decay: 0.12, gain: 0.29 },
          { freq: 523.25, offset: 0.22, decay: 0.2, gain: 0.31 },
        ];
        for (const n of notes) {
          scheduleNote(bus, {
            freq: n.freq,
            offsetSec: n.offset,
            attackSec: 0.005,
            decaySec: n.decay,
            gain: n.gain,
            waveform: 'triangle',
            overtones: [
              { ratio: 2.0, gain: 0.32 },
              { ratio: 3.0, gain: 0.12 },
            ],
          });
        }
      } else if (level === 1) {
        // Faster, firmer F5 -> E5 -> C5
        const notes = [
          { freq: 698.46, offset: 0, decay: 0.11, gain: 0.34 },
          { freq: 659.25, offset: 0.095, decay: 0.11, gain: 0.34 },
          { freq: 523.25, offset: 0.19, decay: 0.2, gain: 0.36 },
        ];
        for (const n of notes) {
          scheduleNote(bus, {
            freq: n.freq,
            offsetSec: n.offset,
            attackSec: 0.004,
            decaySec: n.decay,
            gain: n.gain,
            waveform: 'triangle',
            overtones: [
              { ratio: 2.0, gain: 0.38 },
              { ratio: 3.0, gain: 0.16 },
            ],
          });
        }
      } else {
        // Level 2: insistent rhythmic 4-tap warning (F5 -> C5 -> F5 -> C5)
        const notes = [
          { freq: 698.46, offset: 0, gain: 0.36 },
          { freq: 523.25, offset: 0.1, gain: 0.35 },
          { freq: 698.46, offset: 0.22, gain: 0.38 },
          { freq: 523.25, offset: 0.32, gain: 0.38 },
        ];
        for (const n of notes) {
          scheduleNote(bus, {
            freq: n.freq,
            offsetSec: n.offset,
            attackSec: 0.004,
            decaySec: 0.13,
            gain: n.gain,
            waveform: 'triangle',
            overtones: [
              { ratio: 2.0, gain: 0.4 },
              { ratio: 3.0, gain: 0.18 },
            ],
          });
        }
      }
      break;
    }

    case 'eyes_closed': {
      // Bright wake-up desk bell with authentic metallic bell partials
      const bellPartials = [
        { ratio: 2.0, gain: 0.28 },
        { ratio: 2.756, gain: 0.2 },
      ];
      if (level === 0) {
        scheduleNote(bus, {
          freq: 880.0,
          offsetSec: 0,
          attackSec: 0.006,
          decaySec: 0.34,
          gain: 0.28,
          waveform: 'sine',
          overtones: bellPartials,
        });
        scheduleNote(bus, {
          freq: 1318.51,
          offsetSec: 0.15,
          attackSec: 0.006,
          decaySec: 0.42,
          gain: 0.28,
          waveform: 'sine',
          overtones: bellPartials,
        });
      } else if (level === 1) {
        const seq = [
          { freq: 880.0, offset: 0 },
          { freq: 1318.51, offset: 0.13 },
          { freq: 880.0, offset: 0.26 },
        ];
        for (const n of seq) {
          scheduleNote(bus, {
            freq: n.freq,
            offsetSec: n.offset,
            attackSec: 0.005,
            decaySec: 0.34,
            gain: 0.32,
            waveform: 'sine',
            overtones: bellPartials,
          });
        }
      } else {
        const seq = [
          { freq: 880.0, offset: 0 },
          { freq: 1318.51, offset: 0.12 },
          { freq: 880.0, offset: 0.24 },
          { freq: 1318.51, offset: 0.36 },
        ];
        for (const n of seq) {
          scheduleNote(bus, {
            freq: n.freq,
            offsetSec: n.offset,
            attackSec: 0.005,
            decaySec: 0.36,
            gain: 0.35,
            waveform: 'sine',
            overtones: bellPartials,
          });
        }
      }
      break;
    }

    case 'looking_away': {
      // Clear, noticeable attention knock ("hey, back to your desk")
      const overtones = [{ ratio: 2.0, gain: 0.25 }];
      if (level === 0) {
        scheduleNote(bus, {
          freq: 659.25,
          offsetSec: 0,
          attackSec: 0.006,
          decaySec: 0.16,
          gain: 0.24,
          waveform: 'triangle',
          overtones,
        });
        scheduleNote(bus, {
          freq: 587.33,
          offsetSec: 0.14,
          attackSec: 0.006,
          decaySec: 0.22,
          gain: 0.24,
          waveform: 'triangle',
          overtones,
        });
      } else if (level === 1) {
        scheduleNote(bus, {
          freq: 698.46,
          offsetSec: 0,
          attackSec: 0.005,
          decaySec: 0.16,
          gain: 0.28,
          waveform: 'triangle',
          overtones,
        });
        scheduleNote(bus, {
          freq: 587.33,
          offsetSec: 0.13,
          attackSec: 0.005,
          decaySec: 0.22,
          gain: 0.28,
          waveform: 'triangle',
          overtones,
        });
      } else {
        const seq = [
          { freq: 698.46, offset: 0 },
          { freq: 659.25, offset: 0.11 },
          { freq: 587.33, offset: 0.22 },
        ];
        for (const n of seq) {
          scheduleNote(bus, {
            freq: n.freq,
            offsetSec: n.offset,
            attackSec: 0.005,
            decaySec: 0.18,
            gain: 0.31,
            waveform: 'triangle',
            overtones,
          });
        }
      }
      break;
    }

    case 'out_of_frame': {
      // Unmistakable 3-note descending "paused" cadence (G4 -> E4 -> C4)
      const seq = [
        { freq: 392.0, offset: 0, decay: 0.2 },
        { freq: 329.63, offset: 0.14, decay: 0.2 },
        { freq: 261.63, offset: 0.28, decay: 0.36 },
      ];
      for (const n of seq) {
        scheduleNote(bus, {
          freq: n.freq,
          offsetSec: n.offset,
          attackSec: 0.01,
          decaySec: n.decay,
          gain: 0.26,
          waveform: 'triangle',
          overtones: [{ ratio: 2.0, gain: 0.22 }],
        });
      }
      break;
    }

    case 'session_complete': {
      // Joyful, crisp ascending study-bell chord (C5 -> E5 -> G5 -> C6)
      const chord = [
        { freq: 523.25, offset: 0, decay: 0.65, gain: 0.24 },
        { freq: 659.25, offset: 0.1, decay: 0.72, gain: 0.24 },
        { freq: 783.99, offset: 0.2, decay: 0.82, gain: 0.24 },
        { freq: 1046.5, offset: 0.31, decay: 0.95, gain: 0.22 },
      ];
      for (const n of chord) {
        scheduleNote(bus, {
          freq: n.freq,
          offsetSec: n.offset,
          attackSec: 0.01,
          decaySec: n.decay,
          gain: n.gain,
          waveform: 'triangle',
          overtones: [{ ratio: 2.0, gain: 0.22 }],
        });
      }
      break;
    }

    case 'resume': {
      // Clear upward confirmation fifth (C5 -> G5) when returning to desk
      scheduleNote(bus, {
        freq: 523.25,
        offsetSec: 0,
        attackSec: 0.008,
        decaySec: 0.16,
        gain: 0.19,
        waveform: 'sine',
        overtones: [{ ratio: 2.0, gain: 0.18 }],
      });
      scheduleNote(bus, {
        freq: 783.99,
        offsetSec: 0.11,
        attackSec: 0.008,
        decaySec: 0.26,
        gain: 0.21,
        waveform: 'sine',
        overtones: [{ ratio: 2.0, gain: 0.18 }],
      });
      break;
    }
  }
}

/**
 * Unlocks the browser AudioContext on a direct user gesture (Start / Preview)
 * so Chrome's autoplay policy never drops the first camera-triggered chime.
 */
export function unlockAudioContext(): void {
  try {
    ensureMasterBus();
  } catch {
    // Ignore audio device restrictions gracefully
  }
}

export function playSoftAlertCue(
  type: DistractionType,
  level: EscalationLevel = 0,
  options: { bypassCooldown?: boolean } = {},
): void {
  if (!useSettingsStore.getState().soundEnabled) return;

  const now = Date.now();
  if (!options.bypassCooldown && now - lastAlertPlayedAtMs < ALERT_COOLDOWN_MS) {
    return;
  }
  lastAlertPlayedAtMs = now;

  try {
    const bus = ensureMasterBus();
    if (!bus) return;
    renderCue(bus, type, level);
  } catch {
    // Ignore autoplay/device audio restrictions gracefully
  }
}

export function playSessionCompleteCue(): void {
  if (!useSettingsStore.getState().soundEnabled) return;
  try {
    const bus = ensureMasterBus();
    if (!bus) return;
    renderCue(bus, 'session_complete', 0);
  } catch {
    // Ignore autoplay/device audio restrictions gracefully
  }
}

export function playResumeCue(): void {
  if (!useSettingsStore.getState().soundEnabled) return;
  try {
    const bus = ensureMasterBus();
    if (!bus) return;
    renderCue(bus, 'resume', 0);
  } catch {
    // Ignore autoplay/device audio restrictions gracefully
  }
}

/**
 * Plays a cue directly from Settings preview buttons (bypasses cooldown).
 */
export function previewSoundCue(
  cue: PreviewableSoundCue,
  level: EscalationLevel = 0,
): void {
  if (!useSettingsStore.getState().soundEnabled) return;
  try {
    const bus = ensureMasterBus();
    if (!bus) return;
    renderCue(bus, cue, level);
  } catch {
    // Ignore audio restrictions gracefully
  }
}

/** Test-only helper to clear shared audio state between unit tests. */
export function _resetAudioForTests(): void {
  sharedBus = null;
  lastAlertPlayedAtMs = 0;
}
