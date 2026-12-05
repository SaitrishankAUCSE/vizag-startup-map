import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  isWorkingDay,
  addWorkingDays,
  countWorkingDaysBetween,
  getSlaStatus,
} from '../src/lib/verification/sla.ts';
import {
  extractDomain,
  extractEmailDomain,
  isFreeEmailDomain,
  evaluateEarlyStageFraudFlags,
  isProbationActive,
  shouldEndProbation,
  canPostJobDuringProbation,
  needsNinetyDayRecheck,
} from '../src/lib/verification/earlyStage.ts';
import {
  validateCIN,
  validateLLPIN,
  validateGSTIN,
  checkCinGstinConsistency,
} from '../src/lib/verification/govId.ts';

describe('Working-day SLA calculations', () => {
  test('skips Saturday, Sunday, and configured holidays', () => {
    const fri = new Date('2026-01-23T05:00:00.000Z');
    const expected = addWorkingDays(fri, 3);
    assert.equal(expected.toISOString().slice(0, 10), '2026-01-29');
    assert.equal(isWorkingDay(new Date('2026-01-26T05:00:00.000Z')), false);
    assert.equal(isWorkingDay(new Date('2026-01-24T05:00:00.000Z')), false);
  });

  test('rolls cleanly across month end', () => {
    const thu = new Date('2026-01-29T05:00:00.000Z');
    const expected = addWorkingDays(thu, 3);
    assert.equal(expected.toISOString().slice(0, 10), '2026-02-03');
  });

  test('computes on_time, due_today, and overdue states', () => {
    const submitted = '2026-03-02T05:00:00.000Z';
    assert.equal(
      getSlaStatus(submitted, new Date('2026-03-04T05:00:00.000Z'), 3).state,
      'on_time'
    );
    assert.equal(
      getSlaStatus(submitted, new Date('2026-03-05T05:00:00.000Z'), 3).state,
      'due_today'
    );
    assert.equal(
      getSlaStatus(submitted, new Date('2026-03-06T05:00:00.000Z'), 3).state,
      'overdue'
    );
    assert.equal(
      countWorkingDaysBetween(new Date(submitted), new Date('2026-03-06T05:00:00.000Z')),
      4
    );
  });
});

describe('CIN, LLPIN, GSTIN & consistency checks', () => {
  test('validates CIN and extracts incorporation year', () => {
    const res = validateCIN('U72900AP2022PTC123456');
    assert.equal(res.valid, true);
    assert.equal(res.details?.incorporationYear, 2022);
    assert.equal(res.details?.isAndhraPradesh, true);
  });

  test('validates LLPIN format AAA-1234', () => {
    assert.equal(validateLLPIN('AAZ-1234').valid, true);
    assert.equal(validateLLPIN('AA1-1234').valid, false);
  });

  test('validates GSTIN checksum and checks entity consistency', () => {
    assert.equal(validateGSTIN('37AABCU9603R1ZM').valid, true);
    assert.equal(validateGSTIN('37AABCU9603R1Z0').valid, false);
    const mismatch = checkCinGstinConsistency('cin', '37AABFP9603R1Z5');
    assert.equal(mismatch.consistent, false);
    const match = checkCinGstinConsistency('llpin', '37AABFP9603R1Z5');
    assert.equal(match.consistent, true);
  });
});

describe('Early-stage domain, fraud flags, probation, job limit, 90-day recheck', () => {
  test('extracts domains and blocks free email providers', () => {
    assert.equal(extractDomain('https://www.baylogic.in/about'), 'baylogic.in');
    assert.equal(extractEmailDomain('founder@baylogic.in'), 'baylogic.in');
    assert.equal(isFreeEmailDomain('user@gmail.com'), true);
    assert.equal(isFreeEmailDomain('founder@baylogic.in'), false);
  });

  test('generates plain-language fraud flags', () => {
    const flags = evaluateEarlyStageFraudFlags({
      founderEmail: 'user@gmail.com',
      websiteUrl: 'https://baylogic.in',
      activityProofUrl: 'https://github.com/baylogic',
      websiteHttpStatus: 200,
      websiteText: 'Coming soon',
      existingDomains: ['baylogic.in'],
      existingFounderEmails: ['user@gmail.com'],
      existingActivityUrls: ['https://github.com/baylogic'],
      existingEarlyStageByFounderCount: 1,
      submissionsFromIpToday: 3,
    });
    assert.ok(flags.some((f) => f.toLowerCase().includes('free or disposable')));
    assert.ok(flags.some((f) => f.toLowerCase().includes('does not match')));
    assert.ok(flags.some((f) => f.toLowerCase().includes('website domain')));
    assert.ok(flags.some((f) => f.toLowerCase().includes('very little text')));
    assert.ok(flags.some((f) => f.toLowerCase().includes('already has an early-stage')));
  });

  test('enforces 30-day probation and max 3 active jobs', () => {
    const future = new Date(Date.now() + 10 * 86400000).toISOString();
    const past = new Date(Date.now() - 2 * 86400000).toISOString();

    const activeProbationListing = {
      listing_tier: 'early_stage',
      probation_until: future,
      probation_ended: false,
    };
    assert.equal(isProbationActive(activeProbationListing), true);
    assert.equal(canPostJobDuringProbation(activeProbationListing, 2).allowed, true);
    assert.equal(canPostJobDuringProbation(activeProbationListing, 3).allowed, false);

    const expiredProbationListing = {
      listing_tier: 'early_stage',
      probation_until: past,
      probation_ended: false,
      consecutive_website_failures: 0,
    };
    assert.equal(shouldEndProbation(expiredProbationListing, 0), true);
    assert.equal(shouldEndProbation(expiredProbationListing, 1), false);
  });

  test('triggers 90-day re-check after 90 days', () => {
    const recent = new Date(Date.now() - 10 * 86400000).toISOString();
    const old = new Date(Date.now() - 95 * 86400000).toISOString();

    assert.equal(
      needsNinetyDayRecheck({ last_recheck_at: recent }),
      false
    );
    assert.equal(
      needsNinetyDayRecheck({ last_recheck_at: old }),
      true
    );
  });
});
