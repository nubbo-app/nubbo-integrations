'use strict';

const { idPath, nubboRequest } = require('../lib/client');
const {
  bucketField,
  conflictChoices,
  conflictField,
  destinationOf,
  fileIdField,
  fileIdsField,
  folderPathOf,
  listOf,
  numberOf,
} = require('../lib/fields');
const { downloadLinkOf, withDownload } = require('../lib/files');
const { createAction, operationFields } = require('../lib/operations');

const FILE_SAMPLE = {
  id: '0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a61',
  bucketId: '0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a60',
  kind: 'file',
  encrypted: false,
  name: 'invoice-0042.pdf',
  path: 'invoices/2026/invoice-0042.pdf',
  size: 184320,
  mimeType: 'application/pdf',
  labelIds: [],
  favorite: false,
  hidden: false,
  modifiedAt: '2026-11-02T09:14:05.000Z',
  trashedAt: null,
};

const FOLDER_SAMPLE = {
  ...FILE_SAMPLE,
  kind: 'folder',
  name: '11',
  path: 'invoices/2026/11/',
  size: null,
  mimeType: null,
};

const BULK_SAMPLE = { done: ['0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a61'], failed: [] };

const OPERATION_SAMPLE = {
  operationId: '0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a70',
  status: 'queued',
};

const OPERATION_DETAIL_SAMPLE = {
  id: '0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a70',
  kind: 'move',
  status: 'done',
  cancelled: false,
  itemCount: 120,
  failedCount: 0,
  failedCodes: {},
  skipped: 0,
  sourcesLeft: false,
  progress: { done: 120, total: 120 },
  error: null,
  result: null,
  createdAt: '2026-11-14T09:00:00.000Z',
  startedAt: '2026-11-14T09:00:01.000Z',
  finishedAt: '2026-11-14T09:00:20.000Z',
};

const FILE_LABELS_SAMPLE = {
  fileId: '0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a61',
  labelIds: ['0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a62'],
};

const labelIdField = {
  key: 'labelId',
  label: 'Label',
  required: true,
  dynamic: 'label_list.id.name',
  search: 'find_label.id',
};

const createFolder = createAction({
  key: 'create_folder',
  noun: 'Folder',
  label: 'Create Folder',
  description: 'Creates a folder in a bucket, with any missing parent folders.',
  inputFields: [
    bucketField(),
    {
      key: 'path',
      label: 'Folder Path',
      required: true,
      helpText: 'The full path of the new folder, such as `invoices/2026/11/`.',
    },
    conflictField(
      conflictChoices('skip', 'rename', 'fail'),
      'skip',
      'What to do when a folder with this path already exists.',
    ),
  ],
  sample: FOLDER_SAMPLE,
  request: (bundle) => ({
    path: `/v1/buckets/${idPath(bundle.inputData.bucketId)}/folders`,
    body: { path: folderPathOf(bundle.inputData.path), conflict: bundle.inputData.conflict },
    numbersNames: bundle.inputData.conflict === 'rename',
  }),
});

const renameFile = createAction({
  key: 'rename_file',
  noun: 'File',
  label: 'Rename File or Folder',
  description:
    'Renames a file or a folder. A folder rename or a rename of a very large file that continues in the background returns an Operation ID and status instead of the item.',
  inputFields: [
    fileIdField(),
    { key: 'name', label: 'New Name', required: true, helpText: 'The new name, without a path.' },
    conflictField(
      conflictChoices('fail', 'rename', 'replace'),
      'fail',
      'What to do when the new name is already taken.',
    ),
  ],
  sample: FILE_SAMPLE,
  outputFields: [
    { key: 'operationId', label: 'Operation ID' },
    { key: 'status', label: 'Operation Status' },
    { key: 'sourcesLeft', label: 'Originals Left', type: 'boolean' },
  ],
  request: (bundle) => ({
    method: 'PATCH',
    path: `/v1/files/${idPath(bundle.inputData.fileId)}`,
    body: { name: bundle.inputData.name, conflict: bundle.inputData.conflict },
    numbersNames: bundle.inputData.conflict === 'rename',
  }),
});

const moveFiles = createAction({
  key: 'move_files',
  noun: 'File',
  label: 'Move Files and Folders',
  description:
    'Moves files or folders of one bucket to a folder. Folder moves, large moves and moves to another bucket continue in the background and return an Operation ID and status instead of the result.',
  inputFields: [
    fileIdsField,
    bucketField(true, 'The bucket to move them to.'),
    {
      key: 'path',
      label: 'Destination Folder',
      required: true,
      helpText:
        'An existing folder to move them into, such as `invoices/paid/`. Use `/` for the top of the bucket.',
    },
    conflictField(
      conflictChoices('rename', 'skip', 'replace', 'fail'),
      'rename',
      'What to do when the destination already has an item with the same name. When keeping both, a folder moved to another bucket merges into the folder already there and only its clashing files get a number. When replacing, a folder merges into the one already there and only its clashing files are replaced.',
    ),
  ],
  sample: { status: 'done', moved: 1, skipped: 0, failed: 0, failedCodes: {} },
  outputFields: [
    { key: 'operationId', label: 'Operation ID' },
    { key: 'status', label: 'Status' },
    { key: 'sourcesLeft', label: 'Originals Left', type: 'boolean' },
  ],
  request: (bundle) => ({
    path: '/v1/files/move',
    body: {
      fileIds: listOf(bundle.inputData.fileIds),
      destination: destinationOf(bundle.inputData),
      conflict: bundle.inputData.conflict,
    },
  }),
});

const trashFiles = createAction({
  key: 'trash_files',
  noun: 'File',
  label: 'Move to Trash',
  description: 'Moves files or folders to the trash in Nubbo, where they can be restored.',
  inputFields: [fileIdsField],
  sample: BULK_SAMPLE,
  request: (bundle) => ({
    path: '/v1/files/trash',
    body: { fileIds: listOf(bundle.inputData.fileIds) },
  }),
});

const restoreFiles = createAction({
  key: 'restore_files',
  noun: 'File',
  label: 'Restore From Trash',
  description:
    'Restores files or folders from the trash to where they were. A large restore continues in the background and returns an Operation ID and status next to what is already done.',
  inputFields: [fileIdsField],
  sample: BULK_SAMPLE,
  outputFields: operationFields,
  request: (bundle) => ({
    path: '/v1/trash/restore',
    body: { fileIds: listOf(bundle.inputData.fileIds) },
  }),
});

const copyFiles = createAction({
  key: 'copy_files',
  idempotent: true,
  noun: 'File',
  label: 'Copy Files and Folders',
  description:
    'Copies files or folders of one bucket to a folder of the same bucket or another one. Folder copies, large copies and copies to another bucket continue in the background and return an Operation ID and status instead of the result.',
  inputFields: [
    fileIdsField,
    bucketField(true, 'The bucket to copy them to.'),
    {
      key: 'path',
      label: 'Destination Folder',
      required: true,
      helpText:
        'The folder to copy them into, such as `invoices/copies/`. Use `/` for the top of the bucket.',
    },
    conflictField(
      conflictChoices('fail', 'rename', 'skip', 'replace'),
      'fail',
      'What to do when the destination already has an item with the same name. When keeping both, a folder copied to another bucket merges into the folder already there and only its clashing files get a number. When replacing, a folder merges into the one already there and only its clashing files are replaced.',
    ),
  ],
  sample: { status: 'done', copied: 1, skipped: 0, failed: 0, failedCodes: {} },
  outputFields: operationFields,
  request: ({ inputData }) => ({
    path: '/v1/files/copy',
    body: {
      fileIds: listOf(inputData.fileIds),
      destination: destinationOf(inputData),
      conflict: inputData.conflict,
    },
    numbersNames: inputData.conflict === 'rename',
  }),
});

const compressFiles = createAction({
  key: 'compress_files',
  idempotent: true,
  noun: 'File',
  label: 'Compress Into a ZIP',
  description:
    'Puts files and folders into a new ZIP in a folder. It runs in the background and returns an Operation ID and status; Find Operation shows the File ID of the ZIP when it is done.',
  inputFields: [
    fileIdsField,
    bucketField(true, 'The bucket the ZIP goes to.'),
    {
      key: 'path',
      label: 'Destination Folder',
      required: true,
      helpText:
        'An existing folder for the ZIP, such as `invoices/`. Use `/` for the top of the bucket.',
    },
    {
      key: 'name',
      label: 'ZIP Name',
      required: true,
      helpText: 'Without a path. Nubbo adds `.zip` when it is missing.',
    },
    conflictField(
      conflictChoices('fail', 'rename'),
      'fail',
      'What to do when the folder already has a file with this name.',
    ),
  ],
  sample: OPERATION_SAMPLE,
  outputFields: operationFields,
  request: ({ inputData }) => ({
    path: '/v1/files/compress',
    body: {
      fileIds: listOf(inputData.fileIds),
      destination: destinationOf(inputData),
      name: inputData.name,
      conflict: inputData.conflict,
    },
    numbersNames: inputData.conflict === 'rename',
  }),
});

const flagAction = ({ key, label, description, path, body }) =>
  createAction({
    key,
    noun: 'File',
    label,
    description,
    inputFields: [fileIdsField],
    sample: BULK_SAMPLE,
    request: ({ inputData }) => ({
      path,
      body: { fileIds: listOf(inputData.fileIds), ...body },
    }),
  });

const addToFavorites = flagAction({
  key: 'add_to_favorites',
  label: 'Add to Favorites',
  description: 'Adds files or folders to the favorites of the person who created the API key.',
  path: '/v1/files/favorite',
  body: { favorite: true },
});

const removeFromFavorites = flagAction({
  key: 'remove_from_favorites',
  label: 'Remove From Favorites',
  description: 'Removes files or folders from the favorites of the person who created the API key.',
  path: '/v1/files/favorite',
  body: { favorite: false },
});

const hideFiles = flagAction({
  key: 'hide_files',
  label: 'Hide',
  description:
    'Hides files or folders in the Nubbo file browser. A share link of a folder still includes them.',
  path: '/v1/files/hide',
  body: { hidden: true },
});

const showFiles = flagAction({
  key: 'show_files',
  label: 'Show',
  description: 'Shows hidden files or folders again in the Nubbo file browser.',
  path: '/v1/files/hide',
  body: { hidden: false },
});

const deleteFromTrash = createAction({
  key: 'delete_from_trash',
  noun: 'File',
  label: 'Delete From Trash Permanently',
  description:
    'Deletes files or folders of the trash for good, from Nubbo and from the bucket. This cannot be undone. Large deletes continue in the background and their operations come in Queued.',
  inputFields: [
    { ...fileIdsField, helpText: 'The IDs of files or folders that are in the trash.' },
  ],
  sample: { ...BULK_SAMPLE, queued: [] },
  outputFields: [
    { key: 'queued[]operationId', label: 'Queued Operation ID' },
    { key: 'queued[]status', label: 'Queued Operation Status' },
  ],
  request: ({ inputData }) => ({
    path: '/v1/trash/delete',
    body: { fileIds: listOf(inputData.fileIds) },
  }),
});

const emptyTrash = createAction({
  key: 'empty_trash',
  noun: 'Trash',
  label: 'Empty Trash',
  description:
    'Deletes everything in the trash of a bucket for good, from Nubbo and from the bucket. This cannot be undone. A large trash continues in the background and returns an Operation ID and status instead of the result.',
  inputFields: [bucketField(true, 'The bucket whose trash is emptied.')],
  sample: { status: 'done', deleted: 3, failed: 0, failedCodes: {} },
  outputFields: operationFields,
  request: ({ inputData }) => ({
    path: '/v1/trash/empty',
    body: { bucketId: inputData.bucketId },
  }),
});

const cancelOperation = createAction({
  key: 'cancel_operation',
  noun: 'Operation',
  label: 'Cancel Operation',
  description:
    'Stops an operation that runs in the background. What was already done stays done. Only the API key that started it can cancel it, and a finished one cannot be canceled.',
  inputFields: [
    {
      key: 'operationId',
      label: 'Operation ID',
      required: true,
      helpText: 'From the step that started it.',
    },
  ],
  sample: {
    ...OPERATION_DETAIL_SAMPLE,
    status: 'running',
    cancelled: true,
    progress: { done: 40, total: 120 },
    finishedAt: null,
  },
  request: ({ inputData }) => ({
    path: `/v1/operations/${idPath(inputData.operationId)}/cancel`,
  }),
});

const addFileLabel = createAction({
  key: 'add_file_label',
  noun: 'Label',
  label: 'Add Label to File',
  description: 'Adds a label to a file or folder.',
  inputFields: [fileIdField(), labelIdField],
  sample: FILE_LABELS_SAMPLE,
  request: (bundle) => ({
    path: `/v1/files/${idPath(bundle.inputData.fileId)}/labels/${idPath(bundle.inputData.labelId)}`,
  }),
});

const removeFileLabel = createAction({
  key: 'remove_file_label',
  noun: 'Label',
  label: 'Remove Label From File',
  description: 'Removes a label from a file or folder.',
  inputFields: [fileIdField(), labelIdField],
  sample: { ...FILE_LABELS_SAMPLE, labelIds: [] },
  request: (bundle) => ({
    method: 'DELETE',
    repeatable: true,
    path: `/v1/files/${idPath(bundle.inputData.fileId)}/labels/${idPath(bundle.inputData.labelId)}`,
  }),
});

const downloadFile = {
  key: 'download_file',
  noun: 'File',
  display: {
    label: 'Download File',
    description:
      'Gets a file from its storage provider for the next steps, with a temporary download link.',
  },
  operation: {
    inputFields: [
      fileIdField('The ID of the file, from a trigger or a search.'),
      {
        key: 'expiresIn',
        label: 'Link Lifetime (Seconds)',
        type: 'integer',
        helpText: 'How long the download link works. Nubbo uses its default when empty.',
      },
    ],
    perform: async (z, bundle) => {
      const fileId = bundle.inputData.fileId;
      const file = await nubboRequest(z, bundle, { path: `/v1/files/${idPath(fileId)}` });
      const link = await downloadLinkOf(z, bundle, fileId, numberOf(bundle.inputData.expiresIn));
      return withDownload(z, { ...file, url: link.url, expiresAt: link.expiresAt }, file.id);
    },
    sample: {
      ...FILE_SAMPLE,
      url: 'https://facturas.example.com/invoices/2026/invoice-0042.pdf?X-Amz-Signature=…',
      expiresAt: '2026-11-13T19:00:00.000Z',
      downloadFile: 'SAMPLE FILE',
    },
    outputFields: [
      { key: 'downloadFile', label: 'File', type: 'file' },
      { key: 'url', label: 'Download Link' },
      { key: 'expiresAt', label: 'Link Expires At', type: 'datetime' },
    ],
  },
};

module.exports = {
  FILE_SAMPLE,
  OPERATION_DETAIL_SAMPLE,
  creates: [
    createFolder,
    renameFile,
    moveFiles,
    copyFiles,
    compressFiles,
    addToFavorites,
    removeFromFavorites,
    hideFiles,
    showFiles,
    trashFiles,
    restoreFiles,
    deleteFromTrash,
    emptyTrash,
    cancelOperation,
    addFileLabel,
    removeFileLabel,
    downloadFile,
  ],
};
