'use strict';

const { idPath, nubboRequest } = require('../lib/client');
const { numberOf } = require('../lib/fields');
const { STATS_SAMPLE } = require('../lib/samples');

const PLACE = ['bucketId', 'projectId'];
const PERSON = [...PLACE, 'memberId'];
const RANKING = ['bucketId', 'metric', 'limit', 'cursor'];

const KINDS = {
  overview: { label: 'Overview', path: 'overview', query: PERSON },
  storage: { label: 'Storage', path: 'storage', query: PLACE },
  activity: { label: 'Activity', path: 'activity', query: PERSON },
  deliveries: {
    label: 'Share links, galleries, file requests and embeds',
    path: 'deliveries',
    query: PLACE,
  },
  ai: { label: 'AI credits and automation rules', path: 'ai', query: PLACE },
  members: { label: 'Team members', path: 'members', query: RANKING },
  member_projects: {
    label: 'Projects of a team member',
    path: 'members/:memberId/projects',
    query: ['metric'],
  },
  project_members: {
    label: 'Team members of a project',
    path: 'projects/:projectId/members',
    query: RANKING,
  },
  link: { label: 'One share link', path: 'links/:linkId', query: [] },
  gallery: { label: 'One gallery', path: 'galleries/:galleryId', query: [] },
  inbox: { label: 'One file request', path: 'inboxes/:inboxId', query: [] },
};

const METRICS = {
  uploads: 'Uploads',
  upload_bytes: 'Uploaded size',
  downloads: 'Downloads',
  shared: 'Shared items',
  received: 'Received files',
  ai_credits: 'AI credits',
  rules: 'Automation rules',
};

const choicesOf = (labels) =>
  Object.entries(labels).map(([value, label]) => ({ value, sample: value, label }));

const FIELDS = {
  bucketId: { label: 'Bucket', dynamic: 'bucket_list.id.name' },
  projectId: {
    label: 'Project',
    dynamic: 'project_list.id.name',
    search: 'find_project.id',
    helpText: 'Needs a key for the whole space.',
  },
  memberId: {
    label: 'Team Member',
    dynamic: 'member_list.id.name',
    search: 'find_member.id',
    helpText: 'Teams only, with a key for the whole team.',
  },
  linkId: { label: 'Share Link', dynamic: 'link_list.id.name', search: 'find_link.id' },
  galleryId: { label: 'Gallery', dynamic: 'gallery_list.id.name', search: 'find_gallery.id' },
  inboxId: { label: 'File Request', dynamic: 'inbox_list.id.name', search: 'find_inbox.id' },
  limit: { label: 'Limit', type: 'integer', helpText: 'People per page, up to 100.' },
  cursor: { label: 'Cursor', helpText: 'The Next Cursor of the previous page.' },
};

const metricField = (kind) => ({
  key: 'metric',
  label: 'Metric',
  choices: choicesOf(METRICS).filter(({ value }) => kind === 'members' || value !== 'downloads'),
  helpText: 'Uploads when empty.',
});

const pathIdsOf = (path) => [...path.matchAll(/:(\w+)/g)].map(([, name]) => name);

const kindFields = (z, bundle) => {
  const kind = bundle.inputData.kind;
  if (!KINDS[kind]) return [];
  const { path, query } = KINDS[kind];
  return [
    ...pathIdsOf(path).map((key) => ({ key, ...FIELDS[key], required: true })),
    ...query.map((key) => (key === 'metric' ? metricField(kind) : { key, ...FIELDS[key] })),
  ];
};

const dayOf = (value) => (value ? String(value).slice(0, 10) : undefined);

module.exports = {
  key: 'get_statistics',
  noun: 'Statistics',
  display: {
    label: 'Get Statistics',
    description:
      'Gets the figures of the space, or of one bucket, project, team member, share link, gallery or file request.',
  },
  operation: {
    inputFields: [
      {
        key: 'kind',
        label: 'Statistics',
        required: true,
        altersDynamicFields: true,
        choices: choicesOf(
          Object.fromEntries(Object.entries(KINDS).map(([kind, { label }]) => [kind, label])),
        ),
      },
      {
        key: 'from',
        label: 'From',
        type: 'datetime',
        helpText: 'The first day. Leave empty for the last 30 days.',
      },
      { key: 'to', label: 'To', type: 'datetime', helpText: 'The last day. Today when empty.' },
      {
        key: 'granularity',
        label: 'Period',
        choices: choicesOf({ day: 'Day', week: 'Week', month: 'Month' }),
      },
      kindFields,
    ],
    perform: async (z, bundle) => {
      const { inputData } = bundle;
      const { path, query } = KINDS[inputData.kind];
      const params = {
        from: dayOf(inputData.from),
        to: dayOf(inputData.to),
        granularity: inputData.granularity,
        ...Object.fromEntries(query.map((key) => [key, inputData[key]])),
      };
      if (query.includes('limit')) params.limit = numberOf(inputData.limit);
      return [
        await nubboRequest(z, bundle, {
          path: `/v1/stats/${path.replace(/:(\w+)/g, (_, name) => idPath(inputData[name]))}`,
          params,
        }),
      ];
    },
    sample: STATS_SAMPLE,
  },
};
