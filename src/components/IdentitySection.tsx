import React, { useEffect, useState } from 'react';
import { FileText, FileUp, Plus, Save, Trash2 } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useAuth } from '../context/AuthContext.tsx';
import { formatApiError } from '../lib/errors.ts';
import { FAST_TRANSITION, panelRevealVariants } from '../lib/motionPresets.ts';
import { SkillItem, UploadedDocument, UserProfile } from '../types.ts';

interface IdentitySectionProps {
  profile: UserProfile | null;
  documents: UploadedDocument[];
  onRefreshWorkspace: () => Promise<void>;
}

export function IdentitySection({
  profile,
  documents,
  onRefreshWorkspace,
}: IdentitySectionProps) {
  const { firebaseUser, signInWithGoogle, apiFetch } = useAuth();
  const [name, setName] = useState(profile?.name || '');
  const [university, setUniversity] = useState(profile?.university || '');
  const [major, setMajor] = useState(profile?.major || '');
  const [graduationYear, setGraduationYear] = useState(profile?.graduationYear || '2027');
  const [targetRole, setTargetRole] = useState(profile?.targetRole || '');
  const [headline, setHeadline] = useState(profile?.headline || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [githubUrl, setGithubUrl] = useState(profile?.githubUrl || '');
  const [linkedinUrl, setLinkedinUrl] = useState(profile?.linkedinUrl || '');
  const [portfolioUrl, setPortfolioUrl] = useState(profile?.portfolioUrl || '');
  const [skills, setSkills] = useState<SkillItem[]>(profile?.skills || []);
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillLevel, setNewSkillLevel] = useState<SkillItem['level']>('Intermediate');

  const [saving, setSaving] = useState(false);
  const [saveNote, setSaveNote] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [docType, setDocType] = useState<'resume' | 'transcript' | 'certificate'>('resume');
  const [rawPasteText, setRawPasteText] = useState('');
  const [parsing, setParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setName(profile.name || '');
      setUniversity(profile.university || '');
      setMajor(profile.major || '');
      setGraduationYear(profile.graduationYear || '2027');
      setTargetRole(profile.targetRole || '');
      setHeadline(profile.headline || '');
      setBio(profile.bio || '');
      setGithubUrl(profile.githubUrl || '');
      setLinkedinUrl(profile.linkedinUrl || '');
      setPortfolioUrl(profile.portfolioUrl || '');
      setSkills(profile.skills || []);
    }
  }, [profile]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) {
      await signInWithGoogle();
      return;
    }
    setSaving(true);
    setSaveNote(null);
    setSaveError(null);
    try {
      await apiFetch('/api/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          name,
          university,
          major,
          graduationYear,
          targetRole,
          headline,
          bio,
          githubUrl,
          linkedinUrl,
          portfolioUrl,
          skills,
          onboardingCompleted: true,
        }),
      });
      await onRefreshWorkspace();
      setSaveNote('Professional identity saved to PostgreSQL.');
    } catch (err: unknown) {
      setSaveError(formatApiError(err, 'Unable to save profile.'));
    } finally {
      setSaving(false);
    }
  };

  const addSkill = () => {
    const trimmed = newSkillName.trim();
    if (!trimmed) return;
    if (skills.some((s) => s.name.toLowerCase() === trimmed.toLowerCase())) return;
    setSkills((prev) => [
      ...prev,
      { name: trimmed, level: newSkillLevel, category: 'Technical' },
    ]);
    setNewSkillName('');
  };

  const removeSkill = (skillName: string) => {
    setSkills((prev) => prev.filter((s) => s.name !== skillName));
  };

  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputEl = e.currentTarget;
    const file = inputEl.files?.[0];
    if (!file) return;
    if (!firebaseUser) {
      inputEl.value = '';
      await signInWithGoogle();
      return;
    }
    setParsing(true);
    setParseError(null);
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read file.'));
        reader.readAsDataURL(file);
      });

      await apiFetch('/api/documents/parse', {
        method: 'POST',
        body: JSON.stringify({
          fileName: file.name,
          docType,
          fileBase64: base64,
        }),
      });
      await onRefreshWorkspace();
    } catch (err: unknown) {
      setParseError(formatApiError(err, 'Unable to parse PDF.'));
    } finally {
      inputEl.value = '';
      setParsing(false);
    }
  };

  const handleParseRawText = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rawPasteText.trim()) return;
    if (!firebaseUser) {
      await signInWithGoogle();
      return;
    }
    setParsing(true);
    setParseError(null);
    try {
      await apiFetch('/api/documents/parse', {
        method: 'POST',
        body: JSON.stringify({
          fileName: `${docType}-pasted.txt`,
          docType,
          rawText: rawPasteText,
        }),
      });
      setRawPasteText('');
      await onRefreshWorkspace();
    } catch (err: unknown) {
      setParseError(formatApiError(err, 'Unable to analyze text.'));
    } finally {
      setParsing(false);
    }
  };

  if (!firebaseUser) {
    return (
      <div className="rounded-xl border border-slate-200/80 bg-white/86 backdrop-blur-md p-8 text-center dark:border-slate-800/80 dark:bg-slate-900/74">
        <FileText className="mx-auto h-9 w-9 text-slate-400" />
        <h1 className="mt-3 text-xl font-bold text-slate-900 dark:text-slate-100">
          Professional Identity & PDF Resume Intelligence
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-600 dark:text-slate-400">
          Sign in with Google to upload your PDF resume, transcript, or certificates, extract verified skills automatically, and receive structured AI feedback.
        </p>
        <button
          type="button"
          onClick={signInWithGoogle}
          className="mt-5 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
        >
          Sign in with Google
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="border-b border-slate-200 pb-6 dark:border-slate-800">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          06. Professional Identity & File Processing
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Resume parsing, verified skills, and student profile
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
          Upload PDF resumes, academic transcripts, or certificates to extract skills with pdf-parse and receive structured Gemini feedback.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
        {/* Left: Profile & Skills Form */}
        <form
          onSubmit={handleSaveProfile}
          className="space-y-5 rounded-xl border border-slate-200/80 bg-white/86 backdrop-blur-md p-6 dark:border-slate-800/80 dark:bg-slate-900/74"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3.5 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Identity Details
            </h2>
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
              {profile?.planTier === 'pro' ? 'Pro Tier' : 'Free Tier'}
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Full Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Target Career Role
              </label>
              <input
                type="text"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                University
              </label>
              <input
                type="text"
                value={university}
                onChange={(e) => setUniversity(e.target.value)}
                placeholder="e.g. NUS / UC Berkeley"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Major / Degree
              </label>
              <input
                type="text"
                value={major}
                onChange={(e) => setMajor(e.target.value)}
                placeholder="e.g. Computer Science"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Graduation Year
              </label>
              <input
                type="text"
                value={graduationYear}
                onChange={(e) => setGraduationYear(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Professional Headline
            </label>
            <input
              type="text"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Engineering & Career Bio
            </label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Summarize your technical interests, coursework, and what you want to build..."
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                GitHub URL
              </label>
              <input
                type="url"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                placeholder="https://github.com/..."
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                LinkedIn URL
              </label>
              <input
                type="url"
                value={linkedinUrl}
                onChange={(e) => setLinkedinUrl(e.target.value)}
                placeholder="https://linkedin.com/in/..."
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Portfolio URL
              </label>
              <input
                type="url"
                value={portfolioUrl}
                onChange={(e) => setPortfolioUrl(e.target.value)}
                placeholder="https://..."
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>

          {/* Skills Inventory */}
          <div className="space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
            <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Skills Inventory ({skills.length})
            </h3>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={newSkillName}
                onChange={(e) => setNewSkillName(e.target.value)}
                placeholder="Add skill (e.g. pgvector, Rust)"
                className="flex-1 min-w-[160px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
              />
              <select
                value={newSkillLevel}
                onChange={(e) => setNewSkillLevel(e.target.value as SkillItem['level'])}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
              <button
                type="button"
                onClick={addSkill}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </div>

            <div className="divide-y divide-slate-100 rounded-lg border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
              {skills.map((s) => (
                <div
                  key={s.name}
                  className="flex items-center justify-between px-3.5 py-2 text-xs"
                >
                  <div>
                    <span className="font-medium text-slate-900 dark:text-slate-100">
                      {s.name}
                    </span>{' '}
                    <span className="text-slate-500 dark:text-slate-400">
                      · {s.level}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeSkill(s.name)}
                    className="text-slate-400 hover:text-red-600"
                    aria-label={`Remove ${s.name}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <AnimatePresence>
          {saveError && (
            <motion.p
              variants={panelRevealVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="text-xs text-red-600 dark:text-red-400"
            >
              {saveError}
            </motion.p>
          )}
          {saveNote && (
            <motion.p
              variants={panelRevealVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="text-xs text-emerald-700 dark:text-emerald-400"
            >
              {saveNote}
            </motion.p>
          )}
          </AnimatePresence>

          <div className="flex justify-end">
            <motion.button
              whileTap={{ scale: 0.97 }}
              transition={FAST_TRANSITION}
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save Identity'}
            </motion.button>
          </div>
        </form>

        {/* Right: PDF Resume / Transcript / Certificate Parser + Feedback */}
        <div className="space-y-6">
          <div className="space-y-4 rounded-xl border border-slate-200/80 bg-white/86 backdrop-blur-md p-6 dark:border-slate-800/80 dark:bg-slate-900/74">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Document Extraction & Resume Review
            </h2>

            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-950">
              {(['resume', 'transcript', 'certificate'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setDocType(t)}
                  className={`flex-1 rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                    docType === t
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center transition-colors hover:border-blue-400 dark:border-slate-700 dark:bg-slate-950">
              <FileUp className="h-6 w-6 text-slate-400" />
              <span className="mt-2 text-xs font-medium text-slate-700 dark:text-slate-200">
                {parsing
                  ? 'Extracting text and running Gemini analysis...'
                  : `Upload ${docType} PDF`}
              </span>
              <span className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Processed server-side with pdf-parse
              </span>
              <input
                type="file"
                accept="application/pdf"
                disabled={parsing}
                onChange={handlePdfUpload}
                className="hidden"
              />
            </label>

            <form onSubmit={handleParseRawText} className="space-y-2.5">
              <textarea
                rows={4}
                value={rawPasteText}
                onChange={(e) => setRawPasteText(e.target.value)}
                placeholder={`Or paste ${docType} text directly...`}
                className="w-full rounded-lg border border-slate-200 bg-white p-3 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
              />
              <button
                type="submit"
                disabled={parsing || !rawPasteText.trim()}
                className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
              >
                {parsing ? 'Analyzing...' : `Analyze Pasted ${docType}`}
              </button>
            </form>

            {parseError && (
              <p className="text-xs text-red-600 dark:text-red-400">{parseError}</p>
            )}
          </div>

          <AnimatePresence>
          {profile?.resumeFeedback && (
            <motion.div
              variants={panelRevealVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="space-y-4 rounded-xl border border-slate-200/80 bg-white/86 backdrop-blur-md p-6 dark:border-slate-800/80 dark:bg-slate-900/74"
            >
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                AI Resume Feedback
              </h3>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {profile.resumeFeedback.summary}
              </p>

              <div className="space-y-2 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
                <p className="font-medium text-emerald-700 dark:text-emerald-400">
                  Strengths
                </p>
                <ul className="list-disc space-y-1 pl-4 text-slate-600 dark:text-slate-400">
                  {profile.resumeFeedback.strengths.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
                <p className="font-medium text-amber-700 dark:text-amber-400">
                  Recommended Improvements
                </p>
                <ul className="list-disc space-y-1 pl-4 text-slate-600 dark:text-slate-400">
                  {profile.resumeFeedback.improvements.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>

              <div className="space-y-1.5 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
                <p className="font-medium text-slate-900 dark:text-slate-100">
                  Impact Bullet Rewrite Example
                </p>
                <p className="rounded-lg bg-slate-50 p-3 font-mono text-xs text-slate-700 dark:bg-slate-950 dark:text-slate-300">
                  {profile.resumeFeedback.impactRewriteExample}
                </p>
              </div>
            </motion.div>
          )}
          </AnimatePresence>

          {documents.length > 0 && (
            <div className="rounded-xl border border-slate-200/80 bg-white/86 backdrop-blur-md p-5 dark:border-slate-800/80 dark:bg-slate-900/74">
              <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                Processed Documents ({documents.length})
              </h3>
              <div className="mt-2.5 divide-y divide-slate-100 dark:divide-slate-800">
                {documents.map((d) => (
                  <div
                    key={d.id}
                    className="flex items-center justify-between py-2 text-xs"
                  >
                    <span className="truncate font-medium text-slate-700 dark:text-slate-200">
                      {d.fileName}
                    </span>
                    <span className="shrink-0 text-slate-500">
                      {d.docType} · {new Date(d.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
