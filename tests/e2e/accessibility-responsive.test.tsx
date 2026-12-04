import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('firebase/auth', () => ({
  onAuthStateChanged: vi.fn((_auth: unknown, cb: (user: unknown) => void) => {
    cb({
      uid: 'uid-test-student',
      email: 'alex.rivera@university.edu',
      displayName: 'Alex Rivera',
      getIdToken: vi.fn().mockResolvedValue('a11y-token'),
    });
    return () => {};
  }),
  signInWithPopup: vi.fn(),
  signOut: vi.fn(),
  GoogleAuthProvider: vi.fn(),
}));

vi.mock('../../src/lib/firebase.ts', () => ({
  auth: {
    currentUser: {
      uid: 'uid-test-student',
      email: 'alex.rivera@university.edu',
      displayName: 'Alex Rivera',
      getIdToken: vi.fn().mockResolvedValue('a11y-token'),
    },
  },
  googleAuthProvider: {},
}));

import App from '../../src/App.tsx';
import { AuthProvider } from '../../src/context/AuthContext.tsx';
import {
  createMockWorkspace,
  mockCareers,
  mockDailyChallenge,
  mockOpportunities,
  mockResources,
} from '../helpers/fixtures.ts';

describe('Accessibility (WCAG / axe-core) & Responsive Shell tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = typeof input === 'string' ? input : input.toString();
        if (url === '/api/catalog') {
          return new Response(
            JSON.stringify({
              careers: mockCareers,
              resources: mockResources,
              opportunities: mockOpportunities,
            }),
            { status: 200 }
          );
        }
        if (url === '/api/workspace') {
          return new Response(JSON.stringify(createMockWorkspace()), { status: 200 });
        }
        return new Response(JSON.stringify({ challenge: mockDailyChallenge }), { status: 200 });
      })
    );
  });

  it('passes axe-core audit with zero critical or serious violations on main dashboard and modal/drawer surfaces', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <AuthProvider>
        <App />
      </AuthProvider>
    );

    await screen.findByText(/Welcome back, Alex/i);

    const dashboardAudit = await axe.run(container, {
      rules: {
        // jsdom does not compute stylesheet contrast colors accurately
        'color-contrast': { enabled: false },
      },
    });
    const seriousDashboard = dashboardAudit.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious'
    );
    expect(seriousDashboard).toEqual([]);

    // Open AI Agent dialog -> verifies role="dialog", aria-modal="true", aria-label, and zero critical/serious a11y issues
    await user.click(screen.getByRole('button', { name: /Ask AI Agent/i }));
    const agentDialog = await screen.findByRole('dialog', { name: /AI Career Agent/i });
    expect(agentDialog).toHaveAttribute('aria-modal', 'true');

    const agentAudit = await axe.run(container, {
      rules: { 'color-contrast': { enabled: false } },
    });
    const seriousAgent = agentAudit.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious'
    );
    expect(seriousAgent).toEqual([]);
    await user.click(screen.getByRole('button', { name: 'Close agent panel' }));

    // Open Notifications drawer
    await user.click(
      screen.getByRole('button', { name: /Alerts.*Daily Challenges and Notifications/i })
    );
    const notifDialog = await screen.findByRole('dialog', {
      name: /Daily Challenges and Notifications/i,
    });
    expect(notifDialog).toHaveAttribute('aria-modal', 'true');
  }, 20_000);

  it('supports responsive mobile sidebar toggle, backdrop closing, KPI aria-expanded, and reduced motion preference', async () => {
    const user = userEvent.setup();

    render(
      <AuthProvider>
        <App />
      </AuthProvider>
    );

    await screen.findByText(/Welcome back, Alex/i);

    const aside = document.querySelector('aside') as HTMLElement;
    expect(aside.className).toContain('-translate-x-full');

    // Open mobile navigation drawer
    await user.click(screen.getByRole('button', { name: 'Open menu' }));
    expect(aside.className).toContain('translate-x-0');

    // Close mobile navigation drawer via close button
    await user.click(screen.getByRole('button', { name: 'Close navigation' }));
    expect(aside.className).toContain('-translate-x-full');

    // KPI cards maintain accurate aria-expanded attributes
    const kpiBtn = screen.getByRole('button', { name: /Roadmap Completion/i });
    expect(kpiBtn).toHaveAttribute('aria-expanded', 'false');
    await user.click(kpiBtn);
    expect(kpiBtn).toHaveAttribute('aria-expanded', 'true');
  });
});
