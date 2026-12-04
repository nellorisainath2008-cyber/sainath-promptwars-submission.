import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { OverviewSection } from '../../../src/components/OverviewSection.tsx';
import {
  createMockWorkspace,
  mockCareers,
  mockDailyChallenge,
  mockOpportunities,
} from '../../helpers/fixtures.ts';

const authMock = {
  firebaseUser: null as Record<string, unknown> | null,
  signInWithGoogle: vi.fn(),
  apiFetch: vi.fn(),
};

vi.mock('../../../src/context/AuthContext.tsx', () => ({
  useAuth: () => authMock,
}));

describe('OverviewSection integration tests', () => {
  const onNavigate = vi.fn();
  const onOpenAgent = vi.fn();
  const onOpenVideo = vi.fn();
  const onOpenNotifications = vi.fn();
  const onEnableNotifications = vi.fn().mockResolvedValue(undefined);
  const onCompleteChallenge = vi.fn().mockResolvedValue(true);
  const onRefreshWorkspace = vi.fn().mockResolvedValue(undefined);

  beforeEach(() => {
    vi.clearAllMocks();
    authMock.firebaseUser = { uid: 'uid-test-student', email: 'alex.rivera@university.edu' };
  });

  it('renders KPIs, expands/collapses KPI inspector panels, toggles milestones, and updates application stages', async () => {
    const user = userEvent.setup();
    const workspace = createMockWorkspace();
    authMock.apiFetch.mockResolvedValue({ ok: true });

    render(
      <OverviewSection
        workspace={workspace}
        catalogCareers={mockCareers}
        catalogOpportunities={mockOpportunities}
        dailyChallenge={mockDailyChallenge}
        notificationsEnabled={false}
        onNavigate={onNavigate}
        onOpenAgent={onOpenAgent}
        onOpenVideo={onOpenVideo}
        onOpenNotifications={onOpenNotifications}
        onEnableNotifications={onEnableNotifications}
        onCompleteChallenge={onCompleteChallenge}
        onRefreshWorkspace={onRefreshWorkspace}
      />
    );

    expect(screen.getByText(/Welcome back, Alex/i)).toBeInTheDocument();
    expect(screen.getByText('50%')).toBeInTheDocument(); // 1/2 milestones completed

    // Expand Roadmap KPI & toggle second milestone
    await user.click(screen.getByRole('button', { name: /Roadmap Completion/i }));
    const toggleBtn = screen.getByRole('button', {
      name: /Toggle milestone Build Gemini function-calling workflow/i,
    });
    await user.click(toggleBtn);
    expect(authMock.apiFetch).toHaveBeenCalledWith(
      '/api/roadmaps/milestones/102',
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({ status: 'in_progress' }),
      })
    );
    expect(onRefreshWorkspace).toHaveBeenCalled();

    // Switch to Active Applications KPI and change application stage
    await user.click(screen.getByRole('button', { name: /Active Applications/i }));
    const stageSelect = await screen.findByDisplayValue('Saved');
    await user.selectOptions(stageSelect, 'interviewing');
    expect(authMock.apiFetch).toHaveBeenCalledWith(
      '/api/applications/301',
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({ stage: 'interviewing' }),
      })
    );

    // Journey stage card navigates to selected section
    await user.click(screen.getByRole('button', { name: /04.*Build & Showcase/i }));
    expect(onNavigate).toHaveBeenCalledWith('showcase');
  });

  it('runs weekly skill-gap check, dismisses alerts, submits daily challenge, and handles API errors', async () => {
    const user = userEvent.setup();
    const workspace = createMockWorkspace();

    authMock.apiFetch
      .mockResolvedValueOnce({
        matchedCareerTitle: 'Full-Stack AI Engineer',
        missingSkills: ['pgvector'],
      })
      .mockRejectedValueOnce(new Error('Alert service offline'));

    render(
      <OverviewSection
        workspace={workspace}
        catalogCareers={mockCareers}
        catalogOpportunities={mockOpportunities}
        dailyChallenge={mockDailyChallenge}
        notificationsEnabled={false}
        onNavigate={onNavigate}
        onOpenAgent={onOpenAgent}
        onOpenVideo={onOpenVideo}
        onOpenNotifications={onOpenNotifications}
        onEnableNotifications={onEnableNotifications}
        onCompleteChallenge={onCompleteChallenge}
        onRefreshWorkspace={onRefreshWorkspace}
      />
    );

    await user.click(screen.getByRole('button', { name: /Run Skill-Gap Check/i }));
    expect(
      await screen.findByText(/Checked against Full-Stack AI Engineer: 1 skill gaps logged/i)
    ).toBeInTheDocument();

    // Dismiss unread alert -> displays formatted error when API fails
    await user.click(screen.getByRole('button', { name: /Dismiss/i }));
    expect(await screen.findByText(/Alert service offline/i)).toBeInTheDocument();

    // Complete daily challenge form clears note only when callback succeeds
    const noteInput = screen.getByPlaceholderText(/Quick reflection or proof link/i);
    await user.type(noteInput, 'Implemented HNSW query');
    await user.click(screen.getByRole('button', { name: /Complete Challenge/i }));
    await waitFor(() => {
      expect(onCompleteChallenge).toHaveBeenCalledWith(601, 'Implemented HNSW query');
      expect(noteInput).toHaveValue('');
    });

    // Opt-in notifications
    await user.click(screen.getByRole('button', { name: /Allow Notifications/i }));
    expect(onEnableNotifications).toHaveBeenCalled();
  });

  it('shows signed-out guest experience and retains challenge note when completion fails', async () => {
    const user = userEvent.setup();
    authMock.firebaseUser = null;
    onCompleteChallenge.mockResolvedValueOnce(false);

    render(
      <OverviewSection
        workspace={null}
        catalogCareers={mockCareers}
        catalogOpportunities={mockOpportunities}
        dailyChallenge={mockDailyChallenge}
        notificationsEnabled={false}
        onNavigate={onNavigate}
        onOpenAgent={onOpenAgent}
        onOpenVideo={onOpenVideo}
        onOpenNotifications={onOpenNotifications}
        onEnableNotifications={onEnableNotifications}
        onCompleteChallenge={onCompleteChallenge}
        onRefreshWorkspace={onRefreshWorkspace}
      />
    );

    expect(
      screen.getByText(/Connect every stage of your student career/i)
    ).toBeInTheDocument();

    const noteInput = screen.getByPlaceholderText(/Quick reflection or proof link/i);
    await user.type(noteInput, 'Unsaved note');
    await user.click(screen.getByRole('button', { name: /Complete Challenge/i }));
    await waitFor(() => {
      expect(onCompleteChallenge).toHaveBeenCalledWith(601, 'Unsaved note');
    });
    expect(noteInput).toHaveValue('Unsaved note');
  });
});
