'use strict';

const RANGE_SAMPLE = {
  from: '2026-11-01',
  to: '2026-11-30',
  days: 30,
  granularity: 'day',
  historyDays: 365,
  historySince: '2025-12-01',
  clamped: false,
  projectId: null,
  memberId: null,
  bucketSince: null,
};

const STATS_SAMPLE = {
  range: RANGE_SAMPLE,
  findings: [],
  kpis: [
    { key: 'uploads', group: null, value: 42, previous: 30, spark: [1, 3], previousSpark: [0, 2] },
  ],
  records: [],
  downloadsBySource: [],
  bucketSeries: [],
};

const MEMBER_SAMPLE = {
  id: '0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4ab0',
  name: 'Ana García',
  email: 'ana@example.com',
  role: 'MEMBER',
  joinedAt: '2026-10-01T10:00:00.000Z',
  lastActiveAt: '2026-11-14T09:00:00.000Z',
  access: { all: false, buckets: 1, projects: 1, folders: 0, manage: 0, edit: 2, view: 0 },
};

const MEMBER_ACCESS_SAMPLE = {
  memberId: MEMBER_SAMPLE.id,
  role: 'MEMBER',
  all: false,
  buckets: [{ bucketId: '0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a60', name: 'Clients', level: 'EDIT' }],
  folders: [],
  projects: [],
  projectFolders: [],
};

const REMOVAL_IMPACT_SAMPLE = {
  rulesPaused: 1,
  links: 4,
  galleries: 1,
  inboxes: 0,
  embeds: 0,
  filesToRenew: 0,
  linksToRenew: 0,
  galleriesToRenew: 0,
  invitesToRenew: 0,
  bucketsConnected: 0,
  bucketsEditable: 0,
  recoveryKeySeen: false,
};

const ACCESS_ENTRY_SAMPLE = {
  memberId: MEMBER_SAMPLE.id,
  name: 'Ana García',
  email: 'ana@example.com',
  role: 'MEMBER',
  level: 'EDIT',
  source: 'GRANT',
  viaBucket: null,
  viaFolder: null,
  viaProject: null,
  alsoBuckets: [],
};

const INVITE_SAMPLE = {
  id: '0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4ad0',
  email: 'leo@example.com',
  role: 'MEMBER',
  status: 'PENDING',
  buckets: 1,
  projects: 0,
  folders: 0,
  expiresAt: '2026-11-21T09:00:00.000Z',
  createdAt: '2026-11-14T09:00:00.000Z',
  invitedBy: { id: MEMBER_SAMPLE.id, name: 'Ana García' },
};

const AI_DOCUMENT_SAMPLE = {
  id: '0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a76',
  kind: 'analyze',
  bucketId: '0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a60',
  fileId: '0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a61',
  name: 'Board brief.md',
  path: 'reports/Board brief.md',
  version: 1,
  createdAt: '2026-11-14T09:00:00.000Z',
  updatedAt: '2026-11-14T09:01:00.000Z',
};

const AI_CREDITS_SAMPLE = {
  canUse: true,
  aiEnabled: true,
  remaining: 850,
  monthly: { granted: 1000, used: 150, remaining: 850, resetsAt: '2026-12-01T00:00:00.000Z' },
  purchased: { remaining: 0, nextExpiry: null },
  member: null,
};

module.exports = {
  ACCESS_ENTRY_SAMPLE,
  AI_CREDITS_SAMPLE,
  AI_DOCUMENT_SAMPLE,
  INVITE_SAMPLE,
  MEMBER_ACCESS_SAMPLE,
  MEMBER_SAMPLE,
  REMOVAL_IMPACT_SAMPLE,
  STATS_SAMPLE,
};
