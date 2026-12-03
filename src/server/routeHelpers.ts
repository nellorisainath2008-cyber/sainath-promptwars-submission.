import { eq } from 'drizzle-orm';
import type { Response } from 'express';
import { PDFParse } from 'pdf-parse';
import { db } from '../db/index.ts';
import { roadmapMilestones, roadmaps, users } from '../db/schema.ts';

export class AiServiceError extends Error {
  status: number;
  constructor(message: string, status = 500) {
    super(message);
    this.name = 'AiServiceError';
    this.status = status;
  }
}

export async function extractPdfTextFromBase64(fileBase64: string): Promise<string> {
  const base64Clean = fileBase64.includes(',')
    ? fileBase64.split(',')[1]
    : fileBase64;
  const buffer = Buffer.from(base64Clean, 'base64');
  if (buffer.byteLength === 0) {
    return '';
  }
  const parser = new PDFParse({ data: buffer });
  try {
    const parsedPdf = await parser.getText();
    return (parsedPdf.text || '').trim();
  } finally {
    await parser.destroy();
  }
}

export function handleAiRouteError(
  res: Response,
  context: string,
  error: unknown,
  fallbackMessage: string
) {
  const status = error instanceof AiServiceError ? error.status : 500;
  const message = error instanceof Error ? error.message : fallbackMessage;
  if (error instanceof AiServiceError && (status === 429 || status === 503)) {
    console.log(`${context} deferred (${status}): ${message}`);
  } else {
    console.error(`${context} failed:`, error);
  }
  return res.status(status).json({ error: message });
}

export interface MilestoneInput {
  phase: string;
  title: string;
  description: string;
  skillsCovered: string[];
  estimatedHours: number;
  dueDate: string;
}

export async function createRoadmapWithMilestones(params: {
  userId: number;
  targetRole: string;
  summary: string;
  estimatedWeeks: number;
  milestones: MilestoneInput[];
}) {
  return db.transaction(async (tx) => {
    const [roadmap] = await tx
      .insert(roadmaps)
      .values({
        userId: params.userId,
        targetRole: params.targetRole,
        summary: params.summary,
        estimatedWeeks: params.estimatedWeeks,
      })
      .returning();

    const rowsToInsert = params.milestones.slice(0, 30).map((m, idx) => ({
      roadmapId: roadmap.id,
      userId: params.userId,
      phase: m.phase || '01. Foundation',
      title: m.title || `Milestone ${idx + 1}`,
      description: m.description || '',
      skillsCovered: Array.isArray(m.skillsCovered) ? m.skillsCovered : [],
      estimatedHours: m.estimatedHours > 0 ? Math.round(m.estimatedHours) : 8,
      dueDate: m.dueDate || `Week ${idx + 1}`,
      status: 'pending' as const,
      sortOrder: idx,
    }));

    const milestones =
      rowsToInsert.length > 0
        ? await tx.insert(roadmapMilestones).values(rowsToInsert).returning()
        : [];

    await tx
      .update(users)
      .set({ targetRole: params.targetRole, updatedAt: new Date() })
      .where(eq(users.id, params.userId));

    return { roadmap, milestones };
  });
}
