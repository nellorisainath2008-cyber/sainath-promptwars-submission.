import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DiscoverSection } from '../../../src/components/DiscoverSection.tsx';
import { mockCareers, mockOpportunities, mockProfile, mockResources } from '../../helpers/fixtures.ts';

const authMock = {
  firebaseUser: { uid: 'uid-test-student' } as Record<string, unknown> | null,
  signInWithGoogle: vi.fn(),
  apiFetch: vi.fn(),
};

vi.mock('../../../src/context/AuthContext.tsx', () => ({
  useAuth: () => authMock,
}));

describe('DiscoverSection integration tests', () => {
  const onRefreshWorkspace = vi.fn().mockResolvedValue(undefined);
  const onNavigate = vi.fn();
  const onOpenRoadmapForCareer = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    authMock.firebaseUser = { uid: 'uid-test-student' };
  });

  it('filters by domain, toggles Day in the life details, and runs semantic search with reset', async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          mode: 'pgvector',
          careers: [{ ...mockCareers[0], similarity: 0.93 }],
          resources: [mockResources[0]],
          opportunities: [mockOpportunities[0]],
        }),
        { status: 200 }
      )
    );
    vi.stubGlobal('fetch', fetchSpy);

    render(
      <DiscoverSection
        careers={mockCareers}
        profile={{ ...mockProfile, targetRole: 'Product Designer (UX/UI)' }}
        onRefreshWorkspace={onRefreshWorkspace}
        onNavigate={onNavigate}
        onOpenRoadmapForCareer={onOpenRoadmapForCareer}
      />
    );

    // Filter by domain
    await user.click(screen.getByRole('button', { name: 'Product & Design' }));
    expect(screen.getByText('Product Designer (UX/UI)')).toBeInTheDocument();
    expect(screen.queryByText('Full-Stack AI Engineer')).not.toBeInTheDocument();

    // Accordion day in life
    await user.click(screen.getByRole('button', { name: 'Day in the life' }));
    expect(screen.getByText(/Lead usability interviews/i)).toBeInTheDocument();

    // Semantic search
    const input = screen.getByPlaceholderText(/Search by meaning/i);
    await user.type(input, 'vector search');
    await user.click(screen.getByRole('button', { name: 'Semantic Search' }));

    expect(await screen.findByText(/93% match/i)).toBeInTheDocument();
    expect(screen.getByText(/pgvector cosine similarity/i)).toBeInTheDocument();
    expect(screen.getByText(/Matching Learning Resources \(1\)/i)).toBeInTheDocument();

    // Reset restores catalog grid
    await user.click(screen.getByRole('button', { name: 'Reset' }));
    await waitFor(() => {
      expect(screen.queryByText(/93% match/i)).not.toBeInTheDocument();
    });
  });

  it('sets target role, adopts blueprint roadmap, and displays search error messages gracefully', async () => {
    const user = userEvent.setup();
    authMock.apiFetch.mockResolvedValue({ ok: true });
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: 'Search backend down' }), { status: 500 })
      )
    );

    render(
      <DiscoverSection
        careers={mockCareers}
        profile={{ ...mockProfile, targetRole: 'Product Designer (UX/UI)' }}
        onRefreshWorkspace={onRefreshWorkspace}
        onNavigate={onNavigate}
        onOpenRoadmapForCareer={onOpenRoadmapForCareer}
      />
    );

    // Search failure shows formatted error
    await user.type(screen.getByPlaceholderText(/Search by meaning/i), 'distributed');
    await user.click(screen.getByRole('button', { name: 'Semantic Search' }));
    expect(await screen.findByText(/Search backend down/i)).toBeInTheDocument();

    // Set Target Role patches profile
    const setTargetBtns = screen.getAllByRole('button', { name: 'Set Target Role' });
    await user.click(setTargetBtns[0]);
    expect(authMock.apiFetch).toHaveBeenCalledWith(
      '/api/profile',
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({ targetRole: 'Full-Stack AI Engineer' }),
      })
    );
    expect(
      await screen.findByText(/Target role updated to Full-Stack AI Engineer/i)
    ).toBeInTheDocument();

    // Adopt Roadmap adopts curated blueprint or generates and navigates to roadmap
    const adoptBtns = screen.getAllByRole('button', { name: 'Adopt Roadmap' });
    await user.click(adoptBtns[0]);
    await waitFor(() => {
      expect(onNavigate).toHaveBeenCalledWith('roadmap');
    });
  });
});
