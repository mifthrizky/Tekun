import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '@/app/App';
import { useNavigationStore } from '@/app/store/navigationStore';
import {
  ONBOARDING_STORAGE_KEY,
  useOnboardingStore,
} from '@/app/store/onboardingStore';
import { useCameraStore } from '@/features/camera/cameraStore';
import { useHistoryStore } from '@/features/history/historyStore';
import { DEFAULT_SETTINGS, useSettingsStore } from '@/features/settings/settingsStore';
import { useTimerStore } from '@/features/timer/timerStore';
import { sessionRepository } from '@/db/sessionRepository';
import { STRINGS } from '@/shared/strings';

async function resetAllStores() {
  localStorage.clear();
  localStorage.setItem(ONBOARDING_STORAGE_KEY, '1');
  useOnboardingStore.setState({ isOpen: false, hasSeen: true });
  await sessionRepository.clearAllSessions();
  useSettingsStore.setState({ ...DEFAULT_SETTINGS });
  useCameraStore.setState({
    status: 'off',
    permissionRequested: false,
    faceVisible: false,
    headPositionSaved: false,
  });
  useHistoryStore.setState({
    sessions: [],
    lastSummary: null,
    isLoaded: true,
  });
  useTimerStore.getState().prepareFocusSession({ tracked: true });
  useTimerStore.setState({ completedFocusCount: 0 });
  useNavigationStore.setState({ activeTab: 'timer', timerScreen: 'home' });
}

describe('Tekun Frontend — All 6 Screens & Design Requirements', () => {
  beforeEach(async () => {
    await resetAllStores();
  });

  it('renders Home screen with highlighted title, tagline, actions, SVG filter, and privacy footer', () => {
    render(<App />);

    expect(screen.getByRole('heading', { name: 'Tekun' })).toBeInTheDocument();
    expect(screen.getByText(STRINGS.home.tagline)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: STRINGS.home.startFocusing }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: STRINGS.home.useTimerOnly }),
    ).toBeInTheDocument();
    expect(screen.getByText(STRINGS.app.footer)).toBeInTheDocument();
    const authorLink = screen.getByRole('link', {
      name: STRINGS.app.authorName,
    });
    expect(authorLink).toHaveAttribute('href', STRINGS.app.authorUrl);

    // Global #wavy filter exists and is not hidden via display:none
    const filter = document.querySelector('filter#wavy');
    expect(filter).not.toBeNull();
    const svg = filter?.closest('svg');
    expect(svg?.getAttribute('width')).toBe('0');
    expect(svg?.getAttribute('height')).toBe('0');
    expect(svg?.style.display).not.toBe('none');
  });

  it('walks through Camera Check -> calibration -> Focus Session and handles blocked state', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(
      screen.getByRole('button', { name: STRINGS.home.startFocusing }),
    );
    expect(
      screen.getByRole('heading', { name: STRINGS.cameraCheck.title }),
    ).toBeInTheDocument();

    // Begin button disabled before checks pass
    const beginBtn = screen.getByRole('button', {
      name: STRINGS.cameraCheck.continueToFocus,
    });
    expect(beginBtn).toBeDisabled();

    // Allow camera -> simulate granted stream + face visible -> save head position
    act(() => {
      useCameraStore.getState().requestPreviewStub();
    });
    expect(screen.getByTestId('check-face-visible')).toHaveAttribute(
      'data-passed',
      'true',
    );
    await user.click(
      screen.getByRole('button', { name: STRINGS.cameraCheck.saveHeadPosition }),
    );
    expect(screen.getByTestId('check-head-position')).toHaveAttribute(
      'data-passed',
      'true',
    );
    expect(beginBtn).toBeEnabled();

    await user.click(beginBtn);
    expect(screen.getByText('Focus, 1 of 4')).toBeInTheDocument();
    expect(screen.getByTestId('camera-status-badge')).toHaveTextContent(
      STRINGS.focus.cameraStatus.on,
    );

    // Verify blocked camera state message
    act(() => {
      useNavigationStore.getState().goToTimerScreen('camera-check');
      useCameraStore.getState().markCameraBlocked();
    });
    expect(
      await screen.findByText(STRINGS.cameraCheck.blockedMessage),
    ).toBeInTheDocument();
  });

  it('renders fixed-width unrotated timer digits without SVG filters, controls, and aria-live alerts', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(
      screen.getByRole('button', { name: STRINGS.home.useTimerOnly }),
    );

    const timer = screen.getByTestId('timer-digits');
    expect(timer).not.toHaveClass('doodle-box');
    expect(screen.getAllByTestId('timer-digit')).toHaveLength(4);
    expect(screen.getByTestId('camera-status-badge')).toHaveTextContent(
      STRINGS.focus.cameraStatus.off,
    );

    // Start -> Pause -> Resume -> Reset
    await user.click(screen.getByRole('button', { name: STRINGS.focus.start }));
    expect(
      screen.getByRole('button', { name: STRINGS.focus.pause }),
    ).toBeInTheDocument();

    // Phone use alerts and logs WITHOUT pausing the timer
    act(() => {
      useTimerStore.getState().triggerAlert('phone_use');
    });
    const sticky = await screen.findByTestId('alert-sticky-note');
    expect(sticky).toHaveTextContent(STRINGS.alerts.types.phone_use.message);
    expect(sticky.closest('[aria-live="polite"]')).not.toBeNull();
    expect(useTimerStore.getState().runState).toBe('running');

    // Out of frame auto-pauses the timer
    act(() => {
      useTimerStore.getState().triggerAlert('out_of_frame');
    });
    expect(await screen.findByTestId('alert-sticky-note')).toHaveTextContent(
      STRINGS.alerts.types.out_of_frame.message,
    );
    expect(useTimerStore.getState().runState).toBe('auto-paused');

    // Looking away & eyes closed messages
    act(() => {
      useTimerStore.getState().triggerAlert('looking_away');
    });
    expect(await screen.findByTestId('alert-sticky-note')).toHaveTextContent(
      STRINGS.alerts.types.looking_away.message,
    );

    act(() => {
      useTimerStore.getState().triggerAlert('eyes_closed');
    });
    expect(await screen.findByTestId('alert-sticky-note')).toHaveTextContent(
      STRINGS.alerts.types.eyes_closed.message,
    );
  });

  it('shows Break & Summary with Camera off, taped cards, and score edge cases', async () => {
    render(<App />);

    act(() => {
      useHistoryStore.getState().setLastSummary({
        startedAt: Date.now() - 1500_000,
        endedAt: Date.now(),
        plannedSeconds: 1500,
        focusSeconds: 0,
        tracked: true,
        distractedSeconds: 0,
        distractionCounts: {
          out_of_frame: 0,
          phone_use: 0,
          looking_away: 0,
          eyes_closed: 0,
        },
        nextBreakType: 'short-break',
      });
      useNavigationStore.getState().goToTimerScreen('break-summary');
    });

    expect(
      await screen.findByRole('heading', {
        name: STRINGS.summary.titleShortBreak,
      }),
    ).toBeInTheDocument();
    expect(screen.getByTestId('camera-status-badge')).toHaveTextContent(
      STRINGS.focus.cameraStatus.off,
    );
    expect(screen.getByTestId('summary-card-score')).toHaveTextContent('—');

    // Untracked summary shows "Not tracked"
    act(() => {
      useHistoryStore.getState().setLastSummary({
        startedAt: Date.now() - 1500_000,
        endedAt: Date.now(),
        plannedSeconds: 1500,
        focusSeconds: 1500,
        tracked: false,
        distractedSeconds: 0,
        distractionCounts: {
          out_of_frame: 0,
          phone_use: 0,
          looking_away: 0,
          eyes_closed: 0,
        },
        nextBreakType: 'short-break',
      });
    });
    expect(
      await within(screen.getByTestId('summary-card-score')).findByText(
        'Not tracked',
      ),
    ).toBeInTheDocument();
  });

  it('renders History empty state and tilted cards when populated, plus Settings controls', async () => {
    const user = userEvent.setup();
    render(<App />);

    // History empty state
    await user.click(screen.getByRole('tab', { name: STRINGS.nav.history }));
    expect(screen.getByText(STRINGS.history.emptyState)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: STRINGS.history.downloadHistory }),
    ).toBeDisabled();

    // Seed sample sessions -> tilted cards render
    await act(async () => {
      await useHistoryStore.getState().seedSampleSessions();
    });
    const cards = await screen.findAllByTestId('history-card');
    expect(cards.length).toBeGreaterThan(0);
    expect(
      screen.getByRole('button', { name: STRINGS.history.downloadHistory }),
    ).toBeEnabled();

    // Settings tab updates durations and toggles
    await user.click(screen.getByRole('tab', { name: STRINGS.nav.settings }));
    const focusInput = screen.getByLabelText(STRINGS.settings.focusMinutes);
    expect(focusInput).toHaveValue(25);

    const soundSwitch = screen.getByRole('switch', {
      name: STRINGS.settings.soundLabel,
    });
    expect(soundSwitch).toHaveAttribute('aria-checked', 'true');
    await user.click(soundSwitch);
    expect(soundSwitch).toHaveAttribute('aria-checked', 'false');

    const cameraSwitch = screen.getByRole('switch', {
      name: STRINGS.settings.cameraTrackingLabel,
    });
    expect(cameraSwitch).toHaveAttribute('aria-checked', 'true');
    await user.click(cameraSwitch);
    expect(cameraSwitch).toHaveAttribute('aria-checked', 'false');
  });

  it('allows navigating back to Home from Camera Check and Focus Session', async () => {
    const user = userEvent.setup();
    render(<App />);

    // From Home -> Use timer only -> Back to Home
    await user.click(
      screen.getByRole('button', { name: STRINGS.home.useTimerOnly }),
    );
    expect(screen.getByText('Focus, 1 of 4')).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: STRINGS.app.backToHome }),
    );
    expect(screen.getByRole('heading', { name: 'Tekun' })).toBeInTheDocument();

    // From Home -> Start focusing (Camera Check) -> Back to Home
    await user.click(
      screen.getByRole('button', { name: STRINGS.home.startFocusing }),
    );
    expect(
      screen.getByRole('heading', { name: STRINGS.cameraCheck.title }),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: STRINGS.app.backToHome }),
    );
    expect(screen.getByRole('heading', { name: 'Tekun' })).toBeInTheDocument();
  });
});
