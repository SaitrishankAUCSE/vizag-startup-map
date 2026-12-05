/**
 * Feature flags & policy constants for Vizag Startup Map
 */

export const ALLOW_EARLY_STAGE = true;
export const REVIEW_SLA_DAYS = 3;

export const FEATURES = {
  // Core enabled features
  allowEarlyStage: ALLOW_EARLY_STAGE,
  reviewSlaDays: REVIEW_SLA_DAYS,
  landmarkDoodles: true,
  creatorCard: true,

  // Flagged-off optional features (hidden without deleting code)
  events: false,
  newsletter: false,
  teluguToggle: false,
  grantsAndSchemes: false,
  ecosystemReport: false,
  embedMap: false,
  openData: false,
  nearMe: false,
  pwa: false,
  founderSpotlight: false,
  boostAndProPayments: false,
  coastalTour: false,
  nightMode: false,
} as const;
