import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { IdentitySection } from '../../../src/components/IdentitySection.tsx';
import { mockDocuments, mockProfile } from '../../helpers/fixtures.ts';

const authMock = {
  firebaseUser: { uid: 'uid-test-student' } as Record<string, unknown> | null,
  signInWithGoogle: vi.fn(),
  apiFetch: vi.fn(),
};

vi.mock('../../../src/context/AuthContext.tsx', () => ({
  useAuth: () => authMock,
}));

describe('IdentitySection integration tests', () => {
  const onRefreshWorkspace = vi.fn().mockResolvedValue(undefined);

  beforeEach(() => {
    vi.clearAllMocks();
    authMock.firebaseUser = { uid: 'uid-test-student' };
  });

  it('shows sign-in gate when signed out', async () => {
    const user = userEvent.setup();
    authMock.firebaseUser = null;

    render(
      <IdentitySection
        profile={null}
        documents={[]}
        onRefreshWorkspace={onRefreshWorkspace}
      />
    );

    expect(
      screen.getByText(/Professional Identity & PDF Resume Intelligence/i)
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Sign in with Google' }));
    expect(authMock.signInWithGoogle).toHaveBeenCalled();
  });

  it('adds/deduplicates/removes skills, saves identity, and shows distinct error vs success states', async () => {
    const user = userEvent.setup();
    authMock.apiFetch
      .mockRejectedValueOnce(new Error('Database write failed'))
      .mockResolvedValueOnce({ profile: mockProfile });

    render(
      <IdentitySection
        profile={mockProfile}
        documents={mockDocuments}
        onRefreshWorkspace={onRefreshWorkspace}
      />
    );

    // Add new skill
    const skillInput = screen.getByPlaceholderText(/Add skill/i);
    await user.type(skillInput, 'Rust');
    await user.click(screen.getByRole('button', { name: 'Add' }));
    expect(screen.getByText('Rust')).toBeInTheDocument();

    // Duplicate case-insensitive skill ignored
    await user.type(skillInput, 'rust');
    await user.click(screen.getByRole('button', { name: 'Add' }));
    expect(screen.getAllByText(/^Rust$/i)).toHaveLength(1);

    // Remove a skill
    await user.click(screen.getByRole('button', { name: 'Remove React' }));
    expect(screen.queryByText('React')).not.toBeInTheDocument();

    // Save fails -> red error message
    await user.click(screen.getByRole('button', { name: 'Save Identity' }));
    const errEl = await screen.findByText(/Database write failed/i);
    expect(errEl.className).toContain('text-red-600');

    // Save succeeds -> green success message
    await user.click(screen.getByRole('button', { name: 'Save Identity' }));
    const okEl = await screen.findByText(/Professional identity saved to PostgreSQL/i);
    expect(okEl.className).toContain('text-emerald-700');
  });

  it('parses pasted text & PDF uploads across document tabs and displays AI feedback', async () => {
    const user = userEvent.setup();
    authMock.apiFetch.mockResolvedValue({ ok: true });

    render(
      <IdentitySection
        profile={mockProfile}
        documents={mockDocuments}
        onRefreshWorkspace={onRefreshWorkspace}
      />
    );

    // Switch docType tab to transcript
    await user.click(screen.getByRole('button', { name: 'transcript' }));
    expect(screen.getByText(/Upload transcript PDF/i)).toBeInTheDocument();

    // Paste text & submit
    const pasteBox = screen.getByPlaceholderText(/Or paste transcript text directly/i);
    await user.type(pasteBox, 'CS 186 Databases A+, CS 162 Operating Systems A');
    await user.click(screen.getByRole('button', { name: /Analyze Pasted transcript/i }));

    await waitFor(() => {
      expect(authMock.apiFetch).toHaveBeenCalledWith(
        '/api/documents/parse',
        expect.objectContaining({
          method: 'POST',
          body: expect.stringContaining('"docType":"transcript"'),
        })
      );
      expect(pasteBox).toHaveValue('');
    });

    // PDF file upload clears file input value on completion
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    const pdfFile = new File(['%PDF-1.4 resume'], 'alex.pdf', { type: 'application/pdf' });
    await user.upload(fileInput, pdfFile);
    await waitFor(() => {
      expect(authMock.apiFetch).toHaveBeenCalledWith(
        '/api/documents/parse',
        expect.objectContaining({
          body: expect.stringContaining('"fileName":"alex.pdf"'),
        })
      );
      expect(fileInput.value).toBe('');
    });

    // AI Resume Feedback section visible
    expect(screen.getByText('AI Resume Feedback')).toBeInTheDocument();
    expect(screen.getByText(/Reduced semantic retrieval p95 latency/i)).toBeInTheDocument();
  });
});
