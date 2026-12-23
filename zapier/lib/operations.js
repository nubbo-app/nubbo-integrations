'use strict';

const { idempotencyKeyOf, nubboRequest } = require('./client');
const { duplicateGuardField } = require('./fields');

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
}) => ({
  key,
  noun,
  display: { label, description },
  operation: {
    inputFields: idempotent ? [...inputFields, duplicateGuardField] : inputFields,
    perform: async (z, bundle) => {
      const { method = 'POST', path, body, repeatable, numbersNames } = request(bundle);
      const result = await nubboRequest(z, bundle, {
        method,
        path,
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

module.exports = { createAction };
