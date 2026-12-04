// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  fetchGithubReposForImport,
  parseGithubTarget,
  sanitizeHttpUrl,
} from '../../src/server/github.ts';

describe('github helper unit tests', () => {
  const originalToken = process.env.GITHUB_TOKEN;

  afterEach(() => {
    if (originalToken === undefined) {
      delete process.env.GITHUB_TOKEN;
    } else {
      process.env.GITHUB_TOKEN = originalToken;
    }
    vi.unstubAllGlobals();
  });

  describe('sanitizeHttpUrl', () => {
    it('accepts http and https URLs and normalizes them', () => {
      expect(sanitizeHttpUrl('https://github.com/octocat/Hello-World')).toBe(
        'https://github.com/octocat/Hello-World'
      );
      expect(sanitizeHttpUrl(' http://localhost:3000 ')).toBe('http://localhost:3000/');
    });

    it('rejects javascript:, data:, ftp:, malformed, and non-string values', () => {
      expect(sanitizeHttpUrl('javascript:alert(1)')).toBe('');
      expect(sanitizeHttpUrl('data:text/html,<script>alert(1)</script>')).toBe('');
      expect(sanitizeHttpUrl('ftp://example.com/file')).toBe('');
      expect(sanitizeHttpUrl('not a url')).toBe('');
      expect(sanitizeHttpUrl(null)).toBe('');
      expect(sanitizeHttpUrl(123)).toBe('');
    });
  });

  describe('parseGithubTarget', () => {
    it('parses usernames, owner/repo shorthand, and full GitHub URLs', () => {
      expect(parseGithubTarget('octocat')).toEqual({ kind: 'user', owner: 'octocat' });
      expect(parseGithubTarget('@octocat')).toEqual({ kind: 'user', owner: 'octocat' });
      expect(parseGithubTarget('vercel/next.js')).toEqual({
        kind: 'repo',
        owner: 'vercel',
        repo: 'next.js',
      });
      expect(parseGithubTarget('https://github.com/alex/career-os.git')).toEqual({
        kind: 'repo',
        owner: 'alex',
        repo: 'career-os',
      });
      expect(parseGithubTarget('github.com/alex')).toEqual({
        kind: 'user',
        owner: 'alex',
      });
    });

    it('rejects invalid inputs, non-GitHub domains, and path traversal attempts', () => {
      expect(() => parseGithubTarget('   ')).toThrow(/Enter a GitHub username/);
      expect(() => parseGithubTarget('https://gitlab.com/user/repo')).toThrow(
        /Only github\.com URLs/
      );
      expect(() => parseGithubTarget('https://github.com/a/b/issues')).toThrow(
        /Provide a GitHub username/
      );
      expect(() => parseGithubTarget('-baduser')).toThrow(/Invalid GitHub username/);
      expect(() => parseGithubTarget('octocat/..')).toThrow(/Invalid GitHub repository/);
    });
  });

  describe('fetchGithubReposForImport', () => {
    it('fetches and normalizes a single repository with sanitized README snippet', async () => {
      process.env.GITHUB_TOKEN = 'ghp_testtoken123';
      const fetchMock = vi.fn().mockImplementation((url: string, init?: RequestInit) => {
        expect((init?.headers as Record<string, string>)?.Authorization).toBe(
          'Bearer ghp_testtoken123'
        );
        if (url.endsWith('/readme')) {
          return Promise.resolve(
            new Response(
              '# Heading\n<script>bad()</script>\n```ts\nconst x = 1;\n```\nBuilt a [fast cache](https://example.com) for vector search.',
              { status: 200 }
            )
          );
        }
        return Promise.resolve(
          new Response(
            JSON.stringify({
              id: 42,
              name: 'vector-cache',
              full_name: 'alex/vector-cache',
              description: 'Semantic router',
              html_url: 'https://github.com/alex/vector-cache',
              homepage: 'https://vector.example.com',
              language: 'TypeScript',
              topics: ['pgvector', 'postgresql'],
              stargazers_count: 15,
              forks_count: 2,
              owner: { login: 'alex' },
            }),
            { status: 200 }
          )
        );
      });
      vi.stubGlobal('fetch', fetchMock);

      const res = await fetchGithubReposForImport('alex/vector-cache');
      expect(res.targetLabel).toBe('alex/vector-cache');
      expect(res.repos).toHaveLength(1);
      expect(res.repos[0]).toMatchObject({
        name: 'vector-cache',
        techStack: ['TypeScript', 'pgvector', 'postgresql'],
        liveUrl: 'https://vector.example.com/',
        impactMetric: 'Open-source repository with 15 GitHub stars and 2 forks',
      });
      expect(res.repos[0].description).not.toContain('<script>');
      expect(res.repos[0].description).toContain('Built a fast cache for vector search');
    });

    it('filters forks/archived repos, sorts by stars, and maps 404/429/timeout errors', async () => {
      const fetchMock = vi.fn().mockImplementation((url: string) => {
        if (url.includes('/users/alice/repos')) {
          return Promise.resolve(
            new Response(
              JSON.stringify([
                { id: 1, name: 'forked', fork: true, html_url: 'https://github.com/alice/forked' },
                { id: 2, name: 'old', archived: true, html_url: 'https://github.com/alice/old' },
                {
                  id: 3,
                  name: 'low-stars',
                  description: null,
                  html_url: 'https://github.com/alice/low-stars',
                  stargazers_count: 1,
                  owner: { login: 'alice' },
                },
                {
                  id: 4,
                  name: 'top-repo',
                  description: 'Primary production engineering library with benchmarks',
                  html_url: 'https://github.com/alice/top-repo',
                  stargazers_count: 50,
                  language: 'Go',
                  owner: { login: 'alice' },
                },
              ]),
              { status: 200 }
            )
          );
        }
        if (url.endsWith('/low-stars/readme')) {
          return Promise.resolve(new Response('README fallback details', { status: 200 }));
        }
        return Promise.resolve(new Response('', { status: 404 }));
      });
      vi.stubGlobal('fetch', fetchMock);

      const userRepos = await fetchGithubReposForImport('alice');
      expect(userRepos.repos.map((r) => r.name)).toEqual(['top-repo', 'low-stars']);
      expect(userRepos.repos[1].description).toContain('README fallback details');

      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue(new Response('Not Found', { status: 404 }))
      );
      await expect(fetchGithubReposForImport('missing-user')).rejects.toThrow(/not found/);

      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue(new Response('Rate limited', { status: 429 }))
      );
      await expect(fetchGithubReposForImport('alice')).rejects.toThrow(/rate limit/);

      const abortErr = new Error('Aborted');
      abortErr.name = 'AbortError';
      vi.stubGlobal('fetch', vi.fn().mockRejectedValue(abortErr));
      await expect(fetchGithubReposForImport('alice')).rejects.toThrow(/timed out/);
    });
  });
});
