'use strict';

const {
  bucketField,
  compact,
  destinationOf,
  duplicateGuardField,
  fileIdsField,
  listOf,
} = require('../lib/fields');
const { nubboRequest } = require('../lib/client');
const { createAction, operationFields } = require('../lib/operations');
const { AI_CREDITS_SAMPLE } = require('../lib/samples');

const LANGUAGES = [
  'Basque',
  'Bulgarian',
  'Catalan',
  'Chinese (Simplified)',
  'Chinese (Traditional)',
  'Croatian',
  'Czech',
  'Danish',
  'Dutch',
  'English',
  'Estonian',
  'Finnish',
  'French',
  'Galician',
  'German',
  'Greek',
  'Hindi',
  'Hungarian',
  'Indonesian',
  'Italian',
  'Japanese',
  'Korean',
  'Latvian',
  'Lithuanian',
  'Norwegian',
  'Polish',
  'Portuguese (Brazil)',
  'Portuguese (Portugal)',
  'Romanian',
  'Russian',
  'Slovak',
  'Slovenian',
  'Spanish',
  'Swedish',
  'Thai',
  'Turkish',
  'Ukrainian',
  'Vietnamese',
];

const AI_KEY = 'Needs Nubbo AI on and allowed for this API key.';

const writeDocument = createAction({
  key: 'write_ai_document',
  idempotent: true,
  duplicateGuard: {
    ...duplicateGuardField,
    helpText:
      'A value unique to each Zap run, such as the trigger item ID. If the step is repeated within 24 hours, it returns the first document. Leave empty and a repeat writes a second document and uses AI credits again.',
  },
  noun: 'AI Document',
  label: 'Write AI Document',
  description: `Reads files and folders with Nubbo AI and writes a new Markdown document in a folder. It runs in the background and returns an Operation ID and status; Find Operation shows the Document ID. ${AI_KEY} Uses AI credits.`,
  inputFields: [
    {
      key: 'kind',
      label: 'Kind',
      required: true,
      default: 'analyze',
      choices: [
        { value: 'analyze', sample: 'analyze', label: 'Answer a question or summarize' },
        { value: 'generate', sample: 'generate', label: 'Write a new document' },
      ],
    },
    { ...fileIdsField, helpText: 'The files to read. A folder reads every file inside it.' },
    {
      key: 'question',
      label: 'Question',
      type: 'text',
      helpText: 'For answering a question. Leave empty for a summary.',
    },
    {
      key: 'template',
      label: 'Template',
      choices: [
        { value: 'report', sample: 'report', label: 'Report' },
        { value: 'proposal', sample: 'proposal', label: 'Proposal' },
        { value: 'brief', sample: 'brief', label: 'Brief' },
        { value: 'delivery_email', sample: 'delivery_email', label: 'Delivery email' },
        { value: 'gallery_welcome', sample: 'gallery_welcome', label: 'Gallery welcome' },
        { value: 'minutes', sample: 'minutes', label: 'Meeting minutes' },
      ],
      helpText: 'For writing a new document. Fill in a template, a saved template or instructions.',
    },
    {
      key: 'templateId',
      label: 'Saved Template ID',
      helpText: 'For writing a new document from a template saved in Nubbo.',
    },
    {
      key: 'instruction',
      label: 'Instructions',
      type: 'text',
      helpText: 'For writing a new document: what to write.',
    },
    bucketField(true, 'The bucket the document goes to.'),
    {
      key: 'path',
      label: 'Destination Folder',
      required: true,
      helpText:
        'The folder for the document, such as `reports/`. Use `/` for the top of the bucket.',
    },
    {
      key: 'name',
      label: 'Document Name',
      helpText: 'Without extension. Leave empty to let Nubbo choose one.',
    },
    {
      key: 'language',
      label: 'Language',
      choices: LANGUAGES,
      helpText: 'The language to write in. Leave empty for the language of the key owner.',
    },
    {
      key: 'timezone',
      label: 'Time Zone',
      helpText: 'For the dates in the document, such as `Europe/Madrid`.',
    },
  ],
  sample: { operationId: '0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a70', status: 'queued' },
  outputFields: operationFields,
  request: ({ inputData }) => ({
    path: '/v1/ai/documents',
    body: compact({
      kind: inputData.kind,
      fileIds: listOf(inputData.fileIds),
      question: inputData.question || undefined,
      template: inputData.template || undefined,
      templateId: inputData.templateId || undefined,
      instruction: inputData.instruction || undefined,
      output: destinationOf(inputData),
      name: inputData.name || undefined,
      language: inputData.language || undefined,
      timezone: inputData.timezone || undefined,
    }),
  }),
});

const getAiCredits = {
  key: 'get_ai_credits',
  noun: 'AI Credits',
  display: {
    label: 'Get AI Credits',
    description: 'Gets the AI credits left in the space. Reading them uses none.',
  },
  operation: {
    inputFields: [],
    perform: (z, bundle) => nubboRequest(z, bundle, { path: '/v1/ai/credits' }),
    sample: AI_CREDITS_SAMPLE,
  },
};

module.exports = { AI_KEY, creates: [writeDocument, getAiCredits] };
