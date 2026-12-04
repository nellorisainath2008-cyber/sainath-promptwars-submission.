import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { OpportunitiesSection } from '../../../src/components/OpportunitiesSection.tsx';
import {
  mockApplications,
  mockOpportunities,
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

describe('OpportunitiesSection integration tests', () => {
  const onRefreshWorkspace = vi.fn().mockResolvedValue(undefined);

  beforeEach(() => {
    vi.clearAllMocks();
    authMock.firebaseUser = { uid: 'uid-test-student' };
  });

  it('filters opportunities by workMode, saves/applies, updates pipeline stages, and runs AI fit analysis', async () => {
    const user = userEvent.setup();
    authMock.apiFetch.mockResolvedValue({ ok: true });

    render(
      <OpportunitiesSection
        opportunities={mockOpportunities}
        applications={mockApplications}
        profile={mockProfile}
        onRefreshWorkspace={onRefreshWorkspace}
      />
    );

    // Filter by Remote
    await user.click(screen.getByRole('button', { name: 'Remote' }));
    expect(screen.getByText('Design Engineer Co-op')).toBeInTheDocument();
    expect(screen.queryByText(/AI Engineering Intern/i)).not.toBeInTheDocument();

    // Mark Applied
    await user.click(screen.getByRole('button', { name: 'Mark Applied' }));
    expect(authMock.apiFetch).toHaveBeenCalledWith(
      '/api/applications',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ opportunityId: 21, stage: 'applied' }),
      })
    );

    // Switch to Pipeline tab -> change stage & run AI Fit
    await user.click(screen.getByRole('button', { name: /My Pipeline \(1\)/i }));
    const stageSelect = await screen.findByDisplayValue('Saved');
    await user.selectOptions(stageSelect, 'interviewing');
    expect(authMock.apiFetch).toHaveBeenCalledWith(
      '/api/applications/301',
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({ stage: 'interviewing' }),
      })
    );

    await user.click(screen.getByRole('button', { name: /AI Fit & Interview Prep/i }));
    expect(authMock.apiFetch).toHaveBeenCalledWith(
      '/api/applications/301',
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({ analyzeFit: true }),
      })
    );
  });

  it('analyzes pasted JD text, handles JD PDF re-uploads, and renders error states', async () => {
    const user = userEvent.setup();
    authMock.apiFetch
      .mockResolvedValueOnce({
        analysis: {
          fitSummary: '88% alignment with your PostgreSQL and TypeScript experience.',
          matchedSkills: ['TypeScript', 'PostgreSQL'],
          missingSkills: ['Kubernetes'],
          interviewQuestions: ['How do you tune HNSW indexes in pgvector?'],
        },
      })
      .mockRejectedValueOnce(new Error('JD parsing failed 503'));

    render(
      <OpportunitiesSection
        opportunities={mockOpportunities}
        applications={mockApplications}
        profile={mockProfile}
        initialTab="jd"
        onRefreshWorkspace={onRefreshWorkspace}
      />
    );

    const submitBtn = screen.getByRole('button', {
      name: /Analyze Fit & Generate Questions/i,
    });
    expect(submitBtn).toBeDisabled();

    const textarea = screen.getByPlaceholderText(/Paste the internship or job description/i);
    await user.type(
      textarea,
      'Looking for an AI Engineering Intern proficient in TypeScript, PostgreSQL, and Kubernetes.'
    );
    expect(submitBtn).toBeEnabled();
    await user.click(submitBtn);

    expect(
      await screen.findByText(/88% alignment with your PostgreSQL/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/How do you tune HNSW indexes/i)).toBeInTheDocument();

    // Error state on second run
    await user.click(submitBtn);
    expect(await screen.findByText(/JD parsing failed 503/i)).toBeInTheDocument();

    // File upload clears input.value so re-uploading the same file triggers onChange
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    const pdfFile = new File(['%PDF-1.4 fake jd'], 'jd.pdf', { type: 'application/pdf' });
    authMock.apiFetch.mockResolvedValueOnce({
      extractedText: 'Extracted PDF job description text',
      analysis: {
        fitSummary: 'Extracted PDF JD fit summary',
        matchedSkills: ['React'],
        missingSkills: [],
        interviewQuestions: ['Explain Suspense'],
      },
    });
    await user.upload(fileInput, pdfFile);

    await waitFor(() => {
      expect(screen.getByText('Extracted PDF JD fit summary')).toBeInTheDocument();
      expect(fileInput.value).toBe('');
    });
  });
});
