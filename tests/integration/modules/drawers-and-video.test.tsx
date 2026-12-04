import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AgentDrawer } from '../../../src/components/AgentDrawer.tsx';
import { AppVideoModal } from '../../../src/components/AppVideoModal.tsx';
import { NotificationsDrawer } from '../../../src/components/NotificationsDrawer.tsx';
import {
  mockAlerts,
  mockDailyChallenge,
  mockProfile,
} from '../../helpers/fixtures.ts';

const authMock = {
  firebaseUser: { uid: 'uid-test-student' } as Record<string, unknown> | null,
  signInWithGoogle: vi.fn(),
  apiFetch: vi.fn(),
};

vi.mock('../../../src/context/AuthContext.tsx', () => ({
  useAuth: () => authMock,
}));

describe('AgentDrawer, NotificationsDrawer, and AppVideoModal integration tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authMock.firebaseUser = { uid: 'uid-test-student' };
  });

  describe('AgentDrawer (AI Career Assistant)', () => {
    it('shows sign-in CTA for signed-out guests', async () => {
      const user = userEvent.setup();
      authMock.firebaseUser = null;

      render(
        <AgentDrawer
          open
          onClose={vi.fn()}
          messages={[]}
          onRefreshWorkspace={vi.fn().mockResolvedValue(undefined)}
          onNavigate={vi.fn()}
        />
      );

      expect(
        screen.getByText(/Sign in to activate your Career Agent/i)
      ).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Sign in with Google' }));
      expect(authMock.signInWithGoogle).toHaveBeenCalled();
    });

    it('runs quick prompts, renders tool action links, supports Enter/Shift+Enter & history clearing, and shows API errors', async () => {
      const user = userEvent.setup();
      const onRefreshWorkspace = vi.fn().mockResolvedValue(undefined);
      const onNavigate = vi.fn();
      const onClose = vi.fn();

      authMock.apiFetch
        .mockResolvedValueOnce({
          assistantMessage: {
            id: 2,
            role: 'assistant',
            content: 'I created your 12-week AI Systems Engineer roadmap.',
            toolCalls: [{ name: 'create_roadmap', summary: '8 milestones saved' }],
            createdAt: new Date().toISOString(),
          },
          refreshSlices: ['roadmap'],
        })
        .mockRejectedValueOnce(new Error('Gemini rate limit 429'))
        .mockResolvedValueOnce({ ok: true });

      render(
        <AgentDrawer
          open
          onClose={onClose}
          messages={[]}
          onRefreshWorkspace={onRefreshWorkspace}
          onNavigate={onNavigate}
        />
      );

      // Click quick prompt -> invokes /api/agent/chat and shows View Roadmap link
      await user.click(
        screen.getByRole('button', {
          name: /Create a 12-week roadmap for AI Systems Engineer/i,
        })
      );

      expect(
        await screen.findByText(/I created your 12-week AI Systems Engineer roadmap/i)
      ).toBeInTheDocument();
      expect(screen.getByText('Created Career Roadmap')).toBeInTheDocument();
      expect(onRefreshWorkspace).toHaveBeenCalled();

      // Tool action link navigates to roadmap and closes drawer
      await user.click(screen.getByRole('button', { name: 'View Roadmap' }));
      expect(onNavigate).toHaveBeenCalledWith('roadmap');
      expect(onClose).toHaveBeenCalled();

      // Typing message & hitting Enter submits; handles 429 error gracefully
      const textarea = screen.getByPlaceholderText(/Ask your Career Agent/i);
      await user.type(textarea, 'Find remote jobs{Enter}');
      expect(await screen.findByText(/Gemini rate limit 429/i)).toBeInTheDocument();

      // Clear conversation button
      await user.click(screen.getByRole('button', { name: 'Clear conversation' }));
      await waitFor(() => {
        expect(authMock.apiFetch).toHaveBeenCalledWith('/api/agent/history', {
          method: 'DELETE',
        });
      });
    });
  });

  describe('NotificationsDrawer', () => {
    it('manages notification opt-in, schedule change, challenge completion/swap, and alert dismissal', async () => {
      const user = userEvent.setup();
      const onEnableNotifications = vi.fn().mockResolvedValue(undefined);
      const onDisableNotifications = vi.fn().mockResolvedValue(undefined);
      const onChangeReminderTime = vi.fn().mockResolvedValue(undefined);
      const onSendTestNotification = vi.fn();
      const onCompleteChallenge = vi.fn().mockResolvedValue(true);
      const onRefreshChallenge = vi.fn().mockResolvedValue(true);
      const onRefreshWorkspace = vi.fn().mockResolvedValue(undefined);

      authMock.apiFetch.mockResolvedValue({ ok: true });

      render(
        <NotificationsDrawer
          open
          onClose={vi.fn()}
          profile={mockProfile}
          alerts={mockAlerts}
          dailyChallenge={mockDailyChallenge}
          notificationsEnabled={false}
          reminderTime="09:00"
          onEnableNotifications={onEnableNotifications}
          onDisableNotifications={onDisableNotifications}
          onChangeReminderTime={onChangeReminderTime}
          onSendTestNotification={onSendTestNotification}
          onCompleteChallenge={onCompleteChallenge}
          onRefreshChallenge={onRefreshChallenge}
          onRefreshWorkspace={onRefreshWorkspace}
        />
      );

      await user.click(screen.getByRole('button', { name: /Allow Notifications/i }));
      expect(onEnableNotifications).toHaveBeenCalledWith('09:00');

      await user.selectOptions(screen.getByLabelText(/Daily reminder:/i), '18:00');
      expect(onChangeReminderTime).toHaveBeenCalledWith('18:00');

      await user.click(screen.getByRole('button', { name: 'Send test notification' }));
      expect(onSendTestNotification).toHaveBeenCalled();

      // Swap challenge clears note and calls refresh callback
      const noteInput = screen.getByPlaceholderText(/Optional takeaway or link/i);
      await user.type(noteInput, 'Draft note');
      await user.click(screen.getByRole('button', { name: 'Swap Challenge' }));
      await waitFor(() => {
        expect(onRefreshChallenge).toHaveBeenCalled();
        expect(noteInput).toHaveValue('');
      });

      // Complete challenge
      await user.type(noteInput, 'Completed proof link');
      await user.click(screen.getByRole('button', { name: 'Complete Challenge' }));
      expect(onCompleteChallenge).toHaveBeenCalledWith(601, 'Completed proof link');

      // Mark all alerts read
      await user.click(screen.getByRole('button', { name: 'Mark all read' }));
      expect(authMock.apiFetch).toHaveBeenCalledWith('/api/alerts/mark-all-read', {
        method: 'POST',
      });
    });
  });

  describe('AppVideoModal', () => {
    it('renders walkthrough dialog, seeks video when clicking chapter buttons, and closes cleanly', async () => {
      const user = userEvent.setup();
      const onClose = vi.fn();

      render(<AppVideoModal open onClose={onClose} />);
      expect(
        screen.getByRole('dialog', { name: /Meridian Career OS Complete Walkthrough Video/i })
      ).toBeInTheDocument();

      const chapterBtn = screen.getByRole('button', { name: /06\. Build & Showcase/i });
      await user.click(chapterBtn);

      const video = document.querySelector('video') as HTMLVideoElement;
      expect(video.currentTime).toBe(22.5);

      await user.click(screen.getByRole('button', { name: 'Close video walkthrough' }));
      expect(onClose).toHaveBeenCalled();
    });
  });
});
