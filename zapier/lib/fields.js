'use strict';

const bucketField = (required = true, helpText = 'The bucket in Nubbo.') => ({
  key: 'bucketId',
  label: 'Bucket',
  required,
  dynamic: 'bucket_list.id.name',
  helpText,
});

const fileIdField = (helpText = 'The ID of the file or folder, from a trigger or a search.') => ({
  key: 'fileId',
  label: 'File ID',
  required: true,
  search: 'find_file.id',
  helpText,
});

const fileIdsField = {
  key: 'fileIds',
  label: 'File IDs',
  required: true,
  list: true,
  helpText: 'The IDs of the files or folders, from a trigger or a search.',
};

const conflictField = (choices, fallback, helpText) => ({
  key: 'conflict',
  label: 'If the Name Is Taken',
  choices,
  default: fallback,
  helpText,
});

const CONFLICT_CHOICES = {
  fail: 'Stop with an error',
  rename: 'Keep both, renaming the new one',
  skip: 'Skip it',
  replace: 'Replace the existing one (it goes to the trash)',
};

const conflictChoices = (...keys) =>
  keys.map((key) => ({ value: key, sample: key, label: CONFLICT_CHOICES[key] }));

const expiresAtField = (helpText) => ({
  key: 'expiresAt',
  label: 'Expires At',
  type: 'datetime',
  helpText,
});

const passwordField = (helpText) => ({
  key: 'accessPhrase',
  label: 'Visitor Password',
  helpText,
});

const isoDateOf = (value) => {
  if (value === undefined || value === null || value === '') return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toISOString();
};

const numberOf = (value) => {
  if (value === undefined || value === null || value === '') return undefined;
  const number = Number(value);
  return Number.isFinite(number) ? number : value;
};

const booleanOf = (value) => {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value === 'boolean') return value;
  return ['true', 'yes', '1'].includes(String(value).toLowerCase());
};

const listOf = (value) => {
  if (value === undefined || value === null || value === '') return undefined;
  const items = (Array.isArray(value) ? value : String(value).split(','))
    .map((item) => String(item).trim())
    .filter(Boolean);
  return items.length > 0 ? items : undefined;
};

const clearField = (choices) => ({
  key: 'clear',
  label: 'Remove',
  list: true,
  choices: Object.entries(choices).map(([value, label]) => ({ value, sample: value, label })),
  helpText: 'Settings to take off. A setting chosen here wins over a new value above.',
});

const clearedOf = (value, emptyValues = {}) =>
  Object.fromEntries((listOf(value) ?? []).map((key) => [key, emptyValues[key] ?? null]));

const jsonOf = (z, value, label) => {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value === 'object') return value;
  try {
    const parsed = JSON.parse(value);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed;
  } catch {}
  throw new z.errors.Error(`${label} must be a JSON object.`, 'ZAPIER_INVALID_JSON', 400);
};

const compact = (object) =>
  Object.fromEntries(Object.entries(object).filter(([, value]) => value !== undefined));

const folderPathOf = (value) => {
  const path = String(value ?? '')
    .trim()
    .replace(/^\/+/, '');
  return path && !path.endsWith('/') ? `${path}/` : path;
};

const isBucketRoot = (value) =>
  String(value ?? '')
    .split('/')
    .every((part) => ['', '.'].includes(part.trim()));

const wholeBucketField = {
  key: 'wholeBucket',
  label: 'Whole Bucket',
  type: 'boolean',
  helpText: 'Yes acts on the whole bucket. Otherwise fill in Folder.',
};

const assertPlaceChosen = (z, wholeBucket, folders) => {
  if (wholeBucket && folders.some((folder) => !isBucketRoot(folder))) {
    throw new z.errors.Error(
      'Choose the whole bucket or fill in Folder, not both.',
      'ZAPIER_WHOLE_BUCKET_AND_FOLDER',
      400,
    );
  }
  if (!wholeBucket && (folders.length === 0 || folders.some(isBucketRoot))) {
    throw new z.errors.Error(
      'Folder is empty. Fill it in, or set Whole Bucket to yes.',
      'ZAPIER_FOLDER_REQUIRED',
      400,
    );
  }
};

const destinationOf = ({ bucketId, path }) => ({
  bucketId,
  path: path === '/' ? '' : folderPathOf(path),
});

const duplicateGuardField = {
  key: 'duplicateGuard',
  label: 'Duplicate Guard',
  helpText:
    'Optional. A value unique to each Zap run, such as the trigger item ID, so retries within 24 hours reuse the first result. Leave empty to always create.',
};

module.exports = {
  assertPlaceChosen,
  wholeBucketField,
  booleanOf,
  duplicateGuardField,
  bucketField,
  clearField,
  clearedOf,
  compact,
  conflictChoices,
  conflictField,
  destinationOf,
  expiresAtField,
  fileIdField,
  fileIdsField,
  folderPathOf,
  isoDateOf,
  jsonOf,
  listOf,
  numberOf,
  passwordField,
};
