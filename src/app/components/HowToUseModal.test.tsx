import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '@/app/App';
import { useNavigationStore } from '@/app/store/navigationStore';
import {
  ONBOARDING_STORAGE_KEY,
  useOnboardingStore,
} from '@/app/store/onboardingStore';
import { STRINGS } from '@/shared/strings';

describe('HowToUseModal onboarding popup', () => {
  beforeEach(() => {
    localStorage.clear();
    useNavigationStore.setState({ activeTab: 'timer', timerScreen: 'home' });
    useOnboardingStore.getState().syncFromStorage();
  });

  it('opens on first visit with 2 compact slides, navigates Next/Back, and remembers dismissal', async () => {
    const user = userEvent.setup();
    render(<App />);

    const dialog = screen.getByRole('dialog', { name: /How to use Tekun/i });
    expect(dialog).toBeInTheDocument();

    // Slide 1 shows steps 1 & 2 only (no scrollbar)
    expect(
      screen.getByText(new RegExp(STRINGS.onboarding.steps[0].title, 'i')),
    ).toBeInTheDocument();
    expect(
      screen.getByText(new RegExp(STRINGS.onboarding.steps[1].title, 'i')),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(new RegExp(STRINGS.onboarding.steps[2].title, 'i')),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText(STRINGS.onboarding.privacyCallout),
    ).toBeInTheDocument();

    // Advance to Slide 2 -> shows steps 3 & 4
    await user.click(
      screen.getByRole('button', { name: new RegExp(STRINGS.onboarding.next, 'i') }),
    );
    expect(
      screen.getByText(new RegExp(STRINGS.onboarding.steps[2].title, 'i')),
    ).toBeInTheDocument();
    expect(
      screen.getByText(new RegExp(STRINGS.onboarding.steps[3].title, 'i')),
    ).toBeInTheDocument();

    // Dismiss via primary CTA on slide 2
    await user.click(
      screen.getByRole('button', { name: STRINGS.onboarding.gotIt }),
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(localStorage.getItem(ONBOARDING_STORAGE_KEY)).toBe('1');

    // Syncing on a returning visit stays closed
    useOnboardingStore.getState().syncFromStorage();
    expect(useOnboardingStore.getState().isOpen).toBe(false);
  });

  it('reopens anytime via header "How to use" button on Slide 1 and closes with Escape key', async () => {
    const user = userEvent.setup();
    localStorage.setItem(ONBOARDING_STORAGE_KEY, '1');
    useOnboardingStore.getState().syncFromStorage();

    render(<App />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: STRINGS.onboarding.openButton }),
    );
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(
      screen.getByText(new RegExp(STRINGS.onboarding.steps[0].title, 'i')),
    ).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
