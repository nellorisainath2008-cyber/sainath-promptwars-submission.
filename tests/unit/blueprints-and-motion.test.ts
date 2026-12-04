import { describe, expect, it } from 'vitest';
import { CAREER_ROADMAP_BLUEPRINTS } from '../../src/data/careerRoadmapBlueprints.ts';
import {
  FAST_TRANSITION,
  SPRING_SNAPPY,
  cardContainerVariants,
  cardItemVariants,
  panelRevealVariants,
  sectionTransitionVariants,
} from '../../src/lib/motionPresets.ts';

describe('career blueprints & motion presets integrity', () => {
  it('validates all 24 career roadmap blueprints have unique slugs and complete milestones', () => {
    expect(CAREER_ROADMAP_BLUEPRINTS.length).toBeGreaterThanOrEqual(24);
    const slugs = new Set<string>();

    for (const bp of CAREER_ROADMAP_BLUEPRINTS) {
      expect(bp.slug).toBeTruthy();
      expect(slugs.has(bp.slug)).toBe(false);
      slugs.add(bp.slug);

      expect(bp.title.trim().length).toBeGreaterThan(2);
      expect(bp.domain.trim().length).toBeGreaterThan(2);
      expect(bp.summary.trim().length).toBeGreaterThan(15);
      expect(bp.medianSalary).toMatch(/\$/);
      expect(bp.coreSkills.length).toBeGreaterThanOrEqual(3);
      expect(bp.estimatedWeeks).toBeGreaterThanOrEqual(4);
      expect(bp.milestones.length).toBeGreaterThanOrEqual(4);

      for (const m of bp.milestones) {
        expect(m.phase).toBeTruthy();
        expect(m.title).toBeTruthy();
        expect(m.description).toBeTruthy();
        expect(m.estimatedHours).toBeGreaterThan(0);
        expect(m.dueDate).toBeTruthy();
      }
    }
  });

  it('exports valid reduced-latency motion transitions and variants', () => {
    expect(FAST_TRANSITION.duration).toBeLessThanOrEqual(0.3);
    expect(SPRING_SNAPPY.type).toBe('spring');
    expect(sectionTransitionVariants).toHaveProperty('initial');
    expect(sectionTransitionVariants).toHaveProperty('animate');
    expect(sectionTransitionVariants).toHaveProperty('exit');
    expect(panelRevealVariants).toHaveProperty('animate');
    expect(cardContainerVariants).toHaveProperty('visible');
    expect(cardItemVariants).toHaveProperty('visible');
  });
});
