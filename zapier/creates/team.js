'use strict';

const { idPath } = require('../lib/client');
const {
  assertPlaceChosen,
  bucketField,
  compact,
  folderPathOf,
  listOf,
  wholeBucketField,
} = require('../lib/fields');
const { createAction, deleteAction } = require('../lib/operations');
const { INVITE_SAMPLE, MEMBER_ACCESS_SAMPLE, MEMBER_SAMPLE } = require('../lib/samples');

const TEAM_KEY = 'Teams only, with a key for the whole team whose creator is an owner or admin.';

const memberIdField = {
  key: 'memberId',
  label: 'Team Member',
  required: true,
  dynamic: 'member_list.id.name',
  search: 'find_member.id',
};

const inviteIdField = {
  key: 'inviteId',
  label: 'Team Invitation',
  required: true,
  dynamic: 'invite_list.id.name',
  search: 'find_invite.id',
};

const roleField = {
  key: 'role',
  label: 'Role',
  required: true,
  choices: [
    { value: 'ADMIN', sample: 'ADMIN', label: 'Admin' },
    { value: 'MEMBER', sample: 'MEMBER', label: 'Member' },
    { value: 'VIEWER', sample: 'VIEWER', label: 'Viewer' },
  ],
};

const levelField = (required) => ({
  key: 'level',
  label: 'Access Level',
  required,
  choices: [
    { value: 'VIEW', sample: 'VIEW', label: 'View' },
    { value: 'EDIT', sample: 'EDIT', label: 'Edit' },
    { value: 'MANAGE', sample: 'MANAGE', label: 'Manage' },
  ],
  helpText: 'Edit also changes files. Manage also manages access.',
});

const accessPlaceFields = [
  bucketField(false, 'Choose a bucket or a project.'),
  {
    key: 'folder',
    label: 'Folder',
    helpText: 'A folder of the bucket, such as `clients/acme/`. Leave empty for the whole bucket.',
  },
  {
    key: 'projectId',
    label: 'Project',
    dynamic: 'project_list.id.name',
    search: 'find_project.id',
    helpText: 'Choose a project or a bucket.',
  },
];

const accessPlaceOf = (inputData) =>
  compact({
    bucketId: inputData.bucketId || undefined,
    projectId: inputData.projectId || undefined,
    folder: folderPathOf(inputData.folder) || undefined,
  });

const changedPlaceOf = (z, inputData) => {
  if (inputData.bucketId) {
    assertPlaceChosen(z, inputData.wholeBucket === true, [inputData.folder]);
  }
  return accessPlaceOf(inputData.wholeBucket ? { ...inputData, folder: undefined } : inputData);
};

const changedPlaceFields = accessPlaceFields.flatMap((field) =>
  field.key === 'folder'
    ? [{ ...field, helpText: 'A folder of the bucket, such as `clients/acme/`.' }, wholeBucketField]
    : [field],
);

const invitedAccessOf = (inputData) => {
  const { level } = inputData;
  const folders = listOf(inputData.folders);
  return compact({
    buckets: listOf(inputData.bucketIds)?.map((bucketId) => ({ bucketId, level })),
    folders: folders?.map((folder) => ({
      bucketId: inputData.folderBucketId,
      folder: folderPathOf(folder),
      level,
    })),
    projects: listOf(inputData.projectIds)?.map((projectId) => ({ projectId, level })),
  });
};

const changeMemberRole = createAction({
  key: 'change_member_role',
  noun: 'Team Member',
  label: 'Change Team Member Role',
  description: `Changes the role of a team member, who is told by email. ${TEAM_KEY}`,
  inputFields: [memberIdField, roleField],
  sample: MEMBER_SAMPLE,
  request: ({ inputData }) => ({
    method: 'PATCH',
    path: `/v1/team/members/${idPath(inputData.memberId)}`,
    body: { role: inputData.role },
  }),
});

const removeMember = deleteAction({
  key: 'remove_member',
  noun: 'Team Member',
  label: 'Remove Team Member',
  description: `Removes a person from the team and tells them by email. This cannot be undone. What they made stays in the team and their automation rules pause. ${TEAM_KEY}`,
  field: memberIdField,
  path: '/v1/team/members',
  sampleId: MEMBER_SAMPLE.id,
});

const invitePeople = createAction({
  key: 'invite_people',
  idempotent: true,
  noun: 'Team Invitation',
  label: 'Invite People to Team',
  description: `Sends an email invitation to join the team. Each one takes a seat. People already in the team or invited are skipped. ${TEAM_KEY}`,
  inputFields: [
    { key: 'emails', label: 'Emails', required: true, list: true },
    roleField,
    levelField(false),
    {
      key: 'bucketIds',
      label: 'Buckets',
      list: true,
      dynamic: 'bucket_list.id.name',
      helpText:
        'Buckets the person reaches on joining, with the access level above. Admins reach everything.',
    },
    {
      key: 'projectIds',
      label: 'Projects',
      list: true,
      dynamic: 'project_list.id.name',
      helpText: 'Projects the person reaches on joining, with the access level above.',
    },
    { ...bucketField(false, 'The bucket of the folders below.'), key: 'folderBucketId' },
    {
      key: 'folders',
      label: 'Folders',
      list: true,
      helpText: 'Folders of that bucket the person reaches on joining, such as `clients/acme/`.',
    },
  ],
  sample: { sent: [{ id: INVITE_SAMPLE.id, email: INVITE_SAMPLE.email }], skipped: [] },
  request: ({ inputData }, z) => {
    const access = invitedAccessOf(inputData);
    if (Object.keys(access).length > 0 && !inputData.level) {
      throw new z.errors.Error(
        'Choose the Access Level of the buckets, projects or folders.',
        'ZAPIER_ACCESS_LEVEL_REQUIRED',
        400,
      );
    }
    return {
      path: '/v1/team/invites',
      body: { emails: listOf(inputData.emails), role: inputData.role, ...access },
    };
  },
});

const resendInvite = createAction({
  key: 'resend_invite',
  noun: 'Team Invitation',
  label: 'Resend Team Invitation',
  description: `Sends an invitation again with a new link. The previous link stops working. ${TEAM_KEY}`,
  inputFields: [inviteIdField],
  sample: INVITE_SAMPLE,
  request: ({ inputData }) => ({
    path: `/v1/team/invites/${idPath(inputData.inviteId)}/resend`,
  }),
});

const revokeInvite = deleteAction({
  key: 'revoke_invite',
  noun: 'Team Invitation',
  label: 'Revoke Team Invitation',
  description: `Cancels an invitation, so its link stops working and its seat is free again. This cannot be undone. ${TEAM_KEY}`,
  field: inviteIdField,
  path: '/v1/team/invites',
  sampleId: INVITE_SAMPLE.id,
});

const setAccess = createAction({
  key: 'set_access',
  noun: 'Access',
  label: 'Give or Change Access',
  description: `Gives a team member access to a bucket, a folder or a project, or changes its level. ${TEAM_KEY}`,
  inputFields: [memberIdField, ...changedPlaceFields, levelField(true)],
  sample: MEMBER_ACCESS_SAMPLE,
  request: ({ inputData }, z) => ({
    method: 'PUT',
    path: '/v1/team/access',
    repeatable: true,
    body: {
      memberId: inputData.memberId,
      ...changedPlaceOf(z, inputData),
      level: inputData.level,
    },
  }),
});

const removeAccess = createAction({
  key: 'remove_access',
  noun: 'Access',
  label: 'Remove Access',
  description: `Takes away the access a team member was given to a bucket, a folder or a project. Access that comes from elsewhere stays. ${TEAM_KEY}`,
  inputFields: [memberIdField, ...changedPlaceFields],
  sample: { memberId: MEMBER_SAMPLE.id, bucketId: MEMBER_ACCESS_SAMPLE.buckets[0].bucketId },
  request: ({ inputData }, z) => ({
    method: 'DELETE',
    path: '/v1/team/access',
    params: { memberId: inputData.memberId, ...changedPlaceOf(z, inputData) },
  }),
  after: (z, { inputData }) => ({ memberId: inputData.memberId, ...changedPlaceOf(z, inputData) }),
});

module.exports = {
  TEAM_KEY,
  accessPlaceFields,
  accessPlaceOf,
  creates: [
    invitePeople,
    resendInvite,
    revokeInvite,
    changeMemberRole,
    removeMember,
    setAccess,
    removeAccess,
  ],
};
