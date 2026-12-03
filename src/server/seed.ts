import { cosineDistance, eq, ilike, isNull, or, sql } from 'drizzle-orm';
import { CAREER_ROADMAP_BLUEPRINTS } from '../data/careerRoadmapBlueprints.ts';
import { db } from '../db/index.ts';
import { careerPaths, learningResources, opportunities } from '../db/schema.ts';

let seedingPromise: Promise<void> | null = null;

const SEED_CAREER_PATHS = CAREER_ROADMAP_BLUEPRINTS.map((bp) => ({
  slug: bp.slug,
  title: bp.title,
  domain: bp.domain,
  summary: bp.summary,
  medianSalary: bp.medianSalary,
  growthOutlook: bp.growthOutlook,
  coreSkills: bp.coreSkills,
  dayInLife: bp.dayInLife,
}));

const SEED_RESOURCES = [
  {
    title: 'Designing Retrieval-Augmented & Vector Systems with PostgreSQL',
    provider: 'Stanford CS Systems Seminar',
    category: 'AI Engineering',
    resourceType: 'Course',
    difficulty: 'Intermediate',
    duration: '6 hours',
    url: 'https://supabase.com/docs/guides/ai',
    description:
      'Hands-on guide to HNSW indexing, cosine distance queries, hybrid keyword-vector ranking, and embedding pipelines in PostgreSQL.',
    skills: ['PostgreSQL', 'pgvector', 'LLM Evaluation', 'Python'],
  },
  {
    title: 'Full-Stack TypeScript & Relational Data Modeling',
    provider: 'Frontend Masters',
    category: 'Software Engineering',
    resourceType: 'Workshop',
    difficulty: 'Intermediate',
    duration: '8 hours',
    url: 'https://orm.drizzle.team/docs/overview',
    description:
      'Build type-safe APIs with Express, Drizzle ORM, schema migrations, and React Server/Client state synchronization.',
    skills: ['TypeScript', 'React', 'Drizzle ORM', 'PostgreSQL', 'Node.js'],
  },
  {
    title: 'Tool-Use & Multi-Step AI Agent Orchestration',
    provider: 'DeepLearning.AI',
    category: 'AI Engineering',
    resourceType: 'Lab',
    difficulty: 'Intermediate',
    duration: '4 hours',
    url: 'https://ai.google.dev/gemini-api/docs/function-calling',
    description:
      'Implement deterministic function declarations, structured JSON schemas, and safe tool execution loops for career and workflow agents.',
    skills: ['LLM Evaluation', 'TypeScript', 'REST APIs', 'Distributed Systems'],
  },
  {
    title: 'Accessible Design Systems & UI Engineering',
    provider: 'W3C & Radix Labs',
    category: 'Design Engineering',
    resourceType: 'Guide',
    difficulty: 'Beginner',
    duration: '5 hours',
    url: 'https://www.w3.org/WAI/ARIA/apg/',
    description:
      'Craft keyboard-accessible dialogs, contrast-verified typography scales, and composable Tailwind component primitives.',
    skills: ['Design Systems', 'Accessibility (WCAG)', 'Tailwind CSS', 'React'],
  },
  {
    title: 'SQL Query Optimization & Indexing Deep Dive',
    provider: 'CMU Database Group',
    category: 'Data & Infrastructure',
    resourceType: 'Lecture Series',
    difficulty: 'Advanced',
    duration: '10 hours',
    url: 'https://15445.courses.cs.cmu.edu/',
    description:
      'Understand B-trees, query planners, EXPLAIN ANALYZE diagnostics, connection pooling, and transactional isolation.',
    skills: ['SQL', 'PostgreSQL', 'Data Modeling', 'Distributed Systems'],
  },
  {
    title: 'Practical OAuth 2.0, OIDC & Web Application Security',
    provider: 'PortSwigger Web Security Academy',
    category: 'Security',
    resourceType: 'Interactive Labs',
    difficulty: 'Intermediate',
    duration: '7 hours',
    url: 'https://portswigger.net/web-security',
    description:
      'Master token verification, CSRF protection, parameterized queries, and secure server-side session architecture.',
    skills: ['OAuth 2.0 / OIDC', 'Threat Modeling', 'Cloud IAM', 'REST APIs'],
  },
  {
    title: 'Product Analytics, Retention Funnels & A/B Testing',
    provider: 'Reforge Foundations',
    category: 'Product Strategy',
    resourceType: 'Case Study',
    difficulty: 'Beginner',
    duration: '4 hours',
    url: 'https://posthog.com/docs/product-analytics',
    description:
      'Instrument activation events, measure cohort retention, and connect telemetry insights directly to roadmap decisions.',
    skills: ['Product Analytics', 'Experimentation', 'SQL', 'User Interviews'],
  },
  {
    title: 'Distributed Systems Engineering with Go & Docker',
    provider: 'MIT 6.5840 Study Track',
    category: 'Systems',
    resourceType: 'Course',
    difficulty: 'Advanced',
    duration: '14 hours',
    url: 'https://pdos.csail.mit.edu/6.824/',
    description:
      'Implement Raft consensus, fault-tolerant RPC workers, and containerized microservices under realistic network partitions.',
    skills: ['Distributed Systems', 'Go', 'Docker', 'Linux'],
  },
];

const SEED_OPPORTUNITIES = [
  {
    title: 'AI Engineering Intern (Summer 2027)',
    company: 'Linearity Labs',
    location: 'San Francisco, CA',
    workMode: 'Hybrid',
    opportunityType: 'Internship',
    compensation: '$56 / hr',
    deadline: '2027-01-31',
    applyUrl: 'https://jobs.example.com/linearity-ai-intern',
    description:
      'Work alongside applied ML engineers building semantic search over developer documentation using pgvector, TypeScript, and Gemini function calling.',
    requiredSkills: ['TypeScript', 'Python', 'PostgreSQL', 'pgvector', 'LLM Evaluation'],
  },
  {
    title: 'Full-Stack Software Engineer Intern',
    company: 'Northstar Financial',
    location: 'New York, NY',
    workMode: 'On-site',
    opportunityType: 'Internship',
    compensation: '$54 / hr',
    deadline: '2027-02-15',
    applyUrl: 'https://jobs.example.com/northstar-fullstack',
    description:
      'Develop high-precision treasury dashboards in React and TypeScript backed by PostgreSQL APIs and real-time settlement webhooks.',
    requiredSkills: ['TypeScript', 'React', 'Node.js', 'PostgreSQL', 'REST APIs'],
  },
  {
    title: 'Design Engineer Co-op',
    company: 'CanvasWorks',
    location: 'Remote (US / Canada)',
    workMode: 'Remote',
    opportunityType: 'Co-op',
    compensation: '$48 / hr',
    deadline: '2027-01-20',
    applyUrl: 'https://jobs.example.com/canvasworks-design-eng',
    description:
      'Partner with product designers to ship accessible UI primitives, responsive workspace layouts, and fluid micro-interactions in React.',
    requiredSkills: ['React', 'TypeScript', 'Design Systems', 'Tailwind CSS', 'Accessibility (WCAG)'],
  },
  {
    title: 'Data Platform & Analytics Intern',
    company: 'Beacon Telemetry',
    location: 'Seattle, WA',
    workMode: 'Hybrid',
    opportunityType: 'Internship',
    compensation: '$52 / hr',
    deadline: '2027-02-28',
    applyUrl: 'https://jobs.example.com/beacon-data-intern',
    description:
      'Build event ingestion pipelines, SQL transformation models in dbt, and self-serve retention analytics for SaaS customers.',
    requiredSkills: ['SQL', 'Python', 'PostgreSQL', 'dbt', 'Data Modeling'],
  },
  {
    title: 'Cloud Security Engineering Intern',
    company: 'Bastion Cloud',
    location: 'Austin, TX',
    workMode: 'Hybrid',
    opportunityType: 'Internship',
    compensation: '$55 / hr',
    deadline: '2027-02-10',
    applyUrl: 'https://jobs.example.com/bastion-security',
    description:
      'Automate IAM posture checks, audit OAuth 2.0 flows across microservices, and build vulnerability triage tooling in Go.',
    requiredSkills: ['Cloud IAM', 'OAuth 2.0 / OIDC', 'Linux', 'Go', 'Threat Modeling'],
  },
  {
    title: 'Associate Product Manager Intern — Developer AI',
    company: 'Verge Systems',
    location: 'San Francisco, CA',
    workMode: 'On-site',
    opportunityType: 'Internship',
    compensation: '$50 / hr',
    deadline: '2027-01-25',
    applyUrl: 'https://jobs.example.com/verge-apm',
    description:
      'Own onboarding activation experiments, SQL funnel analysis, and roadmap scoping for AI-assisted developer workflows.',
    requiredSkills: ['Product Analytics', 'SQL', 'User Interviews', 'Experimentation', 'API Design'],
  },
  {
    title: 'New Grad Software Engineer — Core Infrastructure',
    company: 'Relay Compute',
    location: 'Remote (Global)',
    workMode: 'Remote',
    opportunityType: 'Full-Time',
    compensation: '$142,000 + equity',
    deadline: '2027-03-15',
    applyUrl: 'https://jobs.example.com/relay-core-infra',
    description:
      'Scale job scheduling queues, containerized worker pools, and PostgreSQL storage engines for high-throughput developer workloads.',
    requiredSkills: ['Distributed Systems', 'Docker', 'PostgreSQL', 'Go', 'TypeScript'],
  },
  {
    title: 'Applied AI Research & Product Intern',
    company: 'Foundry Scholar',
    location: 'Boston, MA',
    workMode: 'Hybrid',
    opportunityType: 'Internship',
    compensation: '$53 / hr',
    deadline: '2027-02-05',
    applyUrl: 'https://jobs.example.com/foundry-ai-intern',
    description:
      'Build PDF curriculum parsers, semantic concept graphs, and adaptive tutoring agents for university engineering students.',
    requiredSkills: ['Python', 'TypeScript', 'LLM Evaluation', 'pgvector', 'React'],
  },
];

export async function ensureCatalogSeeded(): Promise<void> {
  if (seedingPromise) {
    return seedingPromise;
  }
  seedingPromise = (async () => {
    try {
      await db
        .insert(careerPaths)
        .values(SEED_CAREER_PATHS)
        .onConflictDoNothing({ target: careerPaths.slug });

      const existingResources = await db
        .select({ id: learningResources.id })
        .from(learningResources)
        .limit(1);
      if (existingResources.length === 0) {
        await db.insert(learningResources).values(SEED_RESOURCES);
      }

      const existingOpps = await db
        .select({ id: opportunities.id })
        .from(opportunities)
        .limit(1);
      if (existingOpps.length === 0) {
        await db.insert(opportunities).values(SEED_OPPORTUNITIES);
      }
    } catch (error) {
      seedingPromise = null;
      console.error('Error seeding catalog:', error);
      throw new Error('Failed to initialize catalog data.', { cause: error });
    }
  })();

  return seedingPromise;
}

export async function hydrateMissingEmbeddings(
  embedFn: (text: string) => Promise<number[] | null>
): Promise<void> {
  try {
    const missingCareers = await db
      .select()
      .from(careerPaths)
      .where(isNull(careerPaths.embedding))
      .limit(4);

    for (const item of missingCareers) {
      const vec = await embedFn(
        `${item.title}. ${item.domain}. ${item.summary} Skills: ${item.coreSkills.join(', ')}`
      );
      if (!vec) return;
      await db
        .update(careerPaths)
        .set({ embedding: vec })
        .where(eq(careerPaths.id, item.id));
    }

    const missingResources = await db
      .select()
      .from(learningResources)
      .where(isNull(learningResources.embedding))
      .limit(4);

    for (const item of missingResources) {
      const vec = await embedFn(
        `${item.title}. ${item.category} (${item.difficulty}). ${item.description} Skills: ${item.skills.join(', ')}`
      );
      if (!vec) return;
      await db
        .update(learningResources)
        .set({ embedding: vec })
        .where(eq(learningResources.id, item.id));
    }

    const missingOpps = await db
      .select()
      .from(opportunities)
      .where(isNull(opportunities.embedding))
      .limit(4);

    for (const item of missingOpps) {
      const vec = await embedFn(
        `${item.title} at ${item.company} (${item.workMode}, ${item.opportunityType}). ${item.description} Required: ${item.requiredSkills.join(', ')}`
      );
      if (!vec) return;
      await db
        .update(opportunities)
        .set({ embedding: vec })
        .where(eq(opportunities.id, item.id));
    }
  } catch (error) {
    console.log('Embedding hydration skipped; keyword search remains active.');
  }
}

export async function semanticSearch(
  query: string,
  embedFn: (text: string) => Promise<number[] | null>,
  limit = 6
) {
  await ensureCatalogSeeded();
  await hydrateMissingEmbeddings(embedFn);

  const queryVector = await embedFn(query);

  if (queryVector) {
    const careerSimilarity = sql<number>`1 - (${cosineDistance(careerPaths.embedding, queryVector)})`;
    const resourceSimilarity = sql<number>`1 - (${cosineDistance(learningResources.embedding, queryVector)})`;
    const oppSimilarity = sql<number>`1 - (${cosineDistance(opportunities.embedding, queryVector)})`;

    const [careers, resources, opps] = await Promise.all([
      db
        .select({
          id: careerPaths.id,
          slug: careerPaths.slug,
          title: careerPaths.title,
          domain: careerPaths.domain,
          summary: careerPaths.summary,
          medianSalary: careerPaths.medianSalary,
          growthOutlook: careerPaths.growthOutlook,
          coreSkills: careerPaths.coreSkills,
          dayInLife: careerPaths.dayInLife,
          similarity: careerSimilarity,
        })
        .from(careerPaths)
        .where(sql`${careerPaths.embedding} IS NOT NULL`)
        .orderBy(cosineDistance(careerPaths.embedding, queryVector))
        .limit(limit),
      db
        .select({
          id: learningResources.id,
          title: learningResources.title,
          provider: learningResources.provider,
          category: learningResources.category,
          resourceType: learningResources.resourceType,
          difficulty: learningResources.difficulty,
          duration: learningResources.duration,
          url: learningResources.url,
          description: learningResources.description,
          skills: learningResources.skills,
          similarity: resourceSimilarity,
        })
        .from(learningResources)
        .where(sql`${learningResources.embedding} IS NOT NULL`)
        .orderBy(cosineDistance(learningResources.embedding, queryVector))
        .limit(limit),
      db
        .select({
          id: opportunities.id,
          title: opportunities.title,
          company: opportunities.company,
          location: opportunities.location,
          workMode: opportunities.workMode,
          opportunityType: opportunities.opportunityType,
          compensation: opportunities.compensation,
          deadline: opportunities.deadline,
          applyUrl: opportunities.applyUrl,
          description: opportunities.description,
          requiredSkills: opportunities.requiredSkills,
          similarity: oppSimilarity,
        })
        .from(opportunities)
        .where(sql`${opportunities.embedding} IS NOT NULL`)
        .orderBy(cosineDistance(opportunities.embedding, queryVector))
        .limit(limit),
    ]);

    if (careers.length > 0 || resources.length > 0 || opps.length > 0) {
      return { mode: 'pgvector' as const, careers, resources, opportunities: opps };
    }
  }

  const pattern = `%${query}%`;
  const [careers, resources, opps] = await Promise.all([
    db
      .select({
        id: careerPaths.id,
        slug: careerPaths.slug,
        title: careerPaths.title,
        domain: careerPaths.domain,
        summary: careerPaths.summary,
        medianSalary: careerPaths.medianSalary,
        growthOutlook: careerPaths.growthOutlook,
        coreSkills: careerPaths.coreSkills,
        dayInLife: careerPaths.dayInLife,
      })
      .from(careerPaths)
      .where(or(ilike(careerPaths.title, pattern), ilike(careerPaths.summary, pattern)))
      .limit(limit),
    db
      .select({
        id: learningResources.id,
        title: learningResources.title,
        provider: learningResources.provider,
        category: learningResources.category,
        resourceType: learningResources.resourceType,
        difficulty: learningResources.difficulty,
        duration: learningResources.duration,
        url: learningResources.url,
        description: learningResources.description,
        skills: learningResources.skills,
      })
      .from(learningResources)
      .where(or(ilike(learningResources.title, pattern), ilike(learningResources.description, pattern)))
      .limit(limit),
    db
      .select({
        id: opportunities.id,
        title: opportunities.title,
        company: opportunities.company,
        location: opportunities.location,
        workMode: opportunities.workMode,
        opportunityType: opportunities.opportunityType,
        compensation: opportunities.compensation,
        deadline: opportunities.deadline,
        applyUrl: opportunities.applyUrl,
        description: opportunities.description,
        requiredSkills: opportunities.requiredSkills,
      })
      .from(opportunities)
      .where(or(ilike(opportunities.title, pattern), ilike(opportunities.description, pattern)))
      .limit(limit),
  ]);

  return { mode: 'keyword' as const, careers, resources, opportunities: opps };
}
