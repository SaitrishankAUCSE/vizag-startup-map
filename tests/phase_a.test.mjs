import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import {
  generateEventIcs,
  formatIstIcsDateTime,
  isEventUpcoming,
  isEventThisWeek,
} from '../src/lib/events/ics.ts';
import {
  createNewsletterToken,
  verifyNewsletterToken,
} from '../src/lib/newsletter/provider.ts';
import { classifyJobExplicitly } from '../src/lib/jobs/classify.ts';
import {
  detectClosedPostingSignals,
  extractJsonLdJobPostings,
  fuzzyTitleMatch,
} from '../src/lib/jobs/parser.ts';
import { checkRateLimit } from '../src/lib/security/rateLimit.ts';

test('Phase A2: ICS generation includes Asia/Kolkata timezone and escaped fields', () => {
  const sampleEvent = {
    id: 'evt-1',
    title: 'Vizag AI Demo Day, 2026',
    slug: 'vizag-ai-demo-day',
    type: 'demo_day',
    start_at: '2026-12-10T04:30:00.000Z', // 10:00 AM IST
    end_at: '2026-12-10T07:30:00.000Z', // 01:00 PM IST
    timezone: 'Asia/Kolkata',
    venue_name: 'a-Hub, Andhra University',
    address: 'Maddilapalem, Visakhapatnam',
    lat: 17.73,
    lng: 83.32,
    organizer_name: 'AU a-Hub',
    official_url: 'https://a-hub.co/demo-day',
    cost_text: 'Free',
    short_description: 'Annual DeepTech startup demo day in Visakhapatnam.',
    source_url: 'https://a-hub.co/demo-day',
    status: 'approved',
    created_at: '2026-12-01T00:00:00.000Z',
  };

  assert.equal(formatIstIcsDateTime(sampleEvent.start_at), '20261210T100000');
  const ics = generateEventIcs(sampleEvent);
  assert.ok(ics.includes('BEGIN:VCALENDAR'));
  assert.ok(ics.includes('TZID:Asia/Kolkata'));
  assert.ok(ics.includes('DTSTART;TZID=Asia/Kolkata:20261210T100000'));
  assert.ok(ics.includes('DTEND;TZID=Asia/Kolkata:20261210T130000'));
  assert.ok(ics.includes('SUMMARY:Vizag AI Demo Day\\, 2026'));
  assert.ok(ics.includes('STATUS:CONFIRMED'));

  const cancelledIcs = generateEventIcs({ ...sampleEvent, status: 'cancelled' });
  assert.ok(cancelledIcs.includes('STATUS:CANCELLED'));
  assert.ok(cancelledIcs.includes('[CANCELLED]'));
});

test('Phase A2: Event date handling hides events 24h after end_at', () => {
  const now = new Date('2026-12-10T12:00:00.000Z').getTime();

  const stillWithin24h = {
    start_at: '2026-12-09T10:00:00.000Z',
    end_at: '2026-12-09T14:00:00.000Z', // 22 hours before now
    status: 'approved',
  };
  assert.equal(isEventUpcoming(stillWithin24h, now), true);

  const past24h = {
    start_at: '2026-12-08T10:00:00.000Z',
    end_at: '2026-12-09T10:00:00.000Z', // 26 hours before now
    status: 'approved',
  };
  assert.equal(isEventUpcoming(past24h, now), false);

  const inThreeDays = {
    start_at: '2026-12-13T10:00:00.000Z',
    end_at: '2026-12-13T13:00:00.000Z',
    status: 'approved',
  };
  assert.equal(isEventThisWeek(inThreeDays, now), true);
  assert.equal(isEventThisWeek({ ...inThreeDays, status: 'cancelled' }, now), false);
});

test('Phase A3: Newsletter double opt-in & unsubscribe tokens verify and reject tampering', () => {
  const confirmToken = createNewsletterToken('founder@vizag.io', 'confirm');
  const validConfirm = verifyNewsletterToken(confirmToken, 'confirm');
  assert.equal(validConfirm.valid, true);
  assert.equal(validConfirm.email, 'founder@vizag.io');

  // Wrong purpose rejected
  assert.equal(verifyNewsletterToken(confirmToken, 'unsubscribe').valid, false);

  // Tampered token rejected
  const tampered = confirmToken.slice(0, -3) + 'xyz';
  assert.equal(verifyNewsletterToken(tampered, 'confirm').valid, false);

  const unsubToken = createNewsletterToken('founder@vizag.io', 'unsubscribe');
  const validUnsub = verifyNewsletterToken(unsubToken, 'unsubscribe');
  assert.equal(validUnsub.valid, true);
  assert.equal(validUnsub.email, 'founder@vizag.io');
});

test('Phase A4: Explicit job classifier sets values ONLY from explicit signals and defaults to unknown', () => {
  const internJob = classifyJobExplicitly({
    title: 'Software Engineering Intern',
    locationText: 'Visakhapatnam (Remote)',
  });
  assert.equal(internJob.employment_type, 'internship');
  assert.equal(internJob.experience_level, 'fresher');
  assert.equal(internJob.work_mode, 'remote');

  const ambiguousJob = classifyJobExplicitly({
    title: 'Backend Developer',
    locationText: 'Rushikonda IT Park, Visakhapatnam',
  });
  assert.equal(ambiguousJob.employment_type, 'unknown');
  assert.equal(ambiguousJob.experience_level, 'unknown');
  assert.equal(ambiguousJob.work_mode, 'unknown');

  const founderMarked = classifyJobExplicitly({
    title: 'Product Associate',
    fresherFriendly: true,
  });
  assert.equal(founderMarked.experience_level, 'fresher');
});

test('Live Job Verifier Parser: detects closed postings, parses JSON-LD JobPosting, and fuzzy-matches titles', () => {
  assert.equal(detectClosedPostingSignals('', 404).closed, true);
  assert.equal(
    detectClosedPostingSignals('<html><body>Sorry, this position has been filled.</body></html>', 200).closed,
    true
  );
  assert.equal(
    detectClosedPostingSignals('<html><body>Apply now for Firmware Engineer</body></html>', 200).closed,
    false
  );

  const html = `
    <script type="application/ld+json">
      {
        "@context": "https://schema.org/",
        "@type": "JobPosting",
        "title": "Embedded Firmware Engineer",
        "url": "/careers/embedded-firmware",
        "employmentType": "FULL_TIME",
        "datePosted": "2026-12-01"
      }
    </script>
  `;
  const parsed = extractJsonLdJobPostings(html, 'https://example.com/careers');
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].title, 'Embedded Firmware Engineer');
  assert.equal(parsed[0].applyUrl, 'https://example.com/careers/embedded-firmware');

  assert.equal(fuzzyTitleMatch('BMS Firmware & Embedded Hardware Engineer', ['Embedded Firmware Engineer']), true);
  assert.equal(fuzzyTitleMatch('Marketing Manager', ['Embedded Firmware Engineer']), false);
});

test('Phase A1 & A5: Rate limiter blocks bursts and i18n/review.csv marks Telugu strings needs_review', () => {
  const key = `test-rate-${Date.now()}`;
  assert.equal(checkRateLimit(key, 2, 60_000).allowed, true);
  assert.equal(checkRateLimit(key, 2, 60_000).allowed, true);
  assert.equal(checkRateLimit(key, 2, 60_000).allowed, false);

  const csv = fs.readFileSync('i18n/review.csv', 'utf8');
  const lines = csv.trim().split('\n');
  assert.ok(lines.length > 50, 'i18n/review.csv should contain all translation keys');
  assert.ok(lines.slice(1).every((l) => l.endsWith(',needs_review')));
});
