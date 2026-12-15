import { describe, expect, it } from 'vitest';
import {
  calculateHolisticBalance,
  getDeepReflectionProgress,
  HOLISTIC_SEVEN_DIMENSIONS,
  THEMATIC_REFLECTIONS,
} from './deepReflections';
import {
  buildCommitmentsIcs,
  computeCommitmentStreak,
  DEFAULT_WEARABLE_CONFIG,
  getDueReminders,
  getWeeklyCompletionCount,
  isWithinQuietHours,
  WEARABLE_SUPPORT_MATRIX,
  type PersonalCommitment,
} from './commitments';
import { generateInviteCode, mergeCommunityCircles, STARTER_COMMUNITY_CIRCLES } from './community';
import { mergeArticles, STARTER_COMPANION_ARTICLES, type CompanionArticle } from './mediaLibrary';
import { computePlatformStats, STARTER_PLATFORM_DOCS } from './platformAdmin';

describe('7-Dimension & Thematic Reflections', () => {
  it('covers all 7 holistic dimensions and completes 7/7 deep modules including physical & spiritual core', () => {
    expect(HOLISTIC_SEVEN_DIMENSIONS).toHaveLength(7);
    const progress = getDeepReflectionProgress();
    expect(progress.total).toBe(7);
    expect(progress.completed).toBe(7);
    expect(progress.flagshipCount).toBe(2);
    expect(HOLISTIC_SEVEN_DIMENSIONS.slice(0, 2).map((d) => d.id)).toEqual(['physical', 'spiritual']);
  });

  it('includes burnout, anger, and marriage thematic reflections with prompts', () => {
    expect(THEMATIC_REFLECTIONS.map((t) => t.id)).toEqual(['burnout', 'anger', 'marriage']);
    for (const module of THEMATIC_REFLECTIONS) {
      expect(module.promptsId.length).toBeGreaterThanOrEqual(4);
      expect(module.promptsEn.length).toBeGreaterThanOrEqual(4);
    }
  });

  it('computes holistic balance strongest and weakest dimension accurately', () => {
    const result = calculateHolisticBalance({
      physical: 2,
      spiritual: 5,
      emotional: 3,
      intellectual: 4,
      vocational: 4,
      financial: 3,
      relational: 4,
    });
    expect(result.strongest.id).toBe('spiritual');
    expect(result.needsCare.id).toBe('physical');
    expect(result.average).toBe(3.6);
  });
});

describe('Personal Commitments, Reminders & Smartwatch Support', () => {
  const sampleCommitment: PersonalCommitment = {
    id: 'cmt-1',
    title: 'Refleksi pagi 10 menit',
    note: 'Sebelum cek pesan kerja',
    dimension: 'PURPOSE',
    cadence: 'weekdays',
    reminderTime: '07:30',
    reminderEnabled: true,
    sendToSmartwatch: true,
    targetDaysPerWeek: 5,
    completedDates: ['2026-12-12', '2026-12-13', '2026-12-14'],
    createdAt: 1,
    updatedAt: 1,
  };

  it('computes streaks and 7-day completion counts cleanly', () => {
    expect(computeCommitmentStreak(sampleCommitment.completedDates, '2026-12-14')).toBe(3);
    expect(computeCommitmentStreak(sampleCommitment.completedDates, '2026-12-15')).toBe(3);
    expect(getWeeklyCompletionCount(sampleCommitment.completedDates, '2026-12-15')).toBe(3);
  });

  it('respects overnight quiet hours and weekday cadence for reminders', () => {
    expect(isWithinQuietHours('23:15', '22:00', '06:00')).toBe(true);
    expect(isWithinQuietHours('05:30', '22:00', '06:00')).toBe(true);
    expect(isWithinQuietHours('07:30', '22:00', '06:00')).toBe(false);

    // Tuesday 2026-12-15 07:30 -> due
    const tuesdayDue = getDueReminders([sampleCommitment], new Date(2026, 11, 15, 7, 30), DEFAULT_WEARABLE_CONFIG);
    expect(tuesdayDue).toHaveLength(1);

    // Sunday 2026-12-13 07:30 -> weekday-only commitment should not fire
    const sundayDue = getDueReminders([sampleCommitment], new Date(2026, 11, 13, 7, 30), DEFAULT_WEARABLE_CONFIG);
    expect(sundayDue).toHaveLength(0);
  });

  it('exports valid ICS calendar reminders and lists Amazfit as active primary watch', () => {
    const ics = buildCommitmentsIcs([sampleCommitment], '2026-12-15');
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('SUMMARY:[Level Up] Refleksi pagi 10 menit');
    expect(ics).toContain('RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR');
    expect(WEARABLE_SUPPORT_MATRIX.find((b) => b.brand === 'amazfit')?.status).toBe('active');
    expect(WEARABLE_SUPPORT_MATRIX.find((b) => b.brand === 'garmin')?.status).toBe('research');
    expect(WEARABLE_SUPPORT_MATRIX.find((b) => b.brand === 'apple_watch')?.status).toBe('research');
  });
});

describe('Community, Media Library & Admin Platform Stats', () => {
  it('merges starter and cloud articles while excluding unpublished drafts', () => {
    const draftCloud: CompanionArticle = {
      ...STARTER_COMPANION_ARTICLES[0],
      id: 'art-draft-secret',
      status: 'draft',
      source: 'cloud',
      updatedAt: Date.now(),
    };
    const publishedCloud: CompanionArticle = {
      ...STARTER_COMPANION_ARTICLES[0],
      id: 'art-published-new',
      titleId: 'Artikel Baru',
      status: 'published',
      source: 'cloud',
      updatedAt: Date.now(),
    };
    const merged = mergeArticles([draftCloud, publishedCloud]);
    expect(merged.some((a) => a.id === 'art-draft-secret')).toBe(false);
    expect(merged.some((a) => a.id === 'art-published-new')).toBe(true);
  });

  it('generates readable invite codes and merges community circles cleanly', () => {
    const code = generateInviteCode('Ride to Thrive');
    expect(code).toMatch(/^RIDETO-[A-Z0-9]{4}$/);
    const merged = mergeCommunityCircles([], []);
    expect(merged.length).toBe(STARTER_COMMUNITY_CIRCLES.length);
  });

  it('aggregates platform admin statistics accurately', () => {
    const stats = computePlatformStats({
      totalUsers: 42,
      organizations: [
        {
          id: 'org-1',
          name: 'PT Sehat',
          sector: 'Tech',
          program: 'thrive_at_work',
          seatQuota: 50,
          activeMembers: 20,
          contactEmail: 'hr@sehat.id',
          status: 'active',
          updatedAt: 1,
        },
      ],
      facilitators: [
        {
          id: 'fac-1',
          name: 'Budi',
          email: 'budi@sehat.id',
          organizationId: 'org-1',
          organizationName: 'PT Sehat',
          specialties: ['PURPOSE'],
          status: 'active',
          bio: 'Coach',
          updatedAt: 1,
        },
      ],
      articles: [...STARTER_COMPANION_ARTICLES],
      docs: [...STARTER_PLATFORM_DOCS],
      registrations: [
        {
          id: 'r1',
          program: 'thrive_at_work',
          applicantName: 'A',
          applicantEmail: 'a@x.com',
          organizationName: 'Org A',
          roleTitle: 'Lead',
          notes: '',
          status: 'pending',
          createdAt: 1,
          updatedAt: 1,
        },
        {
          id: 'r2',
          program: 'ride_to_thrive',
          applicantName: 'B',
          applicantEmail: 'b@x.com',
          organizationName: 'RTT',
          roleTitle: 'Rider',
          rttTargetKm: 120,
          notes: '',
          status: 'approved',
          createdAt: 1,
          updatedAt: 1,
        },
      ],
    });
    expect(stats.totalUsers).toBe(42);
    expect(stats.activeOrganizations).toBe(1);
    expect(stats.activeFacilitators).toBe(1);
    expect(stats.thriveAtWorkRegistrations).toBe(1);
    expect(stats.rideToThriveRegistrations).toBe(1);
    expect(stats.pendingRegistrations).toBe(1);
    expect(stats.deepDimensionsReady).toBe(7);
  });
});
