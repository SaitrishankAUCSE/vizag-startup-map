import type { ExperienceLevel, JobEmploymentType, WorkMode } from '@/types';

export interface ExplicitJobClassification {
  experience_level: ExperienceLevel;
  employment_type: JobEmploymentType;
  work_mode: WorkMode;
  classification_reason: {
    experience_level: string;
    employment_type: string;
    work_mode: string;
  };
}

/**
 * Classify job experience_level, employment_type, and work_mode ONLY when
 * explicitly stated by the title, feed metadata, or founder selection.
 * Defaults strictly to "unknown" — never guesses.
 */
export function classifyJobExplicitly(input: {
  title: string;
  locationText?: string | null;
  rawEmploymentType?: string | null;
  rawExperienceLevel?: string | null;
  rawWorkMode?: string | null;
  fresherFriendly?: boolean;
}): ExplicitJobClassification {
  const titleLower = (input.title || '').toLowerCase();
  const locLower = (input.locationText || '').toLowerCase();
  const rawEmpLower = (input.rawEmploymentType || '').toLowerCase();
  const rawExpLower = (input.rawExperienceLevel || '').toLowerCase();
  const rawModeLower = (input.rawWorkMode || '').toLowerCase();

  // 1. Employment Type
  let employment_type: JobEmploymentType = 'unknown';
  let empReason = 'Not explicitly specified in source';

  if (rawEmpLower.includes('intern') || /\bintern(ship)?\b/i.test(titleLower)) {
    employment_type = 'internship';
    empReason = rawEmpLower.includes('intern')
      ? 'Explicitly stated in source employment_type'
      : 'Title explicitly contains "Intern"';
  } else if (rawEmpLower.includes('contract') || /\bcontract(or)?\b/i.test(titleLower)) {
    employment_type = 'contract';
    empReason = 'Explicitly stated as Contract';
  } else if (rawEmpLower.includes('part') || /\bpart[- ]?time\b/i.test(titleLower)) {
    employment_type = 'part_time';
    empReason = 'Explicitly stated as Part-time';
  } else if (rawEmpLower === 'full_time' || rawEmpLower.includes('full-time') || rawEmpLower.includes('full time')) {
    employment_type = 'full_time';
    empReason = 'Explicitly stated in source employment_type';
  }

  // 2. Experience Level
  let experience_level: ExperienceLevel = 'unknown';
  let expReason = 'Not explicitly specified in source';

  if (
    rawExpLower === 'fresher' ||
    input.fresherFriendly === true ||
    /\b(fresher|freshers|graduate trainee|entry[- ]level|intern|internship|trainee)\b/i.test(titleLower)
  ) {
    experience_level = 'fresher';
    expReason =
      input.fresherFriendly === true
        ? 'Founder marked Fresher friendly'
        : rawExpLower === 'fresher'
        ? 'Explicitly stated in source'
        : 'Title explicitly mentions Fresher / Intern / Trainee';
  } else if (rawExpLower === 'junior' || /\b(junior|jr\.?|associate)\b/i.test(titleLower)) {
    experience_level = 'junior';
    expReason = rawExpLower === 'junior' ? 'Explicitly stated in source' : 'Title explicitly mentions Junior / Associate';
  } else if (
    rawExpLower === 'experienced' ||
    /\b(senior|sr\.?|lead|principal|staff|architect|manager|head of|director)\b/i.test(titleLower)
  ) {
    experience_level = 'experienced';
    expReason = rawExpLower === 'experienced' ? 'Explicitly stated in source' : 'Title explicitly mentions Senior / Lead / Manager';
  }

  // 3. Work Mode
  let work_mode: WorkMode = 'unknown';
  let modeReason = 'Not explicitly specified in source';

  if (
    rawModeLower === 'remote' ||
    /\b(remote|work from home|wfh|telecommute)\b/i.test(titleLower) ||
    /\b(remote|work from home|wfh|telecommute)\b/i.test(locLower)
  ) {
    work_mode = 'remote';
    modeReason = rawModeLower === 'remote' ? 'Explicitly stated in source' : 'Title or location explicitly mentions Remote';
  } else if (
    rawModeLower === 'hybrid' ||
    /\bhybrid\b/i.test(titleLower) ||
    /\bhybrid\b/i.test(locLower)
  ) {
    work_mode = 'hybrid';
    modeReason = rawModeLower === 'hybrid' ? 'Explicitly stated in source' : 'Title or location explicitly mentions Hybrid';
  } else if (
    rawModeLower === 'onsite' ||
    /\b(on-?site|in-?office)\b/i.test(titleLower) ||
    /\b(on-?site|in-?office)\b/i.test(locLower)
  ) {
    work_mode = 'onsite';
    modeReason = rawModeLower === 'onsite' ? 'Explicitly stated in source' : 'Title or location explicitly mentions On-site';
  }

  return {
    experience_level,
    employment_type,
    work_mode,
    classification_reason: {
      experience_level: expReason,
      employment_type: empReason,
      work_mode: modeReason,
    },
  };
}
