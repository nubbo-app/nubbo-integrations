'use strict';

const { idPath } = require('../lib/client');
const {
  assertPlaceChosen,
  booleanOf,
  bucketField,
  clearField,
  clearedOf,
  compact,
  expiresAtField,
  fileIdField,
  folderPathOf,
  isoDateOf,
  jsonOf,
  listOf,
  numberOf,
  passwordField,
  wholeBucketField,
} = require('../lib/fields');
const { createAction, deleteAction } = require('../lib/operations');

const LINK_SAMPLE = {
  id: '0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a80',
  encrypted: false,
  kind: 'file',
  fileId: '0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a61',
  bucketId: '0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a60',
  path: 'invoices/2026/invoice-0042.pdf',
  name: 'invoice-0042.pdf',
  url: 'https://app.nubbo.app/s/Xk3pQ9',
  status: 'active',
  hasPassword: false,
  maxDownloads: 10,
  downloadCount: 0,
  viewCount: 0,
  expiresAt: '2026-11-20T00:00:00.000Z',
  createdAt: '2026-11-14T09:00:00.000Z',
};

const INBOX_SAMPLE = {
  id: '0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a90',
  encrypted: false,
  name: 'Invoices from Acme',
  description: null,
  bucketId: '0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a60',
  path: 'inbox/acme/',
  url: 'https://app.nubbo.app/r/Yh7Lm2',
  status: 'active',
  hasPassword: false,
  maxFileSize: null,
  allowedFileTypes: ['pdf'],
  maxUploads: null,
  uploadCount: 0,
  visitorIdentity: 'none',
  expiresAt: null,
  createdAt: '2026-11-14T09:00:00.000Z',
};

const GALLERY_SAMPLE = {
  id: '0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4aa0',
  encrypted: false,
  folderId: '0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a61',
  bucketId: '0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a60',
  path: 'shoots/summer/',
  title: 'Summer shoot',
  layout: 'masonry',
  individualDownloads: true,
  zipDownload: true,
  url: 'https://app.nubbo.app/g/Pq8Rt3',
  status: 'active',
  hasPassword: false,
  viewCount: 0,
  downloadCount: 0,
  expiresAt: null,
  createdAt: '2026-11-14T09:00:00.000Z',
};

const LABEL_SAMPLE = {
  id: '0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a62',
  encrypted: false,
  name: 'Paid',
  color: '#22c55e',
  description: 'Invoices already paid',
  groupId: null,
  createdAt: '2026-10-01T10:00:00.000Z',
  updatedAt: '2026-11-01T10:00:00.000Z',
};

const EMBED_SAMPLE = {
  id: '0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4ab0',
  kind: 'inbox',
  name: 'Upload box',
  status: 'active',
  inboxId: '0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a90',
  linkId: null,
  bucketId: null,
  path: null,
  allowedDomains: ['example.com'],
  hasPassword: false,
  config: { presentation: 'dropzone', locale: 'auto' },
  snippet: {
    html: '<iframe src="https://app.nubbo.app/e/Zt4" …></iframe>',
    react: '<iframe src="https://app.nubbo.app/e/Zt4" … />',
    url: 'https://app.nubbo.app/e/Zt4',
  },
  impressionCount: 0,
  expiresAt: null,
  createdAt: '2026-11-14T09:00:00.000Z',
  updatedAt: '2026-11-14T09:00:00.000Z',
};

const AUTOMATION_SAMPLE = {
  id: '0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4ac0',
  name: 'File invoices by month',
  isActive: true,
  pausedReason: null,
  trigger: 'FOLDER_UPLOAD',
  action: 'MOVE',
  bucketId: '0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a60',
  folderPrefix: 'inbox/',
  fileRequestId: null,
  destinationFolder: 'invoices/',
  usesAi: false,
  lastRunAt: null,
  createdAt: '2026-11-14T09:00:00.000Z',
};

const PROJECT_SAMPLE = {
  id: '0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a63',
  name: 'Marketing',
  color: '#6366f1',
  archived: false,
  folderCount: 0,
  createdAt: '2026-09-01T08:00:00.000Z',
  lastActivityAt: null,
  folders: [],
  resourceCounts: { links: 0, inboxes: 0, galleries: 0, embeds: 0, automations: 0 },
};

const galleryIdField = {
  key: 'galleryId',
  label: 'Gallery',
  required: true,
  dynamic: 'gallery_list.id.name',
  search: 'find_gallery.id',
};

const embedIdField = {
  key: 'embedId',
  label: 'Embed',
  required: true,
  dynamic: 'embed_list.id.name',
  search: 'find_embed.id',
};

const ruleIdField = {
  key: 'ruleId',
  label: 'Automation Rule',
  required: true,
  dynamic: 'automation_list.id.name',
  search: 'find_automation.id',
};

const labelIdField = {
  key: 'labelId',
  label: 'Label',
  required: true,
  dynamic: 'label_list.id.name',
  search: 'find_label.id',
};

const labelGroupField = {
  key: 'groupId',
  label: 'Label Group',
  dynamic: 'label_group_list.id.name',
  search: 'find_label_group.id',
};

const projectIdField = {
  key: 'projectId',
  label: 'Project',
  required: true,
  dynamic: 'project_list.id.name',
  search: 'find_project.id',
};

const visitorIdentityField = {
  key: 'visitorIdentity',
  label: 'Ask Senders for Their Name',
  choices: [
    { value: 'none', sample: 'none', label: 'No' },
    { value: 'optional', sample: 'optional', label: 'Optional' },
    { value: 'required', sample: 'required', label: 'Required' },
  ],
};

const layoutField = {
  key: 'layout',
  label: 'Layout',
  choices: [
    { value: 'masonry', sample: 'masonry', label: 'Masonry' },
    { value: 'grid', sample: 'grid', label: 'Grid' },
    { value: 'slideshow', sample: 'slideshow', label: 'Slideshow' },
  ],
};

const coverField = {
  key: 'coverFileId',
  label: 'Cover File ID',
  search: 'find_file.id',
  helpText: 'A photo of the folder to use as the cover.',
};

const configField = {
  key: 'config',
  label: 'Appearance (JSON)',
  type: 'text',
  helpText:
    'A JSON object with the look and behavior, such as `{"locale": "en"}`. Anything left out stays as it is. Find Embed shows the current one.',
};

const linkIdField = {
  key: 'linkId',
  label: 'Share Link',
  required: true,
  dynamic: 'link_list.id.name',
  search: 'find_link.id',
};

const inboxIdField = (required = true) => ({
  key: 'inboxId',
  label: 'File Request',
  required,
  dynamic: 'inbox_list.id.name',
  search: 'find_inbox.id',
});

const activeField = (noun) => ({
  key: 'active',
  label: 'Active',
  type: 'boolean',
  helpText: `No pauses the ${noun}; yes turns it back on. Leave empty to keep it as it is.`,
});

const RESOURCE_ID_FIELDS = {
  linkIds: { kind: 'link', label: 'Share Links', dynamic: 'link_list.id.name' },
  inboxIds: { kind: 'inbox', label: 'File Requests', dynamic: 'inbox_list.id.name' },
  galleryIds: { kind: 'gallery', label: 'Galleries', dynamic: 'gallery_list.id.name' },
  embedIds: { kind: 'embed', label: 'Embeds', dynamic: 'embed_list.id.name' },
  ruleIds: { kind: 'automation', label: 'Automation Rules', dynamic: 'automation_list.id.name' },
};

const projectItemFields = [
  bucketField(false, 'The bucket of the folders.'),
  {
    key: 'path',
    label: 'Folder',
    helpText: 'A folder of that bucket, such as `clients/acme/`. Use `/` for the whole bucket.',
  },
  {
    key: 'morePaths',
    label: 'More Folders',
    list: true,
    helpText: 'Other folders of the same bucket.',
  },
  ...Object.entries(RESOURCE_ID_FIELDS).map(([key, { label, dynamic }]) => ({
    key,
    label,
    dynamic,
    list: true,
  })),
];

const chosenItemFields = projectItemFields.flatMap((field) => {
  if (field.key === 'path') {
    return [{ ...field, helpText: 'A folder of that bucket, such as `clients/acme/`.' }];
  }
  return field.key === 'morePaths' ? [field, wholeBucketField] : [field];
});

const chosenItemsOf = (z, inputData) => {
  const wholeBucket = inputData.wholeBucket === true;
  const folders = [inputData.path, ...(listOf(inputData.morePaths) ?? [])].filter(Boolean);
  if (inputData.bucketId || wholeBucket || folders.length > 0) {
    assertPlaceChosen(z, wholeBucket, folders);
  }
  return wholeBucket ? { ...inputData, path: '/', morePaths: undefined } : inputData;
};

const projectItemsOf = (inputData) => {
  const paths = [inputData.path, ...(listOf(inputData.morePaths) ?? [])].filter(Boolean);
  const folders = paths.map((path) => ({
    bucketId: inputData.bucketId,
    path: folderPathOf(path),
  }));
  const resources = Object.entries(RESOURCE_ID_FIELDS).flatMap(([key, { kind }]) =>
    (listOf(inputData[key]) ?? []).map((id) => ({ kind, id })),
  );
  return compact({
    folders: folders.length > 0 ? folders : undefined,
    resources: resources.length > 0 ? resources : undefined,
  });
};

const requiredItemsOf = (z, inputData) => {
  const items = projectItemsOf(inputData);
  if (Object.keys(items).length > 0) return items;
  throw new z.errors.Error(
    'Fill in a folder or choose at least one resource.',
    'ZAPIER_PROJECT_ITEMS_REQUIRED',
    400,
  );
};

const createLink = createAction({
  key: 'create_link',
  idempotent: true,
  noun: 'Share Link',
  label: 'Create Share Link',
  description: 'Creates a share link for a file or folder.',
  inputFields: [
    fileIdField('The file or folder to share, from a trigger or a search.'),
    expiresAtField('When the link stops working. Leave empty for a link that does not expire.'),
    passwordField('A password visitors must type, 4 to 50 characters.'),
    { key: 'maxDownloads', label: 'Download Limit', type: 'integer' },
  ],
  sample: LINK_SAMPLE,
  request: ({ inputData }) => ({
    path: '/v1/links',
    body: compact({
      fileId: inputData.fileId,
      expiresAt: isoDateOf(inputData.expiresAt),
      password: inputData.accessPhrase || undefined,
      maxDownloads: numberOf(inputData.maxDownloads),
    }),
  }),
});

const updateLink = createAction({
  key: 'update_link',
  noun: 'Share Link',
  label: 'Update Share Link',
  description: 'Changes, pauses or turns back on a share link.',
  inputFields: [
    linkIdField,
    activeField('link'),
    expiresAtField('A new expiry date. Leave empty to keep the current one.'),
    passwordField('A new password. Leave empty to keep the current one.'),
    { key: 'maxDownloads', label: 'Download Limit', type: 'integer' },
    clearField({
      expiresAt: 'Expiry date',
      password: 'Password',
      maxDownloads: 'Download limit',
    }),
  ],
  sample: LINK_SAMPLE,
  request: ({ inputData }) => ({
    method: 'PATCH',
    path: `/v1/links/${idPath(inputData.linkId)}`,
    body: compact({
      active: booleanOf(inputData.active),
      expiresAt: isoDateOf(inputData.expiresAt),
      password: inputData.accessPhrase || undefined,
      maxDownloads: numberOf(inputData.maxDownloads),
      ...clearedOf(inputData.clear),
    }),
  }),
});

const deleteLink = deleteAction({
  key: 'delete_link',
  noun: 'Share Link',
  label: 'Delete Share Link',
  description:
    'Deletes a share link, so its URL stops working. This cannot be undone. The files stay.',
  field: linkIdField,
  path: '/v1/links',
  sampleId: LINK_SAMPLE.id,
});

const createInbox = createAction({
  key: 'create_inbox',
  idempotent: true,
  noun: 'File Request',
  label: 'Create File Request',
  description: 'Creates a file request: a public link where anyone can send files to a folder.',
  inputFields: [
    bucketField(),
    {
      key: 'path',
      label: 'Folder',
      helpText:
        'The folder uploads land in, such as `inbox/acme/`. Leave empty for the top of the bucket.',
    },
    { key: 'name', label: 'Name', required: true },
    { key: 'description', label: 'Description', type: 'text' },
    expiresAtField('When the file request closes. Leave empty to keep it open.'),
    passwordField('A password senders must type, 4 to 50 characters.'),
    {
      key: 'allowedFileTypes',
      label: 'Allowed File Types',
      list: true,
      helpText: 'File extensions accepted, such as `pdf`. Leave empty to accept every type.',
    },
    { key: 'maxFileSize', label: 'Largest File (Bytes)', type: 'integer' },
    { key: 'maxUploads', label: 'Upload Limit', type: 'integer' },
    { ...visitorIdentityField, default: 'none' },
  ],
  sample: INBOX_SAMPLE,
  request: ({ inputData }) => ({
    path: '/v1/inboxes',
    body: compact({
      bucketId: inputData.bucketId,
      path: folderPathOf(inputData.path),
      name: inputData.name,
      description: inputData.description || undefined,
      expiresAt: isoDateOf(inputData.expiresAt),
      password: inputData.accessPhrase || undefined,
      allowedFileTypes: listOf(inputData.allowedFileTypes),
      maxFileSize: numberOf(inputData.maxFileSize),
      maxUploads: numberOf(inputData.maxUploads),
      visitorIdentity: inputData.visitorIdentity || undefined,
    }),
  }),
});

const updateInbox = createAction({
  key: 'update_inbox',
  noun: 'File Request',
  label: 'Update File Request',
  description: 'Changes, pauses or turns back on a file request.',
  inputFields: [
    inboxIdField(),
    activeField('file request'),
    { key: 'name', label: 'Name' },
    { key: 'description', label: 'Description', type: 'text' },
    {
      key: 'path',
      label: 'Folder',
      helpText:
        'A new folder for uploads, such as `inbox/acme/`. Use `/` for the top of the bucket.',
    },
    expiresAtField('A new closing date. Leave empty to keep the current one.'),
    passwordField('A new password. Leave empty to keep the current one.'),
    {
      key: 'allowedFileTypes',
      label: 'Allowed File Types',
      list: true,
      helpText: 'File extensions accepted, such as `pdf`. Leave empty to keep the current ones.',
    },
    { key: 'maxFileSize', label: 'Largest File (Bytes)', type: 'integer' },
    { key: 'maxUploads', label: 'Upload Limit', type: 'integer' },
    visitorIdentityField,
    clearField({
      description: 'Description',
      expiresAt: 'Closing date',
      password: 'Password',
      allowedFileTypes: 'Allowed file types',
      maxFileSize: 'Largest file',
      maxUploads: 'Upload limit',
    }),
  ],
  sample: INBOX_SAMPLE,
  request: ({ inputData }) => ({
    method: 'PATCH',
    path: `/v1/inboxes/${idPath(inputData.inboxId)}`,
    body: compact({
      active: booleanOf(inputData.active),
      name: inputData.name || undefined,
      description: inputData.description || undefined,
      path: inputData.path ? folderPathOf(inputData.path) : undefined,
      expiresAt: isoDateOf(inputData.expiresAt),
      password: inputData.accessPhrase || undefined,
      allowedFileTypes: listOf(inputData.allowedFileTypes),
      maxFileSize: numberOf(inputData.maxFileSize),
      maxUploads: numberOf(inputData.maxUploads),
      visitorIdentity: inputData.visitorIdentity || undefined,
      ...clearedOf(inputData.clear, { allowedFileTypes: [] }),
    }),
  }),
});

const deleteInbox = deleteAction({
  key: 'delete_inbox',
  noun: 'File Request',
  label: 'Delete File Request',
  description:
    'Deletes a file request, so its link stops working. This cannot be undone. The files already received stay.',
  field: inboxIdField(),
  path: '/v1/inboxes',
  sampleId: INBOX_SAMPLE.id,
});

const createGallery = createAction({
  key: 'create_gallery',
  idempotent: true,
  noun: 'Gallery',
  label: 'Create Gallery',
  description: 'Creates a public gallery of the photos and videos of a folder.',
  inputFields: [
    fileIdField('The ID of the folder, from a trigger or a search.'),
    { key: 'title', label: 'Title', required: true },
    { key: 'description', label: 'Description', type: 'text' },
    { ...layoutField, default: 'masonry' },
    coverField,
    { key: 'individualDownloads', label: 'Allow Downloading Each File', type: 'boolean' },
    { key: 'zipDownload', label: 'Allow Downloading Everything as a ZIP', type: 'boolean' },
    passwordField('A password visitors must type, 4 to 50 characters.'),
    expiresAtField(
      'When the gallery stops working. Leave empty for a gallery that does not expire.',
    ),
    { key: 'watermarkText', label: 'Watermark Text' },
  ],
  sample: GALLERY_SAMPLE,
  request: ({ inputData }) => ({
    path: '/v1/galleries',
    body: compact({
      fileId: inputData.fileId,
      title: inputData.title,
      description: inputData.description || undefined,
      layout: inputData.layout || undefined,
      coverFileId: inputData.coverFileId || undefined,
      individualDownloads: booleanOf(inputData.individualDownloads),
      zipDownload: booleanOf(inputData.zipDownload),
      password: inputData.accessPhrase || undefined,
      expiresAt: isoDateOf(inputData.expiresAt),
      watermarkText: inputData.watermarkText || undefined,
    }),
  }),
});

const updateGallery = createAction({
  key: 'update_gallery',
  noun: 'Gallery',
  label: 'Update Gallery',
  description: 'Changes, pauses or turns back on a gallery.',
  inputFields: [
    galleryIdField,
    activeField('gallery'),
    { key: 'title', label: 'Title' },
    { key: 'description', label: 'Description', type: 'text' },
    layoutField,
    coverField,
    { key: 'individualDownloads', label: 'Allow Downloading Each File', type: 'boolean' },
    { key: 'zipDownload', label: 'Allow Downloading Everything as a ZIP', type: 'boolean' },
    expiresAtField('A new expiry date. Leave empty to keep the current one.'),
    passwordField('A new password. Leave empty to keep the current one.'),
    { key: 'watermarkText', label: 'Watermark Text' },
    clearField({
      description: 'Description',
      coverFileId: 'Cover',
      expiresAt: 'Expiry date',
      password: 'Password',
      watermarkText: 'Watermark',
    }),
  ],
  sample: GALLERY_SAMPLE,
  request: ({ inputData }) => ({
    method: 'PATCH',
    path: `/v1/galleries/${idPath(inputData.galleryId)}`,
    body: compact({
      active: booleanOf(inputData.active),
      title: inputData.title || undefined,
      description: inputData.description || undefined,
      layout: inputData.layout || undefined,
      coverFileId: inputData.coverFileId || undefined,
      individualDownloads: booleanOf(inputData.individualDownloads),
      zipDownload: booleanOf(inputData.zipDownload),
      expiresAt: isoDateOf(inputData.expiresAt),
      password: inputData.accessPhrase || undefined,
      watermarkText: inputData.watermarkText || undefined,
      ...clearedOf(inputData.clear),
    }),
  }),
});

const deleteGallery = deleteAction({
  key: 'delete_gallery',
  noun: 'Gallery',
  label: 'Delete Gallery',
  description:
    'Deletes a gallery, so its page stops working. This cannot be undone. The files stay.',
  field: galleryIdField,
  path: '/v1/galleries',
  sampleId: GALLERY_SAMPLE.id,
});

const createLabel = createAction({
  key: 'create_label',
  noun: 'Label',
  label: 'Create Label',
  description: 'Creates a label. Needs a key that reads and writes the whole space.',
  inputFields: [
    { key: 'name', label: 'Name', required: true },
    {
      key: 'color',
      label: 'Color',
      helpText: 'A hex color such as `#22c55e`. Leave empty for a color from the palette.',
    },
    { key: 'description', label: 'Description' },
    labelGroupField,
  ],
  sample: LABEL_SAMPLE,
  request: ({ inputData }) => ({
    path: '/v1/labels',
    body: compact({
      name: inputData.name,
      color: inputData.color || undefined,
      description: inputData.description || undefined,
      groupId: inputData.groupId || undefined,
    }),
  }),
});

const updateLabel = createAction({
  key: 'update_label',
  noun: 'Label',
  label: 'Update Label',
  description:
    'Changes the name, color, description or group of a label. Needs a key that reads and writes the whole space.',
  inputFields: [
    labelIdField,
    { key: 'name', label: 'Name' },
    { key: 'color', label: 'Color', helpText: 'A hex color such as `#22c55e`.' },
    { key: 'description', label: 'Description' },
    labelGroupField,
    clearField({ description: 'Description', groupId: 'Label group' }),
  ],
  sample: LABEL_SAMPLE,
  request: ({ inputData }) => ({
    method: 'PATCH',
    path: `/v1/labels/${idPath(inputData.labelId)}`,
    body: compact({
      name: inputData.name || undefined,
      color: inputData.color || undefined,
      description: inputData.description || undefined,
      groupId: inputData.groupId || undefined,
      ...clearedOf(inputData.clear, { description: '' }),
    }),
  }),
});

const deleteLabel = deleteAction({
  key: 'delete_label',
  noun: 'Label',
  label: 'Delete Label',
  description:
    'Deletes a label and takes it off every file. This cannot be undone. The files stay. Needs a key that reads and writes the whole space.',
  field: labelIdField,
  path: '/v1/labels',
  sampleId: LABEL_SAMPLE.id,
});

const mergeLabels = createAction({
  key: 'merge_labels',
  noun: 'Label',
  label: 'Merge Labels',
  description:
    'Puts one label on every file that has another one and deletes the other one. This cannot be undone. Needs a key that reads and writes the whole space.',
  inputFields: [
    { ...labelIdField, label: 'Label to Delete' },
    { ...labelIdField, key: 'intoId', label: 'Label to Keep' },
  ],
  sample: { label: LABEL_SAMPLE, merged: 1, files: 12 },
  request: ({ inputData }) => ({
    path: `/v1/labels/${idPath(inputData.labelId)}/merge`,
    body: { intoId: inputData.intoId },
  }),
});

const createEmbed = createAction({
  key: 'create_embed',
  idempotent: true,
  noun: 'Embed',
  label: 'Create Embed',
  description: 'Creates an embed to show a file request, a share link or a folder on a website.',
  inputFields: [
    {
      key: 'kind',
      label: 'Kind',
      required: true,
      choices: [
        { value: 'inbox', sample: 'inbox', label: 'File request upload box' },
        { value: 'shared', sample: 'shared', label: 'Share link' },
        { value: 'explorer', sample: 'explorer', label: 'Folder explorer' },
      ],
    },
    { key: 'name', label: 'Name', required: true },
    { ...inboxIdField(false), helpText: 'For a file request upload box.' },
    {
      key: 'linkId',
      label: 'Share Link',
      dynamic: 'link_list.id.name',
      search: 'find_link.id',
      helpText: 'For a share link embed.',
    },
    bucketField(false, 'For a folder explorer.'),
    {
      key: 'path',
      label: 'Folder',
      helpText: 'For a folder explorer. Leave empty for the whole bucket.',
    },
    {
      key: 'allowedDomains',
      label: 'Allowed Sites',
      list: true,
      helpText:
        'Domains allowed to show the embed, such as `example.com`. Leave empty to allow any site.',
    },
    expiresAtField('When the embed stops working.'),
    passwordField('For a folder explorer, 4 to 128 characters.'),
    { key: 'paused', label: 'Start Paused', type: 'boolean' },
    {
      ...configField,
      helpText:
        'A JSON object with the look and behavior, such as `{"locale": "en"}`. Anything left out keeps the default of the kind.',
    },
  ],
  sample: EMBED_SAMPLE,
  request: ({ inputData }, z) => ({
    path: '/v1/embeds',
    body: compact({
      kind: inputData.kind,
      name: inputData.name,
      inboxId: inputData.kind === 'inbox' ? inputData.inboxId : undefined,
      linkId: inputData.kind === 'shared' ? inputData.linkId : undefined,
      bucketId: inputData.kind === 'explorer' ? inputData.bucketId : undefined,
      path: inputData.kind === 'explorer' ? folderPathOf(inputData.path) : undefined,
      allowedDomains: listOf(inputData.allowedDomains),
      expiresAt: isoDateOf(inputData.expiresAt),
      password: inputData.accessPhrase || undefined,
      paused: booleanOf(inputData.paused),
      config: jsonOf(z, inputData.config, configField.label),
    }),
  }),
});

const updateEmbed = createAction({
  key: 'update_embed',
  noun: 'Embed',
  label: 'Update Embed',
  description: 'Changes, pauses or turns back on an embed.',
  inputFields: [
    embedIdField,
    {
      key: 'paused',
      label: 'Paused',
      type: 'boolean',
      helpText: 'Yes pauses the embed; no turns it back on. Leave empty to keep it as it is.',
    },
    { key: 'name', label: 'Name' },
    {
      key: 'allowedDomains',
      label: 'Allowed Sites',
      list: true,
      helpText: 'Domains allowed to show the embed. Leave empty to keep the current ones.',
    },
    expiresAtField('A new expiry date. Leave empty to keep the current one.'),
    passwordField('For a folder explorer. Leave empty to keep the current one.'),
    configField,
    clearField({
      allowedDomains: 'Allowed sites',
      expiresAt: 'Expiry date',
      password: 'Password',
    }),
  ],
  sample: EMBED_SAMPLE,
  request: ({ inputData }, z) => ({
    method: 'PATCH',
    path: `/v1/embeds/${idPath(inputData.embedId)}`,
    body: compact({
      paused: booleanOf(inputData.paused),
      name: inputData.name || undefined,
      allowedDomains: listOf(inputData.allowedDomains),
      expiresAt: isoDateOf(inputData.expiresAt),
      password: inputData.accessPhrase || undefined,
      config: jsonOf(z, inputData.config, configField.label),
      ...clearedOf(inputData.clear, { allowedDomains: [] }),
    }),
  }),
});

const deleteEmbed = deleteAction({
  key: 'delete_embed',
  noun: 'Embed',
  label: 'Delete Embed',
  description:
    'Deletes an embed, so it stops showing on every website. This cannot be undone. The files stay.',
  field: embedIdField,
  path: '/v1/embeds',
  sampleId: EMBED_SAMPLE.id,
});

const ruleSettingsOf = (inputData) => ({
  folderPrefix: inputData.folderPrefix ? folderPathOf(inputData.folderPrefix) : undefined,
  fileRequestId: inputData.fileRequestId || undefined,
  interval: inputData.interval || undefined,
  thresholdGb: numberOf(inputData.thresholdGb),
  inactivityDays: numberOf(inputData.inactivityDays),
  namePattern: inputData.namePattern || undefined,
  destinationFolder: inputData.destinationFolder
    ? folderPathOf(inputData.destinationFolder)
    : undefined,
  copyDestBucketId: inputData.copyDestBucketId || undefined,
  copyDestinationFolder: inputData.copyDestinationFolder
    ? folderPathOf(inputData.copyDestinationFolder)
    : undefined,
  copyMode: inputData.copyMode || undefined,
  mirrorTrashOrphans: booleanOf(inputData.mirrorTrashOrphans),
  compressDestinationFolder: inputData.compressDestinationFolder
    ? folderPathOf(inputData.compressDestinationFolder)
    : undefined,
  trashOlderThanDays: numberOf(inputData.trashOlderThanDays),
  shareExpiresInDays: numberOf(inputData.shareExpiresInDays),
  sharePassword: inputData.shareAccessPhrase || undefined,
  shareMaxDownloads: numberOf(inputData.shareMaxDownloads),
});

const createAutomation = createAction({
  key: 'create_automation',
  idempotent: true,
  noun: 'Automation Rule',
  label: 'Create Automation Rule',
  description:
    'Creates an automation rule that Nubbo runs by itself, such as moving every new file of a folder.',
  inputFields: [
    { key: 'name', label: 'Name', required: true },
    {
      key: 'trigger',
      label: 'When',
      required: true,
      choices: [
        { value: 'FOLDER_UPLOAD', sample: 'FOLDER_UPLOAD', label: 'A file arrives in a folder' },
        {
          value: 'INBOX_UPLOAD',
          sample: 'INBOX_UPLOAD',
          label: 'A file arrives through a file request',
        },
        { value: 'SCHEDULE', sample: 'SCHEDULE', label: 'On a schedule' },
        { value: 'THRESHOLD', sample: 'THRESHOLD', label: 'A bucket passes a size' },
        { value: 'INACTIVITY', sample: 'INACTIVITY', label: 'Files go unused for a while' },
      ],
    },
    bucketField(false, 'The bucket the rule watches.'),
    {
      key: 'folderPrefix',
      label: 'Folder',
      helpText: 'The folder the rule watches, such as `inbox/`. Leave empty for the whole bucket.',
    },
    {
      ...inboxIdField(false),
      key: 'fileRequestId',
      helpText: 'When a file arrives through a file request.',
    },
    {
      key: 'interval',
      label: 'Schedule',
      choices: [
        { value: 'DAILY', sample: 'DAILY', label: 'Daily' },
        { value: 'WEEKLY', sample: 'WEEKLY', label: 'Weekly' },
        { value: 'MONTHLY', sample: 'MONTHLY', label: 'Monthly' },
      ],
      helpText: 'For rules on a schedule.',
    },
    {
      key: 'thresholdGb',
      label: 'Size (GB)',
      type: 'number',
      helpText: 'For rules on a bucket size.',
    },
    {
      key: 'inactivityDays',
      label: 'Unused for (Days)',
      type: 'integer',
      helpText: 'For rules on unused files.',
    },
    {
      key: 'action',
      label: 'Then',
      required: true,
      choices: [
        { value: 'MOVE', sample: 'MOVE', label: 'Move the file' },
        {
          value: 'COPY_TO_BUCKET',
          sample: 'COPY_TO_BUCKET',
          label: 'Copy or move it to another bucket',
        },
        {
          value: 'MIRROR_TO_BUCKET',
          sample: 'MIRROR_TO_BUCKET',
          label: 'Mirror the folder to another bucket',
        },
        { value: 'SHARE_LINK', sample: 'SHARE_LINK', label: 'Create a share link' },
        { value: 'COMPRESS', sample: 'COMPRESS', label: 'Compress into a ZIP' },
        { value: 'FAVORITE', sample: 'FAVORITE', label: 'Add to favorites' },
        { value: 'HIDE', sample: 'HIDE', label: 'Hide it' },
        { value: 'TRASH', sample: 'TRASH', label: 'Move to trash' },
        { value: 'NOTIFY', sample: 'NOTIFY', label: 'Notify me' },
      ],
      helpText: 'Rules that use Nubbo AI are set up in the Nubbo app.',
    },
    {
      key: 'namePattern',
      label: 'Name Pattern',
      helpText: 'Only files whose name matches, such as `*.pdf`.',
    },
    { key: 'destinationFolder', label: 'Destination Folder', helpText: 'For moves.' },
    {
      key: 'copyDestBucketId',
      label: 'Destination Bucket',
      dynamic: 'bucket_list.id.name',
      helpText: 'For copies and mirrors to another bucket.',
    },
    {
      key: 'copyDestinationFolder',
      label: 'Destination Folder in That Bucket',
      helpText: 'For copies and mirrors to another bucket.',
    },
    {
      key: 'copyMode',
      label: 'Copy or Move',
      choices: [
        { value: 'copy', sample: 'copy', label: 'Copy' },
        { value: 'move', sample: 'move', label: 'Move' },
      ],
      helpText: 'For copies to another bucket.',
    },
    {
      key: 'mirrorTrashOrphans',
      label: 'Trash in the Mirror What Is Gone From the Source',
      type: 'boolean',
      helpText: 'For mirrors to another bucket.',
    },
    {
      key: 'compressDestinationFolder',
      label: 'ZIP Destination Folder',
      helpText: 'For compressing into a ZIP.',
    },
    {
      key: 'trashOlderThanDays',
      label: 'Trash Files Older Than (Days)',
      type: 'integer',
      helpText: 'For moving to trash.',
    },
    {
      key: 'shareExpiresInDays',
      label: 'Link Expires After (Days)',
      type: 'integer',
      helpText: 'For share links.',
    },
    { key: 'shareAccessPhrase', label: 'Link Visitor Password', helpText: 'For share links.' },
    {
      key: 'shareMaxDownloads',
      label: 'Link Download Limit',
      type: 'integer',
      helpText: 'For share links.',
    },
  ],
  sample: AUTOMATION_SAMPLE,
  request: ({ inputData }) => ({
    path: '/v1/automations',
    body: compact({
      name: inputData.name,
      trigger: inputData.trigger,
      bucketId: inputData.bucketId || undefined,
      action: inputData.action,
      ...ruleSettingsOf(inputData),
    }),
  }),
});

const RULE_FIXED_FIELDS = ['trigger', 'action', 'bucketId', 'duplicateGuard'];

const updateAutomation = createAction({
  key: 'update_automation',
  noun: 'Automation Rule',
  label: 'Update Automation Rule',
  description:
    'Changes the name and settings of an automation rule. Its bucket, When and Then cannot change.',
  inputFields: [
    ruleIdField,
    ...createAutomation.operation.inputFields
      .filter((field) => !RULE_FIXED_FIELDS.includes(field.key))
      .map((field) => (field.key === 'name' ? { ...field, required: false } : field)),
    clearField({ namePattern: 'Name pattern', sharePassword: 'Link visitor password' }),
  ],
  sample: AUTOMATION_SAMPLE,
  request: ({ inputData }) => ({
    method: 'PATCH',
    path: `/v1/automations/${idPath(inputData.ruleId)}`,
    body: compact({
      name: inputData.name || undefined,
      ...ruleSettingsOf(inputData),
      ...clearedOf(inputData.clear, { namePattern: '', sharePassword: '' }),
    }),
  }),
});

const deleteAutomation = deleteAction({
  key: 'delete_automation',
  noun: 'Automation Rule',
  label: 'Delete Automation Rule',
  description: 'Deletes an automation rule. This cannot be undone. The files stay.',
  field: ruleIdField,
  path: '/v1/automations',
  sampleId: AUTOMATION_SAMPLE.id,
});

const pauseAutomation = createAction({
  key: 'pause_automation',
  noun: 'Automation Rule',
  label: 'Pause Automation Rule',
  description: 'Pauses an automation rule.',
  inputFields: [ruleIdField],
  sample: { ...AUTOMATION_SAMPLE, isActive: false },
  request: ({ inputData }) => ({
    path: `/v1/automations/${idPath(inputData.ruleId)}/pause`,
  }),
});

const resumeAutomation = createAction({
  key: 'resume_automation',
  noun: 'Automation Rule',
  label: 'Resume Automation Rule',
  description: 'Turns a paused automation rule back on.',
  inputFields: [ruleIdField],
  sample: AUTOMATION_SAMPLE,
  request: ({ inputData }) => ({
    path: `/v1/automations/${idPath(inputData.ruleId)}/resume`,
  }),
});

const setAutomationState = createAction({
  key: 'set_automation_state',
  hidden: true,
  noun: 'Automation Rule',
  label: 'Pause or Resume Automation Rule',
  description: 'Pauses an automation rule, or turns a paused one back on.',
  inputFields: [
    {
      key: 'ruleId',
      label: 'Automation Rule',
      required: true,
      dynamic: 'automation_list.id.name',
    },
    {
      key: 'state',
      label: 'Action',
      required: true,
      choices: [
        { value: 'pause', sample: 'pause', label: 'Pause' },
        { value: 'resume', sample: 'resume', label: 'Resume' },
      ],
    },
  ],
  sample: AUTOMATION_SAMPLE,
  request: ({ inputData }) => ({
    path: `/v1/automations/${idPath(inputData.ruleId)}/${inputData.state === 'resume' ? 'resume' : 'pause'}`,
  }),
});

const createProject = createAction({
  key: 'create_project',
  idempotent: true,
  noun: 'Project',
  label: 'Create Project',
  description:
    'Creates a project that groups folders and resources from any bucket. Needs a key that reads and writes the whole space.',
  inputFields: [
    { key: 'name', label: 'Name', required: true },
    {
      key: 'color',
      label: 'Color',
      helpText: 'A hex color such as `#6366f1`. Leave empty for a color from the palette.',
    },
    ...chosenItemFields,
  ],
  sample: PROJECT_SAMPLE,
  request: ({ inputData }, z) => ({
    path: '/v1/projects',
    body: compact({
      name: inputData.name,
      color: inputData.color || undefined,
      ...projectItemsOf(chosenItemsOf(z, inputData)),
    }),
  }),
});

const updateProject = createAction({
  key: 'update_project',
  noun: 'Project',
  label: 'Update Project',
  description:
    'Changes the name or color of a project. Needs a key that reads and writes the whole space.',
  inputFields: [
    projectIdField,
    { key: 'name', label: 'Name' },
    { key: 'color', label: 'Color', helpText: 'A hex color such as `#6366f1`.' },
  ],
  sample: PROJECT_SAMPLE,
  request: ({ inputData }) => ({
    method: 'PATCH',
    path: `/v1/projects/${idPath(inputData.projectId)}`,
    body: compact({
      name: inputData.name || undefined,
      color: inputData.color || undefined,
    }),
  }),
});

const archiveProject = createAction({
  key: 'archive_project',
  noun: 'Project',
  label: 'Archive or Restore Project',
  description:
    'Archives a project, or brings an archived one back. Needs a key that reads and writes the whole space.',
  inputFields: [
    {
      ...projectIdField,
      helpText: 'The list shows active projects. Use an ID for an archived one.',
    },
    {
      key: 'archived',
      label: 'Archived',
      type: 'boolean',
      required: true,
      default: 'true',
      helpText: 'Yes archives the project; no brings it back.',
    },
  ],
  sample: { ...PROJECT_SAMPLE, archived: true },
  request: ({ inputData }) => ({
    method: 'PATCH',
    path: `/v1/projects/${idPath(inputData.projectId)}`,
    body: { archived: booleanOf(inputData.archived) },
  }),
});

const deleteProject = deleteAction({
  key: 'delete_project',
  noun: 'Project',
  label: 'Delete Project',
  description:
    'Deletes a project. This cannot be undone. Its files, links and other resources stay. Needs a key that reads and writes the whole space.',
  field: projectIdField,
  path: '/v1/projects',
  sampleId: PROJECT_SAMPLE.id,
});

const addFolderToProject = createAction({
  key: 'add_folder_to_project',
  noun: 'Project',
  label: 'Add Items to Project',
  description:
    'Adds folders, share links, file requests, galleries, embeds or automation rules to a project. In a team, people who reach the project reach what is added. Needs a key that reads and writes the whole space.',
  inputFields: [projectIdField, ...projectItemFields],
  sample: PROJECT_SAMPLE,
  request: ({ inputData }, z) => ({
    path: `/v1/projects/${idPath(inputData.projectId)}/items`,
    body: requiredItemsOf(z, inputData),
  }),
});

const removeProjectItems = createAction({
  key: 'remove_project_items',
  noun: 'Project',
  label: 'Remove Items From Project',
  description:
    'Takes folders and resources out of a project. The files and resources stay. Needs a key that reads and writes the whole space.',
  inputFields: [projectIdField, ...chosenItemFields],
  sample: PROJECT_SAMPLE,
  request: ({ inputData }, z) => ({
    method: 'DELETE',
    path: `/v1/projects/${idPath(inputData.projectId)}/items`,
    body: requiredItemsOf(z, chosenItemsOf(z, inputData)),
  }),
});

module.exports = {
  samples: {
    LINK_SAMPLE,
    INBOX_SAMPLE,
    GALLERY_SAMPLE,
    LABEL_SAMPLE,
    PROJECT_SAMPLE,
    EMBED_SAMPLE,
    AUTOMATION_SAMPLE,
  },
  creates: [
    createLink,
    updateLink,
    deleteLink,
    createInbox,
    updateInbox,
    deleteInbox,
    createGallery,
    updateGallery,
    deleteGallery,
    createLabel,
    updateLabel,
    deleteLabel,
    mergeLabels,
    createEmbed,
    updateEmbed,
    deleteEmbed,
    createAutomation,
    updateAutomation,
    deleteAutomation,
    pauseAutomation,
    resumeAutomation,
    setAutomationState,
    createProject,
    updateProject,
    archiveProject,
    deleteProject,
    addFolderToProject,
    removeProjectItems,
  ],
};
