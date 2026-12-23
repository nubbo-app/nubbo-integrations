'use strict';

const { idempotencyKeyOf, idPath, nubboRequest } = require('./client');
const { duplicateGuardField } = require('./fields');

const operationFields = [
  { key: 'operationId', label: 'Operation ID' },
  { key: 'status', label: 'Operation Status' },
];

const createAction = ({
  key,
  noun,
  label,
  description,
  inputFields,
  sample,
  outputFields,
  request,
  after,
  idempotent = false,
  duplicateGuard = duplicateGuardField,
  hidden = false,
}) => ({
  key,
  noun,
  display: { label, description, ...(hidden ? { hidden } : {}) },
  operation: {
    inputFields: idempotent ? [...inputFields, duplicateGuard] : inputFields,
    perform: async (z, bundle) => {
      const { method = 'POST', path, params, body, repeatable, numbersNames } = request(bundle, z);
      const result = await nubboRequest(z, bundle, {
        method,
        path,
        params,
        body,
        repeatable,
        numbersNames,
        idempotencyKey: idempotent ? idempotencyKeyOf(z, bundle, key) : undefined,
      });
      return after ? after(z, bundle, result) : result;
    },
    sample,
    ...(outputFields ? { outputFields } : {}),
  },
});

const deleteAction = ({ key, noun, label, description, field, path, sampleId }) =>
  createAction({
    key,
    noun,
    label,
    description,
    inputFields: [field],
    sample: { id: sampleId },
    request: ({ inputData }) => ({
      method: 'DELETE',
      path: `${path}/${idPath(inputData[field.key])}`,
    }),
    after: (z, { inputData }) => ({ id: inputData[field.key] }),
  });

module.exports = { createAction, deleteAction, operationFields };
