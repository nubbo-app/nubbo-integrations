'use strict';

const { PAGE_LIMIT, findAll, idPath, nubboRequest, sameName } = require('../lib/client');
const {
  booleanOf,
  bucketField,
  folderPathOf,
  isoDateOf,
  listOf,
  numberOf,
} = require('../lib/fields');
const { withDownload } = require('../lib/files');
const { AI_CREDITS_SAMPLE, AI_DOCUMENT_SAMPLE } = require('../lib/samples');
const ACTIVITY_TYPES = require('../lib/activity-types');
const { ACTIVITY_OUTPUT_FIELDS, ACTIVITY_SAMPLE } = require('../lib/triggers');
const { AI_KEY } = require('../creates/ai');
const { FILE_SAMPLE, OPERATION_DETAIL_SAMPLE } = require('../creates/files');
const { samples } = require('../creates/resources');
const statistics = require('./stats');
const teamSearches = require('./team');

const SEARCH_LIMIT = 25;

const hiddenField = {
  key: 'hidden',
  label: 'Hidden Items',
  choices: [
    { value: 'include', sample: 'include', label: 'Include them' },
    { value: 'only', sample: 'only', label: 'Only hidden items' },
    { value: 'exclude', sample: 'exclude', label: 'Leave them out' },
  ],
  helpText: 'Left out when empty.',
};

const favoritesOnlyField = {
  key: 'favoritesOnly',
  label: 'Only Favorites',
  type: 'boolean',
  helpText: 'The favorites of the person who created the API key.',
};

const orderField = {
  key: 'order',
  label: 'Order',
  choices: [
    { value: 'asc', sample: 'asc', label: 'Ascending' },
    { value: 'desc', sample: 'desc', label: 'Descending' },
  ],
};

const sortField = {
  key: 'sort',
  label: 'Sort By',
  choices: [
    { value: 'name', sample: 'name', label: 'Name' },
    { value: 'modified', sample: 'modified', label: 'Last modified' },
  ],
};

const withFile = (z, file) => withDownload(z, file, file.kind === 'file' ? file.id : undefined);

const downloadField = { key: 'downloadFile', label: 'File', type: 'file' };

const oneById = async (z, bundle, path, id) => {
  const item = await nubboRequest(z, bundle, {
    path: `${path}/${idPath(id)}`,
    missingAsNull: true,
  });
  return item ? [item] : [];
};

const findFile = {
  key: 'find_file',
  noun: 'File',
  display: {
    label: 'Find File or Folder',
    description:
      'Finds a file or folder by its ID, or by words of its name and other filters. Needs a File ID, a Name or a Bucket.',
  },
  operation: {
    inputFields: [
      {
        key: 'fileId',
        label: 'File ID',
        helpText: 'Finds this exact file or folder; the other fields are ignored.',
      },
      { key: 'q', label: 'Name', helpText: 'Words of the name; each word matches a part of it.' },
      bucketField(false, 'Search one bucket only.'),
      {
        key: 'prefix',
        label: 'Folder',
        helpText: 'Search inside this folder and its subfolders. Needs a bucket.',
      },
      {
        key: 'kind',
        label: 'Kind',
        list: true,
        choices: [
          'folders',
          'images',
          'videos',
          'audio',
          'documents',
          'code',
          'archives',
          'others',
        ],
      },
      {
        key: 'extension',
        label: 'Extensions',
        list: true,
        helpText: 'Such as `pdf`, without the dot.',
      },
      { key: 'labelIds', label: 'Labels', list: true, dynamic: 'label_list.id.name' },
      { key: 'sizeMin', label: 'Smallest Size (Bytes)', type: 'integer' },
      { key: 'sizeMax', label: 'Largest Size (Bytes)', type: 'integer' },
      { key: 'modifiedFrom', label: 'Modified From', type: 'datetime' },
      { key: 'modifiedTo', label: 'Modified Until', type: 'datetime' },
      sortField,
      orderField,
      hiddenField,
      favoritesOnlyField,
    ],
    perform: async (z, bundle) => {
      const { fileId, q, bucketId, prefix, kind, extension, ...filters } = bundle.inputData;
      if (!fileId && !String(q ?? '').trim() && !bucketId) {
        throw new z.errors.Error(
          'Fill in File ID, Name or Bucket to search.',
          'ZAPIER_SEARCH_FILTER_REQUIRED',
          400,
        );
      }
      let files;
      if (fileId) {
        const file = await nubboRequest(z, bundle, {
          path: `/v1/files/${idPath(fileId)}`,
          missingAsNull: true,
        });
        files = file ? [file] : [];
      } else {
        const page = await nubboRequest(z, bundle, {
          path: '/v1/files/search',
          params: {
            q,
            bucketId,
            prefix,
            kind: listOf(kind),
            extension: listOf(extension),
            labelIds: listOf(filters.labelIds),
            sizeMin: numberOf(filters.sizeMin),
            sizeMax: numberOf(filters.sizeMax),
            modifiedFrom: isoDateOf(filters.modifiedFrom),
            modifiedTo: isoDateOf(filters.modifiedTo),
            sort: filters.sort,
            order: filters.order,
            hidden: filters.hidden,
            favoritesOnly: booleanOf(filters.favoritesOnly),
            limit: SEARCH_LIMIT,
          },
        });
        files = page.data ?? [];
      }
      return files.map((file) => withFile(z, file));
    },
    sample: FILE_SAMPLE,
    outputFields: [downloadField],
  },
};

const listFolder = {
  key: 'list_folder',
  noun: 'File',
  display: {
    label: 'List Folder',
    description: 'Lists the files and folders directly inside a folder, up to 100.',
  },
  operation: {
    inputFields: [
      bucketField(),
      {
        key: 'prefix',
        label: 'Folder',
        helpText: 'Such as `invoices/2026/`. Leave empty for the top of the bucket.',
      },
      sortField,
      orderField,
      hiddenField,
      favoritesOnlyField,
    ],
    perform: async (z, bundle) => {
      const { bucketId, prefix, sort, order, hidden, favoritesOnly } = bundle.inputData;
      const page = await nubboRequest(z, bundle, {
        path: `/v1/buckets/${idPath(bucketId)}/files`,
        params: {
          prefix: folderPathOf(prefix),
          sort,
          order,
          hidden,
          favoritesOnly: booleanOf(favoritesOnly),
          limit: PAGE_LIMIT,
        },
      });
      return (page.data ?? []).map((file) => withFile(z, file));
    },
    sample: FILE_SAMPLE,
    outputFields: [downloadField],
  },
};

const findTrash = {
  key: 'find_trash',
  noun: 'File',
  display: {
    label: 'Find Items in Trash',
    description: 'Finds files and folders in the trash, to restore them or delete them for good.',
  },
  operation: {
    inputFields: [
      bucketField(false, 'Search the trash of one bucket only.'),
      { key: 'name', label: 'Name', helpText: 'A part of the name; capitals do not matter.' },
    ],
    perform: (z, bundle) => {
      const words = String(bundle.inputData.name ?? '')
        .trim()
        .toLowerCase();
      return findAll(
        z,
        bundle,
        '/v1/trash',
        { bucketId: bundle.inputData.bucketId },
        (item) => !words || (item.name ?? '').toLowerCase().includes(words),
      );
    },
    sample: { ...FILE_SAMPLE, trashedAt: '2026-11-14T09:00:00.000Z' },
  },
};

const findOperation = {
  key: 'find_operation',
  noun: 'Operation',
  display: {
    label: 'Find Operation',
    description:
      'Gets the state and result of an operation that runs in the background, such as a move, a ZIP or an AI document. To wait for it, put this step after a Delay by Zapier step. Each check counts as one API request.',
  },
  operation: {
    inputFields: [
      {
        key: 'operationId',
        label: 'Operation ID',
        required: true,
        helpText: 'From the step that started it.',
      },
    ],
    perform: (z, bundle) => oneById(z, bundle, '/v1/operations', bundle.inputData.operationId),
    sample: OPERATION_DETAIL_SAMPLE,
    outputFields: [
      { key: 'id', label: 'Operation ID' },
      { key: 'status', label: 'Status' },
      { key: 'cancelled', label: 'Canceled', type: 'boolean' },
      { key: 'failedCount', label: 'Failed Count', type: 'integer' },
      { key: 'failedCodes', label: 'Failed Codes' },
      { key: 'error__code', label: 'Error Code' },
      { key: 'error__message', label: 'Error Message' },
      { key: 'result__fileId', label: 'Result File ID' },
      { key: 'documentId', label: 'Document ID' },
      { key: 'sourcesLeft', label: 'Originals Left', type: 'boolean' },
    ],
  },
};

const findByName = ({
  key,
  noun,
  label,
  description,
  path,
  nameOf,
  field,
  sample,
  params = {},
  idLabel,
}) => ({
  key,
  noun,
  display: { label, description },
  operation: {
    inputFields: [
      {
        key: 'name',
        label: field,
        required: !idLabel,
        helpText: 'The exact name; capitals do not matter.',
      },
      ...(idLabel
        ? [{ key: 'id', label: idLabel, helpText: 'Finds this exact one; the name is ignored.' }]
        : []),
    ],
    perform: (z, bundle) => {
      const { id, name } = bundle.inputData;
      if (idLabel && id) return oneById(z, bundle, path, id);
      if (!String(name ?? '').trim()) {
        throw new z.errors.Error(
          `Fill in ${field}${idLabel ? ` or ${idLabel}` : ''} to search.`,
          'ZAPIER_SEARCH_FILTER_REQUIRED',
          400,
        );
      }
      return findAll(
        z,
        bundle,
        path,
        params,
        (item) => !item.encrypted && sameName(name)(nameOf(item)),
      );
    },
    sample,
  },
});

const findLink = {
  key: 'find_link',
  noun: 'Share Link',
  display: {
    label: 'Find Share Link',
    description: 'Finds the share links of a file or folder, or one by its ID.',
  },
  operation: {
    inputFields: [
      {
        key: 'fileId',
        label: 'File ID',
        helpText: 'The file or folder that is shared.',
      },
      {
        key: 'status',
        label: 'Status',
        choices: [
          { value: 'active', sample: 'active', label: 'Active' },
          { value: 'paused', sample: 'paused', label: 'Paused' },
          { value: 'expired', sample: 'expired', label: 'Expired' },
        ],
      },
      {
        key: 'linkId',
        label: 'Share Link ID',
        helpText: 'Finds this exact share link; the other fields are ignored.',
      },
    ],
    perform: (z, bundle) => {
      const { fileId, status, linkId } = bundle.inputData;
      if (linkId) return oneById(z, bundle, '/v1/links', linkId);
      if (!fileId) {
        throw new z.errors.Error(
          'Fill in File ID or Share Link ID to search.',
          'ZAPIER_SEARCH_FILTER_REQUIRED',
          400,
        );
      }
      return findAll(z, bundle, '/v1/links', { fileId, status }, (link) => !link.encrypted, 1);
    },
    sample: samples.LINK_SAMPLE,
  },
};

const findLabel = findByName({
  key: 'find_label',
  noun: 'Label',
  label: 'Find Label',
  description: 'Finds a label by its name.',
  path: '/v1/labels',
  nameOf: (label) => label.name,
  field: 'Name',
  sample: samples.LABEL_SAMPLE,
});

const findInbox = findByName({
  key: 'find_inbox',
  noun: 'File Request',
  label: 'Find File Request',
  description: 'Finds a file request by its name or ID.',
  path: '/v1/inboxes',
  nameOf: (inbox) => inbox.name,
  field: 'Name',
  sample: samples.INBOX_SAMPLE,
  idLabel: 'File Request ID',
});

const findGallery = findByName({
  key: 'find_gallery',
  noun: 'Gallery',
  label: 'Find Gallery',
  description: 'Finds a gallery by its title or ID.',
  path: '/v1/galleries',
  nameOf: (gallery) => gallery.title,
  field: 'Title',
  sample: samples.GALLERY_SAMPLE,
  idLabel: 'Gallery ID',
});

const findProject = findByName({
  key: 'find_project',
  noun: 'Project',
  label: 'Find Project',
  description: 'Finds a project by its name or ID.',
  path: '/v1/projects',
  nameOf: (project) => project.name,
  field: 'Name',
  sample: samples.PROJECT_SAMPLE,
  idLabel: 'Project ID',
});

const findBucket = findByName({
  key: 'find_bucket',
  noun: 'Bucket',
  label: 'Find Bucket',
  description: 'Finds a bucket by its name in Nubbo.',
  path: '/v1/buckets',
  nameOf: (bucket) => bucket.name,
  field: 'Name',
  sample: { id: '0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a60', name: 'Facturas' },
});

const findLabelGroup = findByName({
  key: 'find_label_group',
  noun: 'Label Group',
  label: 'Find Label Group',
  description: 'Finds a group of labels by its name.',
  path: '/v1/label-groups',
  nameOf: (group) => group.name,
  field: 'Name',
  sample: {
    id: '0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a64',
    encrypted: false,
    name: 'Billing',
    createdAt: '2026-10-01T10:00:00.000Z',
    updatedAt: '2026-11-01T10:00:00.000Z',
  },
});

const findEmbed = findByName({
  key: 'find_embed',
  noun: 'Embed',
  label: 'Find Embed',
  description: 'Finds an embed by its name or ID.',
  path: '/v1/embeds',
  nameOf: (embed) => embed.name,
  field: 'Name',
  sample: samples.EMBED_SAMPLE,
  idLabel: 'Embed ID',
});

const findAutomation = findByName({
  key: 'find_automation',
  noun: 'Automation Rule',
  label: 'Find Automation Rule',
  description: 'Finds an automation rule by its name or ID.',
  path: '/v1/automations',
  nameOf: (rule) => rule.name,
  field: 'Name',
  sample: samples.AUTOMATION_SAMPLE,
  idLabel: 'Automation Rule ID',
});

const findArchivedProject = findByName({
  key: 'find_archived_project',
  noun: 'Project',
  label: 'Find Archived Project',
  description: 'Finds an archived project by its name.',
  path: '/v1/projects',
  params: { status: 'archived' },
  nameOf: (project) => project.name,
  field: 'Name',
  sample: { ...samples.PROJECT_SAMPLE, archived: true },
});

const findInboxUploads = {
  key: 'find_inbox_uploads',
  noun: 'Received File',
  display: {
    label: 'Find Files Received',
    description: 'Finds the latest files received through a file request, up to 100.',
  },
  operation: {
    inputFields: [
      {
        key: 'inboxId',
        label: 'File Request',
        required: true,
        dynamic: 'inbox_list.id.name',
        search: 'find_inbox.id',
      },
    ],
    perform: (z, bundle) =>
      findAll(
        z,
        bundle,
        `/v1/inboxes/${idPath(bundle.inputData.inboxId)}/uploads`,
        {},
        (upload) => !upload.encrypted,
        1,
      ),
    sample: {
      fileId: FILE_SAMPLE.id,
      encrypted: false,
      name: 'invoice-0042.pdf',
      path: 'inbox/acme/invoice-0042.pdf',
      size: 184320,
      mimeType: 'application/pdf',
      uploader: { identified: false },
      uploadedAt: '2026-11-14T09:00:00.000Z',
    },
  },
};

const findActivity = {
  key: 'find_activity',
  noun: 'Activity Event',
  display: {
    label: 'Find Activity',
    description: 'Finds the latest activity on files and resources, up to 100 events.',
  },
  operation: {
    inputFields: [
      {
        key: 'types',
        label: 'Event Types',
        list: true,
        choices: Object.entries(ACTIVITY_TYPES).map(([value, label]) => ({
          value,
          sample: value,
          label,
        })),
        helpText: 'Only these kinds of events. Leave empty for every kind.',
      },
      bucketField(false, 'Only activity in this bucket.'),
      {
        key: 'prefix',
        label: 'Folder',
        helpText: 'Only activity inside this folder, such as `invoices/`.',
      },
      {
        key: 'inboxId',
        label: 'File Request',
        dynamic: 'inbox_list.id.name',
        search: 'find_inbox.id',
        helpText: 'Only the activity of this file request.',
      },
    ],
    perform: (z, bundle) => {
      const { types, bucketId, prefix, inboxId } = bundle.inputData;
      return findAll(
        z,
        bundle,
        '/v1/activity',
        { types: listOf(types), bucketId, prefix, inboxId },
        () => true,
        1,
      );
    },
    sample: ACTIVITY_SAMPLE,
  },
};

const findAiDocument = {
  key: 'find_ai_document',
  noun: 'AI Document',
  display: {
    label: 'Find AI Document',
    description: `Gets an AI document and the ID of its Markdown file, to download it in a later step. ${AI_KEY}`,
  },
  operation: {
    inputFields: [
      {
        key: 'documentId',
        label: 'Document ID',
        required: true,
        helpText: 'From Find Operation, once the operation is done.',
      },
    ],
    perform: (z, bundle) => oneById(z, bundle, '/v1/ai/documents', bundle.inputData.documentId),
    sample: AI_DOCUMENT_SAMPLE,
  },
};

const getAiCredits = {
  key: 'get_ai_credits',
  noun: 'AI Credits',
  display: {
    label: 'Get AI Credits',
    description: 'Gets the AI credits left in the space. Reading them uses none.',
  },
  operation: {
    inputFields: [],
    perform: async (z, bundle) => [await nubboRequest(z, bundle, { path: '/v1/ai/credits' })],
    sample: AI_CREDITS_SAMPLE,
  },
};

module.exports = [
  findBucket,
  findFile,
  listFolder,
  findTrash,
  findOperation,
  findLink,
  findLabel,
  findLabelGroup,
  findInbox,
  findInboxUploads,
  findGallery,
  findEmbed,
  findAutomation,
  findProject,
  findArchivedProject,
  findActivity,
  statistics,
  ...teamSearches,
  findAiDocument,
  getAiCredits,
];
