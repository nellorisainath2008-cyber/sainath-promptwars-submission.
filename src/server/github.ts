export interface GithubRepoDraft {
  id: number;
  fullName: string;
  name: string;
  owner: string;
  tagline: string;
  description: string;
  techStack: string[];
  repoUrl: string;
  liveUrl: string;
  impactMetric: string;
  stars: number;
  forks: number;
  language: string | null;
  updatedAt: string;
}

interface RawGithubRepo {
  id?: number;
  name?: string;
  full_name?: string;
  fork?: boolean;
  archived?: boolean;
  description?: string | null;
  html_url?: string;
  homepage?: string | null;
  language?: string | null;
  topics?: unknown;
  stargazers_count?: number;
  forks_count?: number;
  updated_at?: string;
  owner?: { login?: string };
}

const GITHUB_USERNAME_RE = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/;
const GITHUB_REPO_RE = /^[a-zA-Z0-9._-]{1,100}$/;

export function sanitizeHttpUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function parseGithubTarget(rawInput: string):
  | { kind: 'user'; owner: string }
  | { kind: 'repo'; owner: string; repo: string } {
  const trimmed = rawInput.trim().replace(/^@/, '');
  if (!trimmed) {
    throw new Error('Enter a GitHub username or repository URL.');
  }

  let pathSegments: string[] = [];

  if (/^https?:\/\//i.test(trimmed) || /^github\.com\//i.test(trimmed)) {
    const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    let parsed: URL;
    try {
      parsed = new URL(normalized);
    } catch {
      throw new Error('Invalid GitHub URL format.');
    }
    const hostname = parsed.hostname.toLowerCase();
    if (hostname !== 'github.com' && hostname !== 'www.github.com') {
      throw new Error('Only github.com URLs or GitHub usernames are supported.');
    }
    pathSegments = parsed.pathname
      .split('/')
      .map((s) => s.trim())
      .filter(Boolean);
  } else {
    pathSegments = trimmed
      .split('/')
      .map((s) => s.trim())
      .filter(Boolean);
  }

  if (pathSegments.length === 0 || pathSegments.length > 2) {
    throw new Error('Provide a GitHub username (e.g. octocat) or owner/repo.');
  }

  const owner = pathSegments[0];
  if (!GITHUB_USERNAME_RE.test(owner)) {
    throw new Error('Invalid GitHub username format.');
  }

  if (pathSegments.length === 1) {
    return { kind: 'user', owner };
  }

  const repo = pathSegments[1].replace(/\.git$/i, '');
  if (repo === '.' || repo === '..' || !GITHUB_REPO_RE.test(repo)) {
    throw new Error('Invalid GitHub repository name.');
  }

  return { kind: 'repo', owner, repo };
}

function buildHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'Meridian-Career-OS/1.0',
  };
  const token = process.env.GITHUB_TOKEN?.trim();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

async function fetchGithubJson<T>(url: string): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, {
      headers: buildHeaders(),
      signal: controller.signal,
    });
    if (res.status === 404) {
      throw new Error('GitHub user or repository not found.');
    }
    if (res.status === 403 || res.status === 429) {
      throw new Error('GitHub API rate limit reached. Please wait a moment and try again.');
    }
    if (!res.ok) {
      throw new Error(`GitHub API returned status ${res.status}.`);
    }
    return (await res.json()) as T;
  } catch (err: unknown) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('GitHub request timed out. Please try again.');
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchReadmeSummary(owner: string, repo: string): Promise<string> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(
      `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/readme`,
      {
        headers: {
          ...buildHeaders(),
          Accept: 'application/vnd.github.raw+json',
        },
        signal: controller.signal,
      }
    );
    if (!res.ok) return '';
    const raw = (await res.text()).slice(0, 6000);
    const cleaned = raw
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/^#+\s+/gm, '')
      .replace(/[*_`>#~|-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    return cleaned.slice(0, 320);
  } catch {
    return '';
  } finally {
    clearTimeout(timeout);
  }
}

function normalizeRepo(raw: RawGithubRepo, readmeSnippet = ''): GithubRepoDraft | null {
  const name = typeof raw.name === 'string' ? raw.name.trim() : '';
  const owner = typeof raw.owner?.login === 'string' ? raw.owner.login.trim() : '';
  const repoUrl = sanitizeHttpUrl(raw.html_url);
  if (!name || !repoUrl) return null;

  const stars = Number.isFinite(raw.stargazers_count) ? Number(raw.stargazers_count) : 0;
  const forks = Number.isFinite(raw.forks_count) ? Number(raw.forks_count) : 0;
  const language = typeof raw.language === 'string' && raw.language.trim() ? raw.language.trim() : null;
  const topics = Array.isArray(raw.topics)
    ? raw.topics.filter((t): t is string => typeof t === 'string' && t.trim().length > 0).slice(0, 6)
    : [];

  const stackSet = new Set<string>();
  if (language) stackSet.add(language);
  for (const topic of topics) {
    stackSet.add(topic);
  }
  const techStack = Array.from(stackSet).slice(0, 8);

  const rawDesc = typeof raw.description === 'string' ? raw.description.trim() : '';
  const descriptionParts = [rawDesc, readmeSnippet]
    .filter(Boolean)
    .filter((v, idx, arr) => idx === 0 || !arr[0].includes(v.slice(0, 40)));
  const description =
    descriptionParts.join(' — ').slice(0, 500) ||
    `Public ${language || 'software'} repository (${owner}/${name}) imported from GitHub.`;

  const tagline =
    (rawDesc ? rawDesc.slice(0, 90) : '') ||
    (language ? `${language} Open-Source Build` : 'GitHub Engineering Build');

  const metricBits: string[] = [];
  if (stars > 0) metricBits.push(`${stars} GitHub ${stars === 1 ? 'star' : 'stars'}`);
  if (forks > 0) metricBits.push(`${forks} ${forks === 1 ? 'fork' : 'forks'}`);
  const impactMetric =
    metricBits.length > 0
      ? `Open-source repository with ${metricBits.join(' and ')}`
      : `Public GitHub build${language ? ` in ${language}` : ''}`;

  return {
    id: Number(raw.id) || Date.now(),
    fullName: raw.full_name || (owner ? `${owner}/${name}` : name),
    name,
    owner,
    tagline,
    description,
    techStack,
    repoUrl,
    liveUrl: sanitizeHttpUrl(raw.homepage),
    impactMetric,
    stars,
    forks,
    language,
    updatedAt: typeof raw.updated_at === 'string' ? raw.updated_at : new Date().toISOString(),
  };
}

export async function fetchGithubReposForImport(rawInput: string): Promise<{
  targetLabel: string;
  repos: GithubRepoDraft[];
}> {
  const target = parseGithubTarget(rawInput);

  if (target.kind === 'repo') {
    const rawRepo = await fetchGithubJson<RawGithubRepo>(
      `https://api.github.com/repos/${encodeURIComponent(target.owner)}/${encodeURIComponent(target.repo)}`
    );
    const readmeSnippet = await fetchReadmeSummary(target.owner, target.repo);
    const normalized = normalizeRepo(rawRepo, readmeSnippet);
    return {
      targetLabel: `${target.owner}/${target.repo}`,
      repos: normalized ? [normalized] : [],
    };
  }

  const rawRepos = await fetchGithubJson<RawGithubRepo[]>(
    `https://api.github.com/users/${encodeURIComponent(target.owner)}/repos?type=owner&sort=updated&per_page=18`
  );

  const candidateRepos = (Array.isArray(rawRepos) ? rawRepos : [])
    .filter((r) => !r.fork && !r.archived)
    .sort((a, b) => (b.stargazers_count || 0) - (a.stargazers_count || 0))
    .slice(0, 12);

  // Enrich top 4 repos lacking descriptions with README snippet in parallel
  const enriched = await Promise.all(
    candidateRepos.map(async (repo, idx) => {
      const needsReadme = idx < 4 && (!repo.description || repo.description.trim().length < 25);
      const readmeSnippet =
        needsReadme && repo.name
          ? await fetchReadmeSummary(target.owner, repo.name)
          : '';
      return normalizeRepo(repo, readmeSnippet);
    })
  );

  return {
    targetLabel: target.owner,
    repos: enriched.filter((r): r is GithubRepoDraft => r !== null),
  };
}
