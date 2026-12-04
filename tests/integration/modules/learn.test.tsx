import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LearnSection } from '../../../src/components/LearnSection.tsx';
import {
  mockMentorBookings,
  mockProfile,
  mockResources,
  mockSavedResources,
} from '../../helpers/fixtures.ts';

const authMock = {
  firebaseUser: { uid: 'uid-test-student' } as Record<string, unknown> | null,
  signInWithGoogle: vi.fn(),
  apiFetch: vi.fn(),
};

vi.mock('../../../src/context/AuthContext.tsx', () => ({
  useAuth: () => authMock,
}));

describe('LearnSection integration tests', () => {
  const onRefreshWorkspace = vi.fn().mockResolvedValue(undefined);

  beforeEach(() => {
    vi.clearAllMocks();
    authMock.firebaseUser = { uid: 'uid-test-student' };
  });

  it('filters by difficulty, performs semantic search, and saves/updates resource progress', async () => {
    const user = userEvent.setup();
    authMock.apiFetch.mockResolvedValue({ ok: true });
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ resources: [mockResources[2]] }), { status: 200 })
      )
    );

    render(
      <LearnSection
        resources={mockResources}
        savedResources={mockSavedResources}
        mentorBookings={mockMentorBookings}
        profile={mockProfile}
        onRefreshWorkspace={onRefreshWorkspace}
      />
    );

    // Filter by Beginner
    await user.click(screen.getByRole('button', { name: 'Beginner' }));
    expect(screen.getByText(/Accessible Design Systems & UI Engineering/i)).toBeInTheDocument();
    expect(screen.queryByText(/SQL Query Optimization/i)).not.toBeInTheDocument();

    // Update resource progress to Completed
    await user.click(screen.getByRole('button', { name: 'Done' }));
    expect(authMock.apiFetch).toHaveBeenCalledWith(
      '/api/resources/save',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ resourceId: 11, progressStatus: 'completed' }),
      })
    );

    // Reset filter to All Levels and run semantic search
    await user.click(screen.getByRole('button', { name: 'All Levels' }));
    await user.type(screen.getByPlaceholderText(/Search courses by topic/i), 'SQL indexing');
    await user.click(screen.getByRole('button', { name: 'Find' }));
    expect(await screen.findByText(/SQL Query Optimization & Indexing Deep Dive/i)).toBeInTheDocument();

    // Clear search
    await user.click(screen.getByRole('button', { name: 'Clear' }));
    expect(
      await screen.findByText(/Designing Retrieval-Augmented & Vector Systems/i)
    ).toBeInTheDocument();
  });

  it('books mentor sessions, toggles Pro plan, and displays red error alert on API failure', async () => {
    const user = userEvent.setup();
    authMock.apiFetch
      .mockResolvedValueOnce({ booking: { id: 702 } })
      .mockResolvedValueOnce({ profile: { ...mockProfile, planTier: 'pro' } })
      .mockRejectedValueOnce(new Error('Booking server busy'));

    render(
      <LearnSection
        resources={mockResources}
        savedResources={mockSavedResources}
        mentorBookings={mockMentorBookings}
        profile={mockProfile}
        onRefreshWorkspace={onRefreshWorkspace}
      />
    );

    // Customize mentor topic and select slot
    const topicInput = screen.getByLabelText(/Session topic/i);
    await user.clear(topicInput);
    await user.type(topicInput, 'System design mock interview');

    const slotSelects = screen.getAllByRole('combobox');
    await user.selectOptions(slotSelects[0], 'Mon Dec 8 · 17:30');

    const bookButtons = screen.getAllByRole('button', { name: 'Book Session' });
    await user.click(bookButtons[0]);

    expect(
      await screen.findByText(/Confirmed 1:1 session with Elena Vance for Mon Dec 8 · 17:30/i)
    ).toBeInTheDocument();

    // Upgrade to Pro plan
    await user.click(screen.getByRole('button', { name: /Activate Pro/i }));
    expect(
      await screen.findByText(/Pro Career Plan activated/i)
    ).toBeInTheDocument();

    // Trigger failure on second mentor booking -> shows error banner instead of green confirmation
    await user.click(bookButtons[1]);
    await waitFor(() => {
      const errBanner = screen.getByText(/Booking server busy/i);
      expect(errBanner.className).toContain('text-red-700');
    });
  });
});
