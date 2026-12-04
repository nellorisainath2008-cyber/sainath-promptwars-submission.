import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RoadmapSection } from '../../../src/components/RoadmapSection.tsx';
import { mockMilestones, mockProfile, mockRoadmap } from '../../helpers/fixtures.ts';

const authMock = {
  firebaseUser: { uid: 'uid-test-student' } as Record<string, unknown> | null,
  signInWithGoogle: vi.fn().mockResolvedValue(true),
  apiFetch: vi.fn(),
};

vi.mock('../../../src/context/AuthContext.tsx', () => ({
  useAuth: () => authMock,
}));

describe('RoadmapSection integration tests', () => {
  const onRefreshWorkspace = vi.fn().mockResolvedValue(undefined);
  const onClearPrefill = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    authMock.firebaseUser = { uid: 'uid-test-student' };
  });

  it('validates empty role input, handles AI 503 retry/fallback, and switches saved roadmaps', async () => {
    const user = userEvent.setup();
    const secondRoadmap = {
      id: 101,
      userId: 1,
      targetRole: 'Backend Systems Engineer',
      summary: 'Go and distributed caches.',
      estimatedWeeks: 8,
      createdAt: '2026-12-02T10:00:00.000Z',
      milestones: [
        {
          id: 201,
          roadmapId: 101,
          phase: '01. Foundation',
          title: 'Build Raft Consensus Simulator',
          description: 'Implement leader election.',
          skillsCovered: ['Go', 'Distributed Systems'],
          estimatedHours: 12,
          dueDate: 'Week 2',
          status: 'pending' as const,
          sortOrder: 0,
        },
      ],
    };

    render(
      <RoadmapSection
        profile={mockProfile}
        roadmap={mockRoadmap}
        milestones={mockMilestones}
        savedRoadmaps={[
          { ...mockRoadmap, milestones: mockMilestones },
          secondRoadmap,
        ]}
        onRefreshWorkspace={onRefreshWorkspace}
      />
    );

    // Clear target role -> validation error
    const roleInput = screen.getByLabelText(/Target career or role/i);
    await user.clear(roleInput);
    await user.click(screen.getByRole('button', { name: /Build Roadmap/i }));
    expect(
      screen.getByText(/Enter any career or role title to generate a roadmap/i)
    ).toBeInTheDocument();

    // Enter matching blueprint role and trigger 503 error -> shows Retry AI Build & Load Blueprint fallback
    await user.type(roleInput, 'AI Systems Engineer');
    authMock.apiFetch.mockRejectedValueOnce(new Error('Gemini busy 503'));
    await user.click(screen.getByRole('button', { name: /Build Roadmap/i }));

    expect(
      await screen.findByRole('button', { name: /Retry AI Build/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Load AI Systems Engineer Blueprint/i })
    ).toBeInTheDocument();

    // Retry succeeds
    authMock.apiFetch.mockResolvedValueOnce({ roadmap: { id: 100 } });
    await user.click(screen.getByRole('button', { name: /Retry AI Build/i }));
    expect(
      await screen.findByText(/Generated and saved 12-week roadmap for AI Systems Engineer/i)
    ).toBeInTheDocument();

    // Switch to second saved roadmap
    await user.click(screen.getByRole('button', { name: /Backend Systems Engineer.*done/i }));
    expect(
      await screen.findByText('Build Raft Consensus Simulator')
    ).toBeInTheDocument();
  });

  it('cycles milestone status, adds a custom milestone, deletes milestone & roadmap, and browses directory', async () => {
    const user = userEvent.setup();
    authMock.apiFetch.mockResolvedValue({ ok: true });

    render(
      <RoadmapSection
        profile={mockProfile}
        roadmap={mockRoadmap}
        milestones={mockMilestones}
        savedRoadmaps={[{ ...mockRoadmap, milestones: mockMilestones }]}
        onRefreshWorkspace={onRefreshWorkspace}
      />
    );

    // Cycle milestone status (pending -> in_progress)
    await user.click(
      screen.getByRole('button', { name: /Toggle status for Build Gemini function-calling workflow/i })
    );
    expect(authMock.apiFetch).toHaveBeenCalledWith(
      '/api/roadmaps/milestones/102',
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({ status: 'in_progress' }),
      })
    );

    // Add custom milestone
    await user.click(screen.getByRole('button', { name: /Add Custom Milestone/i }));
    await user.type(screen.getByPlaceholderText('Milestone title'), 'Deploy on Cloud Run');
    await user.type(
      screen.getByPlaceholderText(/Skills comma-separated/i),
      'Docker, Cloud Run'
    );
    await user.click(screen.getByRole('button', { name: 'Save Milestone' }));

    await waitFor(() => {
      expect(authMock.apiFetch).toHaveBeenCalledWith(
        '/api/roadmaps/100/milestones',
        expect.objectContaining({ method: 'POST' })
      );
    });

    // Delete milestone & roadmap
    await user.click(screen.getByRole('button', { name: /Remove Build Gemini function-calling workflow/i }));
    expect(authMock.apiFetch).toHaveBeenCalledWith(
      '/api/roadmaps/milestones/102',
      expect.objectContaining({ method: 'DELETE' })
    );

    await user.click(screen.getByRole('button', { name: /Delete Full-Stack AI Engineer roadmap/i }));
    expect(authMock.apiFetch).toHaveBeenCalledWith(
      '/api/roadmaps/100',
      expect.objectContaining({ method: 'DELETE' })
    );

    // Switch to directory tab & search blueprints
    await user.click(screen.getByRole('button', { name: /All Career Roadmaps/i }));
    const searchBox = await screen.findByPlaceholderText(/Filter career roadmaps by title/i);
    await user.type(searchBox, 'Robotics');
    expect(screen.getAllByText(/Robotics/i).length).toBeGreaterThan(0);
  });

  it('supports guest preview mode and prefillCareer navigation from Discover', async () => {
    const user = userEvent.setup();
    authMock.firebaseUser = null;

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            roadmap: {
              targetRole: 'Quantum Algorithms Researcher',
              summary: 'Stateless quantum preview',
              estimatedWeeks: 12,
            },
            milestones: [
              {
                phase: '01. Foundation',
                title: 'Linear Algebra & Qubits',
                description: 'Review unitary operators',
                skillsCovered: ['Qiskit'],
                estimatedHours: 8,
                dueDate: 'Week 2',
              },
            ],
          }),
          { status: 200 }
        )
      )
    );

    render(
      <RoadmapSection
        profile={null}
        roadmap={null}
        milestones={[]}
        savedRoadmaps={[]}
        prefillCareer="Full-Stack AI Engineer"
        onClearPrefill={onClearPrefill}
        onRefreshWorkspace={onRefreshWorkspace}
      />
    );

    expect(onClearPrefill).toHaveBeenCalled();

    // Generate guest preview for any custom role
    const roleInput = screen.getByLabelText(/Target career or role/i);
    await user.clear(roleInput);
    await user.type(roleInput, 'Quantum Algorithms Researcher');
    await user.click(screen.getByRole('button', { name: /Build Roadmap/i }));

    expect(
      await screen.findByText(/Interactive Preview · Quantum Algorithms Researcher/i)
    ).toBeInTheDocument();
    expect(screen.getByText('Linear Algebra & Qubits')).toBeInTheDocument();

    // Local preview toggle transitions Pending -> In Progress without API call
    await user.click(
      screen.getByRole('button', { name: /Toggle status for Linear Algebra & Qubits/i })
    );
    expect(screen.getByText('In Progress')).toBeInTheDocument();
  });
});
