import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ShowcaseSection } from '../../../src/components/ShowcaseSection.tsx';
import { mockProfile, mockProjects } from '../../helpers/fixtures.ts';

const authMock = {
  firebaseUser: { uid: 'uid-test-student' } as Record<string, unknown> | null,
  signInWithGoogle: vi.fn(),
  apiFetch: vi.fn(),
};

vi.mock('../../../src/context/AuthContext.tsx', () => ({
  useAuth: () => authMock,
}));

describe('ShowcaseSection & GitHub Auto-Import integration tests', () => {
  const onRefreshWorkspace = vi.fn().mockResolvedValue(undefined);

  beforeEach(() => {
    vi.clearAllMocks();
    authMock.firebaseUser = { uid: 'uid-test-student' };
  });

  it('allows clearing prefilled GitHub input without auto-refilling, validates empty input, fetches repos, toggles, and batch imports', async () => {
    const user = userEvent.setup();
    authMock.apiFetch
      .mockResolvedValueOnce({
        targetLabel: 'octocat',
        repos: [
          {
            id: 1,
            name: 'vector-cache',
            tagline: 'Already imported',
            description: 'Already in portfolio',
            techStack: ['TypeScript'],
            repoUrl: 'https://github.com/alexrivera/vector-cache',
            liveUrl: '',
            stars: 42,
            language: 'TypeScript',
            impactMetric: '42 GitHub stars',
          },
          {
            id: 2,
            name: 'pgvector-benchmark',
            tagline: 'HNSW latency suite',
            description: 'Benchmarks cosine retrieval across 1M vectors.',
            techStack: ['Rust', 'PostgreSQL'],
            repoUrl: 'https://github.com/octocat/pgvector-benchmark',
            liveUrl: 'https://bench.example.com',
            stars: 18,
            language: 'Rust',
            impactMetric: '18 GitHub stars',
          },
        ],
      })
      .mockResolvedValueOnce({ importedCount: 1, skippedCount: 0 });

    render(
      <ShowcaseSection
        profile={mockProfile}
        projects={mockProjects}
        onRefreshWorkspace={onRefreshWorkspace}
      />
    );

    await user.click(screen.getByRole('button', { name: 'Import from GitHub' }));
    const ghInput = screen.getByPlaceholderText(/e\.g\. octocat/i);
    expect(ghInput).toHaveValue('https://github.com/alexrivera');

    // Regression check: clearing input must stay empty (not snap back to profile.githubUrl)
    await user.clear(ghInput);
    expect(ghInput).toHaveValue('');

    // Submitting empty shows validation message
    await user.click(screen.getByRole('button', { name: 'Fetch Repositories' }));
    expect(
      screen.getByText(/Enter a GitHub username or repository URL/i)
    ).toBeInTheDocument();

    // Fetch octocat repos
    await user.type(ghInput, 'octocat');
    await user.click(screen.getByRole('button', { name: 'Fetch Repositories' }));

    expect(await screen.findByText('pgvector-benchmark')).toBeInTheDocument();
    expect(screen.getByText('Imported')).toBeInTheDocument(); // duplicate detected

    // Batch import selected (auto-selects pgvector-benchmark)
    await user.click(screen.getByRole('button', { name: /Import Selected \(1\)/i }));
    await waitFor(() => {
      expect(authMock.apiFetch).toHaveBeenCalledWith(
        '/api/projects/github/import',
        expect.objectContaining({ method: 'POST' })
      );
    });
    expect(
      await screen.findByText(/Imported 1 repository into your Showcase/i)
    ).toBeInTheDocument();
  });

  it('supports Edit Draft prefill from GitHub, manual project publish, and project deletion', async () => {
    const user = userEvent.setup();
    authMock.apiFetch
      .mockResolvedValueOnce({
        targetLabel: 'octocat',
        repos: [
          {
            id: 9,
            name: 'draft-agent',
            tagline: 'Agent CLI',
            description: 'CLI agent runner.',
            techStack: ['Python'],
            repoUrl: 'https://github.com/octocat/draft-agent',
            liveUrl: '',
            stars: 5,
            language: 'Python',
            impactMetric: '5 stars',
          },
        ],
      })
      .mockResolvedValueOnce({ project: { id: 205 } })
      .mockResolvedValueOnce({ ok: true });

    render(
      <ShowcaseSection
        profile={mockProfile}
        projects={mockProjects}
        onRefreshWorkspace={onRefreshWorkspace}
      />
    );

    await user.click(screen.getByRole('button', { name: 'Import from GitHub' }));
    await user.click(screen.getByRole('button', { name: 'Fetch Repositories' }));
    await user.click(await screen.findByRole('button', { name: 'Edit Draft' }));

    // Manual form should now be open and prefilled
    expect(screen.getByDisplayValue('draft-agent')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Publish Project' }));

    await waitFor(() => {
      expect(authMock.apiFetch).toHaveBeenCalledWith(
        '/api/projects',
        expect.objectContaining({ method: 'POST' })
      );
    });

    // Delete existing project
    await user.click(screen.getByRole('button', { name: /Delete VectorQuery Cache/i }));
    expect(authMock.apiFetch).toHaveBeenCalledWith(
      '/api/projects/201',
      expect.objectContaining({ method: 'DELETE' })
    );
  });
});
