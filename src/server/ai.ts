import { type FunctionDeclaration, GoogleGenAI, Type } from '@google/genai';
import { eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  type AgentToolLog,
  type ResumeFeedback,
  type SkillItem,
  users,
} from '../db/schema.ts';
import { logAnalyticsEvent, runWeeklySkillGapCheck } from './dbHelpers.ts';
import { AiServiceError, createRoadmapWithMilestones } from './routeHelpers.ts';
import { semanticSearch } from './seed.ts';

export { AiServiceError };

function getAiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in environment variables.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function extractGeminiErrorInfo(err: unknown): {
  status: number;
  message: string;
  isTransient: boolean;
  retryDelayMs?: number;
} {
  let status = 500;
  let retryDelayMs: number | undefined;
  let rawMessage =
    err instanceof Error ? err.message : 'AI service encountered an unexpected error.';

  if (typeof err === 'object' && err !== null && 'status' in err) {
    const s = Number((err as { status?: unknown }).status);
    if (Number.isFinite(s) && s >= 400) status = s;
  }

  // Unwrap JSON-encoded ApiError messages from @google/genai
  const jsonMatch = rawMessage.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    try {
      const parsed = JSON.parse(jsonMatch[0]) as {
        error?: {
          code?: number;
          message?: string;
          status?: string;
          details?: Array<{ retryDelay?: string }>;
        };
        message?: string;
      };
      if (parsed.error?.code && Number.isFinite(parsed.error.code)) {
        status = parsed.error.code;
      }
      if (parsed.error?.message) {
        rawMessage = parsed.error.message;
      } else if (parsed.message) {
        rawMessage = parsed.message;
      }
      const delayStr = parsed.error?.details?.find((d) => typeof d.retryDelay === 'string')?.retryDelay;
      if (delayStr) {
        const secs = parseFloat(delayStr.replace(/s$/i, ''));
        if (Number.isFinite(secs) && secs > 0) {
          retryDelayMs = Math.min(Math.round(secs * 1000), 6000);
        }
      }
    } catch {
      // keep rawMessage
    }
  }

  const lower = rawMessage.toLowerCase();
  const isTransient =
    status === 503 ||
    status === 429 ||
    status === 502 ||
    status === 504 ||
    status === 500 ||
    lower.includes('high demand') ||
    lower.includes('unavailable') ||
    lower.includes('overloaded') ||
    lower.includes('resource_exhausted') ||
    lower.includes('too many') ||
    lower.includes('quota') ||
    lower.includes('try again');

  const friendlyMessage =
    status === 503 || lower.includes('high demand') || lower.includes('unavailable')
      ? 'The AI roadmap service is temporarily busy due to high demand. Please retry in a moment or load a ready-made blueprint.'
      : status === 429 || lower.includes('resource_exhausted') || lower.includes('quota')
        ? 'Too many AI requests right now. Please wait a few seconds and try again, or load a ready-made blueprint.'
        : rawMessage;

  return { status, message: friendlyMessage, isTransient, retryDelayMs };
}

type GenerateContentParams = Parameters<GoogleGenAI['models']['generateContent']>[0];

async function generateContentWithRetry(
  ai: GoogleGenAI,
  params: Omit<GenerateContentParams, 'model'> & { model?: string }
) {
  const attempts: Array<{ model: string; delayMs: number }> = [
    { model: params.model || 'gemini-4-hydrogen', delayMs: 0 },
    { model: 'gemini-3.1-flash-lite', delayMs: 1400 },
    { model: params.model || 'gemini-4-hydrogen', delayMs: 3200 },
  ];

  let lastError: unknown;
  let extraWaitMs = 0;

  for (let i = 0; i < attempts.length; i++) {
    const attempt = attempts[i];
    const waitMs = i === 0 ? 0 : Math.max(attempt.delayMs, extraWaitMs);
    if (waitMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, waitMs));
    }
    try {
      return await ai.models.generateContent({
        ...params,
        model: attempt.model,
      });
    } catch (err: unknown) {
      lastError = err;
      const info = extractGeminiErrorInfo(err);
      extraWaitMs = info.retryDelayMs ?? 0;
      if (!info.isTransient || i === attempts.length - 1) {
        throw new AiServiceError(info.message, info.status);
      }
      console.log(
        `Gemini retry scheduled after HTTP ${info.status} on ${attempt.model} (step ${i + 1}/${attempts.length})`
      );
    }
  }

  const info = extractGeminiErrorInfo(lastError);
  throw new AiServiceError(info.message, info.status);
}

let embeddingCooldownUntil = 0;

export async function embedText(text: string): Promise<number[] | null> {
  if (!process.env.GEMINI_API_KEY) return null;
  if (Date.now() < embeddingCooldownUntil) return null;
  try {
    const ai = getAiClient();
    const result = await ai.models.embedContent({
      model: 'gemini-embedding-2',
      contents: text,
      config: {
        outputDimensionality: 768,
      },
    });
    const values = result.embeddings?.[0]?.values;
    return Array.isArray(values) && values.length === 768 ? values : null;
  } catch (err) {
    const info = extractGeminiErrorInfo(err);
    if (info.isTransient) {
      embeddingCooldownUntil = Date.now() + 30_000;
    }
    console.log(`Embedding fallback (${info.status}); using keyword search.`);
    return null;
  }
}

export async function parseDocumentWithGemini(
  extractedText: string,
  docType: 'resume' | 'transcript' | 'certificate' | 'job_description'
) {
  const ai = getAiClient();

  const response = await generateContentWithRetry(ai, {
    contents: `Analyze this student ${docType} text and extract structured career details and concrete feedback.\n\nDocument text:\n${extractedText.slice(0, 18000)}`,
    config: {
      systemInstruction:
        'You are a senior technical recruiter and university career advisor. Be direct, specific, and grounded strictly in the provided document text.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          university: { type: Type.STRING },
          major: { type: Type.STRING },
          graduationYear: { type: Type.STRING },
          headline: { type: Type.STRING },
          bio: { type: Type.STRING },
          skills: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                level: { type: Type.STRING },
                category: { type: Type.STRING },
              },
              required: ['name', 'level', 'category'],
            },
          },
          feedback: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
              improvements: { type: Type.ARRAY, items: { type: Type.STRING } },
              atsKeywordsMissing: { type: Type.ARRAY, items: { type: Type.STRING } },
              impactRewriteExample: { type: Type.STRING },
            },
            required: [
              'summary',
              'strengths',
              'improvements',
              'atsKeywordsMissing',
              'impactRewriteExample',
            ],
          },
        },
        required: ['skills', 'feedback'],
      },
    },
  });

  const raw = (response.text ?? '{}').trim();
  const parsed = JSON.parse(raw) as {
    university?: string;
    major?: string;
    graduationYear?: string;
    headline?: string;
    bio?: string;
    skills: Array<{ name: string; level: string; category: string }>;
    feedback: ResumeFeedback;
  };

  const normalizedSkills: SkillItem[] = (parsed.skills || []).map((s) => ({
    name: s.name,
    level:
      s.level === 'Advanced' || s.level === 'Beginner' ? s.level : 'Intermediate',
    category: s.category || 'Technical',
  }));

  return {
    ...parsed,
    skills: normalizedSkills,
  };
}

export async function generateRoadmapWithGemini(
  targetRole: string,
  profileSummary: string,
  currentSkills: string[],
  focusNotes?: string,
  options?: { durationWeeks?: number; experienceLevel?: string }
) {
  const ai = getAiClient();
  const durationWeeks =
    options?.durationWeeks && options.durationWeeks >= 2 && options.durationWeeks <= 52
      ? Math.round(options.durationWeeks)
      : 12;
  const experienceLevel = options?.experienceLevel?.trim() || 'Student / Early Career';

  const prompt = [
    `Create a structured, actionable ${durationWeeks}-week career roadmap for target career/role: "${targetRole}".`,
    `Experience level: ${experienceLevel}.`,
    `Learner context: ${profileSummary}`,
    `Current skills: ${currentSkills.length > 0 ? currentSkills.join(', ') : 'Starting from fundamentals'}`,
    focusNotes ? `Additional focus & goals: ${focusNotes}` : '',
    `Produce 8 concrete, domain-authentic milestones spanning four phases: "01. Foundation", "02. Applied Practice", "03. Portfolio & Proof", "04. Career Readiness". Spread dueDate labels naturally across Week 1 to Week ${durationWeeks}.`,
  ]
    .filter(Boolean)
    .join('\n');

  const response = await generateContentWithRetry(ai, {
    contents: prompt,
    config: {
      systemInstruction:
        'You design rigorous, domain-authentic career roadmaps across every industry (software, AI, data, design, finance, healthcare, science, law, creative arts, trades, business, and operations) with realistic weekly hour estimates and verifiable deliverables.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          summary: { type: Type.STRING },
          estimatedWeeks: { type: Type.INTEGER },
          milestones: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                phase: { type: Type.STRING },
                title: { type: Type.STRING },
                description: { type: Type.STRING },
                skillsCovered: { type: Type.ARRAY, items: { type: Type.STRING } },
                estimatedHours: { type: Type.INTEGER },
                dueDate: { type: Type.STRING },
              },
              required: [
                'phase',
                'title',
                'description',
                'skillsCovered',
                'estimatedHours',
                'dueDate',
              ],
            },
          },
        },
        required: ['summary', 'estimatedWeeks', 'milestones'],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim()) as {
    summary: string;
    estimatedWeeks: number;
    milestones: Array<{
      phase: string;
      title: string;
      description: string;
      skillsCovered: string[];
      estimatedHours: number;
      dueDate: string;
    }>;
  };

  return {
    ...parsed,
    estimatedWeeks: parsed.estimatedWeeks || durationWeeks,
  };
}

export async function analyzeOpportunityFitWithGemini(
  profileSummary: string,
  currentSkills: string[],
  jobText: string
) {
  const ai = getAiClient();

  const response = await generateContentWithRetry(ai, {
    contents: `Compare the student profile against this job/internship description and generate a fit analysis and 4 realistic technical/behavioral interview prep questions.\n\nStudent Profile: ${profileSummary}\nCurrent Skills: ${currentSkills.join(', ')}\n\nOpportunity:\n${jobText.slice(0, 12000)}`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          fitSummary: { type: Type.STRING },
          matchedSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
          missingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
          interviewQuestions: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: [
          'fitSummary',
          'matchedSkills',
          'missingSkills',
          'interviewQuestions',
        ],
      },
    },
  });

  return JSON.parse((response.text ?? '{}').trim()) as {
    fitSummary: string;
    matchedSkills: string[];
    missingSkills: string[];
    interviewQuestions: string[];
  };
}

const createRoadmapDecl: FunctionDeclaration = {
  name: 'create_roadmap',
  description:
    'Generate and save a new personalized 12-week career roadmap with concrete milestones in the student database.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      targetRole: {
        type: Type.STRING,
        description: 'Target career role, e.g., AI Systems Engineer or Product Designer.',
      },
      focusNotes: {
        type: Type.STRING,
        description: 'Optional focus constraints such as timeline or specific stack.',
      },
    },
    required: ['targetRole'],
  },
};

const findInternshipsDecl: FunctionDeclaration = {
  name: 'find_internships',
  description:
    'Search internships and early-career opportunities semantically by role, skills, or work mode.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      query: {
        type: Type.STRING,
        description: 'Natural language query describing desired role, domain, or skills.',
      },
      workMode: {
        type: Type.STRING,
        description: 'Optional filter: Remote, Hybrid, or On-site.',
      },
    },
    required: ['query'],
  },
};

const recommendResourcesDecl: FunctionDeclaration = {
  name: 'recommend_resources',
  description:
    'Search courses, workshops, and labs semantically using pgvector embeddings to help upskill the student.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      query: {
        type: Type.STRING,
        description: 'Topic, skill gap, or concept the student wants to learn.',
      },
    },
    required: ['query'],
  },
};

const updateProfileDecl: FunctionDeclaration = {
  name: 'update_profile',
  description:
    'Update the student profile in PostgreSQL, including target role, university, major, headline, or adding newly acquired skills.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      targetRole: { type: Type.STRING },
      university: { type: Type.STRING },
      major: { type: Type.STRING },
      headline: { type: Type.STRING },
      addSkills: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: 'List of skill names to add to the student profile.',
      },
    },
  },
};

const runSkillGapCheckDecl: FunctionDeclaration = {
  name: 'run_skill_gap_check',
  description:
    'Audit the student profile skills against target career requirements and create an actionable skill-gap alert.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      targetRole: {
        type: Type.STRING,
        description: 'Optional role to audit against (defaults to user targetRole).',
      },
    },
  },
};

export async function runCareerAgentTurn(
  dbUser: typeof users.$inferSelect,
  message: string,
  history: Array<{ role: 'user' | 'assistant'; content: string }>
) {
  const ai = getAiClient();
  const toolDeclarations = [
    createRoadmapDecl,
    findInternshipsDecl,
    recommendResourcesDecl,
    updateProfileDecl,
    runSkillGapCheckDecl,
  ];

  const userSkills = (dbUser.skills || []).map((s) => `${s.name} (${s.level})`).join(', ');
  const systemInstruction = `You are Meridian's AI Career Agent — a practical, incisive career strategist embedded inside the student's Career Operating System.
Student context:
- Name: ${dbUser.name}
- University / Major: ${dbUser.university || 'Not set'} · ${dbUser.major || 'Not set'} (Class of ${dbUser.graduationYear || '2027'})
- Target Role: ${dbUser.targetRole || 'Full-Stack AI Engineer'}
- Current Skills: ${userSkills || 'None listed yet'}
- Goals: ${(dbUser.goals || []).join('; ') || 'Not set'}

When the student asks you to build/create a roadmap, find internships/jobs, recommend learning resources, update their profile/skills, or check their skill gaps, ALWAYS call the corresponding tool so changes persist in their PostgreSQL workspace. Keep responses clear, concise, and grounded in tool results.`;

  const contents: Array<Record<string, unknown>> = [
    ...history.slice(-8).map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    })),
    { role: 'user', parts: [{ text: message }] },
  ];

  const toolCallsLog: AgentToolLog[] = [];
  const refreshSlices = new Set<string>();

  let currentResponse = await generateContentWithRetry(ai, {
    contents: contents as never,
    config: {
      systemInstruction,
      tools: [{ functionDeclarations: toolDeclarations }],
    },
  });

  for (let step = 0; step < 4; step++) {
    const fnCalls = currentResponse.functionCalls;
    if (!fnCalls || fnCalls.length === 0) {
      break;
    }

    const previousContent = currentResponse.candidates?.[0]?.content;
    if (previousContent) {
      contents.push(previousContent as never);
    }

    const functionResponseParts: Array<Record<string, unknown>> = [];

    for (const call of fnCalls) {
      const args = (call.args || {}) as Record<string, unknown>;
      let toolResult: Record<string, unknown> = {};

      if (call.name === 'create_roadmap') {
        const targetRole = String(args.targetRole || dbUser.targetRole || 'Full-Stack AI Engineer');
        const focusNotes = args.focusNotes ? String(args.focusNotes) : undefined;
        const generated = await generateRoadmapWithGemini(
          targetRole,
          `${dbUser.major || 'CS'} student targeting ${targetRole}`,
          (dbUser.skills || []).map((s) => s.name),
          focusNotes
        );

        const { roadmap: createdRoadmap } = await createRoadmapWithMilestones({
          userId: dbUser.id,
          targetRole,
          summary: generated.summary,
          estimatedWeeks: generated.estimatedWeeks || 12,
          milestones: (generated.milestones || []).map((m, idx) => ({
            phase: m.phase,
            title: m.title,
            description: m.description,
            skillsCovered: m.skillsCovered || [],
            estimatedHours: m.estimatedHours || 8,
            dueDate: m.dueDate || `Week ${idx + 1}`,
          })),
        });

        await logAnalyticsEvent(dbUser.id, 'roadmap_generated', {
          targetRole,
          via: 'ai_agent',
        });

        refreshSlices.add('roadmap');
        refreshSlices.add('profile');

        const summary = `Created 12-week roadmap for ${targetRole} with ${generated.milestones?.length || 0} milestones.`;
        toolCallsLog.push({ name: call.name, args, summary });
        toolResult = {
          status: 'created',
          roadmapId: createdRoadmap.id,
          targetRole,
          milestonesCount: generated.milestones?.length || 0,
          milestones: generated.milestones,
        };
      } else if (call.name === 'find_internships') {
        const query = String(args.query || dbUser.targetRole || 'software engineering internship');
        const workMode = args.workMode ? String(args.workMode).toLowerCase() : '';
        const searchRes = await semanticSearch(query, embedText, 6);
        let matches = searchRes.opportunities;
        if (workMode) {
          const filtered = matches.filter((m) => m.workMode.toLowerCase() === workMode);
          if (filtered.length > 0) matches = filtered;
        }
        const summary = `Found ${matches.length} matching opportunities (${searchRes.mode} search).`;
        toolCallsLog.push({ name: call.name, args, summary });
        toolResult = {
          searchMode: searchRes.mode,
          opportunities: matches.slice(0, 4).map((o) => ({
            id: o.id,
            title: o.title,
            company: o.company,
            location: o.location,
            workMode: o.workMode,
            compensation: o.compensation,
            requiredSkills: o.requiredSkills,
          })),
        };
      } else if (call.name === 'recommend_resources') {
        const query = String(args.query || dbUser.targetRole || 'full stack typescript');
        const searchRes = await semanticSearch(query, embedText, 5);
        const summary = `Retrieved ${searchRes.resources.length} learning resources (${searchRes.mode} search).`;
        toolCallsLog.push({ name: call.name, args, summary });
        toolResult = {
          searchMode: searchRes.mode,
          resources: searchRes.resources.slice(0, 4).map((r) => ({
            id: r.id,
            title: r.title,
            provider: r.provider,
            difficulty: r.difficulty,
            duration: r.duration,
            skills: r.skills,
          })),
        };
      } else if (call.name === 'update_profile') {
        const existingSkills = dbUser.skills || [];
        const addSkills = Array.isArray(args.addSkills)
          ? (args.addSkills as string[])
          : [];
        const existingSet = new Set(existingSkills.map((s) => s.name.toLowerCase()));
        const mergedSkills: SkillItem[] = [
          ...existingSkills,
          ...addSkills
            .filter((name) => name && !existingSet.has(name.toLowerCase()))
            .map((name) => ({
              name,
              level: 'Intermediate' as const,
              category: 'Technical',
            })),
        ];

        const updates: Record<string, unknown> = {
          skills: mergedSkills,
          updatedAt: new Date(),
        };
        if (args.targetRole) updates.targetRole = String(args.targetRole);
        if (args.university) updates.university = String(args.university);
        if (args.major) updates.major = String(args.major);
        if (args.headline) updates.headline = String(args.headline);

        await db.update(users).set(updates).where(eq(users.id, dbUser.id));
        refreshSlices.add('profile');

        const summary = `Updated profile${args.targetRole ? ` (${args.targetRole})` : ''}${addSkills.length ? ` + ${addSkills.length} skills` : ''}.`;
        toolCallsLog.push({ name: call.name, args, summary });
        toolResult = { status: 'updated', updatedFields: Object.keys(updates), addedSkills: addSkills };
      } else if (call.name === 'run_skill_gap_check') {
        if (args.targetRole) {
          await db
            .update(users)
            .set({ targetRole: String(args.targetRole), updatedAt: new Date() })
            .where(eq(users.id, dbUser.id));
        }
        const audit = await runWeeklySkillGapCheck(dbUser.id);
        refreshSlices.add('alerts');
        refreshSlices.add('profile');
        const summary = `Completed skill-gap check against ${audit.matchedCareerTitle}: ${audit.missingSkills.length} gaps identified.`;
        toolCallsLog.push({ name: call.name, args, summary });
        toolResult = audit;
      }

      functionResponseParts.push({
        functionResponse: {
          id: call.id,
          name: call.name,
          response: toolResult,
        },
      });
    }

    contents.push({
      role: 'user',
      parts: functionResponseParts,
    });

    currentResponse = await generateContentWithRetry(ai, {
      contents: contents as never,
      config: {
        systemInstruction,
        tools: [{ functionDeclarations: toolDeclarations }],
      },
    });
  }

  await logAnalyticsEvent(dbUser.id, 'agent_turn_completed', {
    toolsUsed: toolCallsLog.map((t) => t.name),
  });

  return {
    reply:
      currentResponse.text ||
      'Completed your request and updated your Career OS workspace.',
    toolCalls: toolCallsLog,
    refreshSlices: Array.from(refreshSlices),
  };
}


