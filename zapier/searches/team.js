'use strict';

const { findAll, idPath, nubboRequest, sameName } = require('../lib/client');
const { listOf } = require('../lib/fields');
const {
  ACCESS_ENTRY_SAMPLE,
  INVITE_SAMPLE,
  MEMBER_ACCESS_SAMPLE,
  MEMBER_SAMPLE,
  REMOVAL_IMPACT_SAMPLE,
} = require('../lib/samples');
const { TEAM_KEY, accessPlaceFields, accessPlaceOf } = require('../creates/team');

const memberIdField = {
  key: 'memberId',
  label: 'Team Member',
  required: true,
  dynamic: 'member_list.id.name',
};

const findMember = {
  key: 'find_member',
  noun: 'Team Member',
  display: {
    label: 'Find Team Member',
    description:
      'Finds people of the team by name, email or role. Teams only, with a key for the whole team.',
  },
  operation: {
    inputFields: [
      { key: 'search', label: 'Name or Email' },
      {
        key: 'role',
        label: 'Role',
        choices: [
          { value: 'OWNER', sample: 'OWNER', label: 'Owner' },
          { value: 'ADMIN', sample: 'ADMIN', label: 'Admin' },
          { value: 'MEMBER', sample: 'MEMBER', label: 'Member' },
          { value: 'VIEWER', sample: 'VIEWER', label: 'Viewer' },
        ],
      },
    ],
    perform: (z, bundle) =>
      findAll(
        z,
        bundle,
        '/v1/team/members',
        { search: bundle.inputData.search, role: bundle.inputData.role },
        () => true,
      ),
    sample: MEMBER_SAMPLE,
  },
};

const memberDetail = ({ key, noun, label, description, path, sample }) => ({
  key,
  noun,
  display: { label, description: `${description} ${TEAM_KEY}` },
  operation: {
    inputFields: [{ ...memberIdField, search: 'find_member.id' }],
    perform: async (z, bundle) => {
      const detail = await nubboRequest(z, bundle, {
        path: `/v1/team/members/${idPath(bundle.inputData.memberId)}/${path}`,
        missingAsNull: true,
      });
      return detail ? [detail] : [];
    },
    sample,
  },
});

const findMemberAccess = memberDetail({
  key: 'find_member_access',
  noun: 'Access',
  label: 'Find Team Member Access',
  description: 'Shows the buckets, folders and projects a team member reaches.',
  path: 'access',
  sample: MEMBER_ACCESS_SAMPLE,
});

const checkMemberRemoval = memberDetail({
  key: 'check_member_removal',
  noun: 'Removal Impact',
  label: 'Check Team Member Removal',
  description:
    'Shows what removing a person from the team would leave behind or pause. It changes nothing.',
  path: 'removal-impact',
  sample: REMOVAL_IMPACT_SAMPLE,
});

const findInvite = {
  key: 'find_invite',
  noun: 'Team Invitation',
  display: {
    label: 'Find Team Invitation',
    description: `Finds team invitations by email. ${TEAM_KEY}`,
  },
  operation: {
    inputFields: [{ key: 'email', label: 'Email', helpText: 'Leave empty to get every one.' }],
    perform: (z, bundle) => {
      const { email } = bundle.inputData;
      return findAll(
        z,
        bundle,
        '/v1/team/invites',
        { search: email },
        (invite) => !email || sameName(email)(invite.email),
      );
    },
    sample: INVITE_SAMPLE,
  },
};

const checkInvites = {
  key: 'check_invites',
  noun: 'Team Invitation',
  display: {
    label: 'Check Emails Before Inviting',
    description: `Shows which emails an invitation to the team would skip and why. It sends nothing. ${TEAM_KEY}`,
  },
  operation: {
    inputFields: [{ key: 'emails', label: 'Emails', required: true, list: true }],
    perform: async (z, bundle) => [
      await nubboRequest(z, bundle, {
        method: 'POST',
        path: '/v1/team/invites/check',
        body: { emails: listOf(bundle.inputData.emails) },
      }),
    ],
    sample: {
      conflicts: [
        {
          email: 'ana@example.com',
          code: 'TEAM_INVITE_ALREADY_MEMBER',
          message: 'That person is already part of the team',
        },
      ],
    },
  },
};

const findAccess = {
  key: 'find_access',
  noun: 'Access',
  display: {
    label: 'Find Who Has Access',
    description: `Finds the people who reach a bucket, a folder or a project and how. ${TEAM_KEY}`,
  },
  operation: {
    inputFields: [...accessPlaceFields, { key: 'search', label: 'Name or Email' }],
    perform: (z, bundle) =>
      findAll(
        z,
        bundle,
        '/v1/team/access',
        {
          ...accessPlaceOf(bundle.inputData),
          search: bundle.inputData.search,
          limit: undefined,
        },
        () => true,
      ),
    sample: ACCESS_ENTRY_SAMPLE,
  },
};

module.exports = [
  findMember,
  findMemberAccess,
  checkMemberRemoval,
  findInvite,
  checkInvites,
  findAccess,
];
