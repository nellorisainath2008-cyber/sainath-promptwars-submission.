import { eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { users } from '../db/schema.ts';

export async function getOrCreateUser(
  uid: string,
  email: string,
  name?: string | null,
  photoUrl?: string | null
) {
  try {
    const existing = await db
      .select()
      .from(users)
      .where(eq(users.uid, uid))
      .limit(1);

    if (existing.length > 0) {
      const [updated] = await db
        .update(users)
        .set({
          email,
          ...(name && !existing[0].name ? { name } : {}),
          ...(photoUrl && !existing[0].photoUrl ? { photoUrl } : {}),
          updatedAt: new Date(),
        })
        .where(eq(users.uid, uid))
        .returning();
      return updated;
    }

    const [inserted] = await db
      .insert(users)
      .values({
        uid,
        email,
        name: name || email.split('@')[0] || 'Student',
        photoUrl: photoUrl || null,
        skills: [
          { name: 'TypeScript', level: 'Intermediate', category: 'Languages' },
          { name: 'React', level: 'Intermediate', category: 'Frontend' },
          { name: 'SQL', level: 'Beginner', category: 'Data' },
        ],
        goals: [
          'Ship 2 production portfolio projects',
          'Land a Summer 2027 engineering internship',
        ],
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email, updatedAt: new Date() },
      })
      .returning();

    return inserted;
  } catch (error) {
    console.error('Database error in getOrCreateUser:', error);
    throw new Error('Unable to load user profile.', { cause: error });
  }
}
