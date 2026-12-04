import { describe, expect, it } from 'vitest';
import { ECOSYSTEM_NODES, PERSONA_PATHS, PUBLIC_NAV_LINKS } from './homepageContent';
import { aspirations, growthDimensions, growthFaq, growthFeatures, growthPersonas, growthSteps, previewActivities } from './publicGrowthCopy';
import { DEVELOPMENT_DIMENSIONS } from '../engine/v2/dimensions';
import { PROFESSIONS_DB } from './professions';
import { featureAvailability } from '../components/homepage/ProductPreview';
import { activityMessage } from './journeyCopy';
import { I18N } from './i18n';

describe('Level Up public growth experience', () => {
  it('represents the seven application dimensions, each in both languages', () => {
    expect(new Set(Object.keys(growthDimensions))).toEqual(new Set(DEVELOPMENT_DIMENSIONS.map(({ id }) => id)));
    expect(Object.values(growthDimensions).every((row) => row.length === 4 && row.every(Boolean))).toBe(true);
  });

  it('provides bilingual aspiration, activity, journey, FAQ, and navigation content', () => {
    expect(aspirations).toHaveLength(10);
    expect(growthSteps).toHaveLength(4);
    for (const [id, en] of [...aspirations, ...previewActivities, ...growthSteps.map((step) => step.description), ...growthFaq.map((item) => item.a)]) {
      expect(id).toBeTruthy();
      expect(en).toBeTruthy();
      expect(en).not.toBe(id);
    }
    expect(PUBLIC_NAV_LINKS.every((item) => item.href.startsWith('#') && item.labelEn)).toBe(true);
  });

  it('discloses rollout dependencies without promising access to planned features', () => {
    for (const key of ['academy', 'businessStudio'] as const) {
      const feature = growthFeatures.find((item) => item.flag === key)!;
      expect(featureAvailability('id', feature)).toBe('Akses sesuai peluncuran');
      expect(featureAvailability('en', feature)).toBe('Rollout-dependent access');
    }
    const community = growthFeatures.find(({ id }) => id === 'community')!;
    expect(featureAvailability('en', community)).toBe('Coming soon');
  });

  it('keeps every existing persona preset reachable and covers multiple life situations', () => {
    const presetIds = new Set(PROFESSIONS_DB.map((profession) => profession.id));
    expect(growthPersonas.map((persona) => persona.preset).filter(Boolean).sort()).toEqual(PERSONA_PATHS.map(({ id }) => id).sort());
    for (const persona of PERSONA_PATHS) expect(presetIds.has(persona.professionPresetId)).toBe(true);
    expect(growthPersonas.find(({ id }) => id === 'returning')?.returning).toBe(true);
    expect(growthPersonas.some(({ id }) => id === 'fitness')).toBe(true);
    expect(growthPersonas.some(({ id }) => id === 'rest')).toBe(true);
  });

  it('keeps links to both ecosystem sites', () => {
    expect(ECOSYSTEM_NODES.map(({ href }) => href)).toEqual([
      'https://sociopreneur.online',
      'https://socioline.sociopreneur.online',
    ]);
  });
});

describe('situational copy', () => {
  it('has Indonesian and English copy for every key', () => {
    expect(Object.keys(I18N.id).sort()).toEqual(Object.keys(I18N.en).sort());
  });

  it('keeps empty, first, partially completed and fully completed states distinct', () => {
    expect(activityMessage(0, 0)).toBe('noActivities');
    expect(activityMessage(0, 4)).toBe('noActivities');
    expect(activityMessage(1, 4)).toBe('firstActivity');
    expect(activityMessage(2, 4)).toBe('remainingActivities');
    expect(activityMessage(1, 1)).toBe('allActivities');
    expect(activityMessage(4, 4)).toBe('allActivities');
  });
});
