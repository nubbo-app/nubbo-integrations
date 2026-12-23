# Nubbo for Zapier

Nubbo is a workspace for all your S3-compatible storage.

The Zapier integration for [Nubbo](https://nubbo.app). It connects with a Nubbo API key and works through the public API (`/v1`, reference at `https://api.nubbo.app/v1/docs`). Built with the Zapier Platform CLI (`zapier-platform-core` 19, JavaScript).

The API, and so this integration, comes with the Pro and Teams plans.

## What it offers

**Triggers** (polling, deduplicated by Zapier on the event `id`):

| Trigger | API |
|---|---|
| New File | `GET /v1/triggers/new-files` (bucket and folder filters) |
| New File Request Upload | `GET /v1/triggers/new-inbox-uploads` (file request filter) |
| New Activity Event | `GET /v1/triggers/new-activity` (event types filter) |

New File and New Activity Event skip, by default, what the same API key did («Ignore Changes Made With This Connection's API Key»), so a Zap that writes to Nubbo does not trigger itself. The API leaves those events out (`excludeOwnKey=true`) before counting, so they do not count toward the monthly trigger events. File triggers carry a `downloadFile` field: the file, fetched from the storage provider through a fresh presigned link when a later step uses it.

**Actions**:

| Area | Actions |
|---|---|
| Files and folders | Upload File, Download File, Create Folder, Rename File or Folder, Move Files and Folders, Copy Files and Folders, Compress Into a ZIP, Add to Favorites, Remove From Favorites, Hide Files and Folders, Show Files and Folders, Add Label to File, Remove Label From File, Cancel Operation |
| Trash | Move to Trash, Restore From Trash, Delete From Trash Permanently, Empty Trash |
| Share links | Create, Update and Delete Share Link |
| File requests | Create, Update and Delete File Request |
| Galleries | Create, Update and Delete Gallery |
| Embeds | Create, Update and Delete Embed |
| Automation rules | Create, Update, Delete, Pause and Resume Automation Rule |
| Labels | Create, Update and Delete Label, Merge Labels |
| Projects | Create, Update and Delete Project, Archive or Restore Project, Add Items to Project, Remove Items From Project |
| Team | Invite People to Team, Resend Team Invitation, Revoke Team Invitation, Change Team Member Role, Remove Team Member, Give or Change Access, Remove Access |
| Nubbo AI | Write AI Document |

**Searches**:

| Area | Searches |
|---|---|
| Files and folders | Find File or Folder (needs a File ID, Name or Bucket), List Folder, Find Items in Trash, Find Operation, Find Bucket |
| Resources | Find Share Link, Find File Request, Find Files Received, Find Gallery, Find Embed, Find Automation Rule, Find Project, Find Archived Project |
| Labels | Find Label (with Find or Create Label), Find Label Group |
| Activity | Find Activity, Get Statistics |
| Team | Find Team Member, Find Team Member Access, Check Team Member Removal, Find Team Invitation, Check Emails Before Inviting, Find Who Has Access |
| Nubbo AI | Find AI Document, Get AI Credits |

The team steps work in teams only, with a key for the whole team whose creator is an owner or admin. The Nubbo AI steps need Nubbo AI on and allowed for the API key. Delete steps cannot be undone.

`set_automation_state` (Pause or Resume Automation Rule) is hidden from new Zaps and keeps working in the ones that use it; Pause Automation Rule and Resume Automation Rule replace it.

Hidden triggers feed the dropdowns (buckets, file requests, labels, label groups, projects, share links, galleries, embeds, automation rules, team members, team invitations).

## How it talks to the API

- **Authentication**: one field, the API key, sent as `Authorization: Bearer nbk_…` only to the Nubbo API, never to storage providers or file URLs. The connection test is `GET /v1/me` (not metered) and the connection label is `<space> (<key name>)`.
- **Base URL**: `https://api.nubbo.app`. The `NUBBO_BASE_URL` environment variable overrides it for the live tests below; the published version never sets it.
- **Files**: uploads start with `POST /v1/buckets/{bucketId}/uploads`, send the bytes straight to the presigned URL and finish with `POST /v1/uploads/{uploadId}/complete`. Downloads sign a link with `POST /v1/files/{fileId}/download-link` and fetch it from the provider. File content never passes through Nubbo. Uploads are buffered in memory, so Upload File takes files up to 100 MB and stops with `ZAPIER_FILE_TOO_LARGE` above it, before downloading when the source announces its size.
- **Triggers**: Zapier keeps no cursor between polls, so live polls send `resume=true` without `since`. The API continues after the last items it delivered to the Zap's flow with up to 50 new items a poll, so a burst larger than that arrives over the next polls instead of being cut to the latest 50. Each poll also brings the previous poll's items again, already counted: one lost answer loses nothing and Zapier drops the repeats by `id`. The first resume poll of a flow, and the first after 24 hours without polls, returns nothing and starts from now, so old items never run the Zap. The app reverses each page so the newest comes first. The poll that fills Zapier's deduplication list when a Zap is turned on sends `seed=true`, which does the same: it moves the flow to now, returns nothing and counts nothing. Sample loads get the latest 50 items. Polls without a Zap id send neither `seed` nor `resume`, because every Zap of the key would share one position, and get the latest 50 items. Each poll sends `X-Nubbo-Flow: zapier:<zap id>` (`zapier:<zap id>:sample` when the editor loads samples), so Zaps sharing a key keep apart. When Zapier does not pass the Zap id, every Zap of the key shares the flow `zapier`. The API accepts up to 20 combinations of flow and filter per key and trigger polled in the last 24 hours (a flow not polled for 30 days starts again as new). Each Zap uses two (live and sample), so one key serves about 10 Zaps per trigger at a time; use another key beyond that.
- **Background operations**: Move Files and Folders finishes small moves of files in the step. Folder moves, moves to another bucket and moves of large selections or very large files continue in Nubbo. A folder rename that Nubbo runs in the background returns the folder when it finishes within 15 seconds and otherwise also continues in Nubbo. Renaming a file over 5 GB also continues in Nubbo. The step then succeeds without the moved items or the renamed item and returns the operation instead, for example `{"operationId": "0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a70", "status": "queued"}` (the answer says `queued`; `GET /v1/operations/{operationId}` reports `queued`, `running`, `done` or `failed`). Both actions offer **Operation ID** and the status as fields for later steps; Operation ID is empty when the step finished in the call. The operation finishes on its own. To follow it, map Operation ID into Find Operation, for example after a Delay by Zapier step; Cancel Operation stops it with the API key that started it. When `status` is `done` or `failed`, check `failedCount` and `failedCodes` (and `error.code` when it is `failed`): a folder can still fail, for example with `FILES_MOVE_INTERRUPTED`; sending the same move or rename again finishes it. `failedCount` and `failedCodes` also include files that stayed in the old place because the new one already had a file with that name. When everything reached its new place but some originals are still in the old one, the call succeeds with the usual output plus `sourcesLeft: true`. Nubbo deletes those originals later if it can confirm the copy; otherwise they stay there as their own files. Both actions offer it as **Originals Left**. Copy Files and Folders, Compress Into a ZIP, Restore From Trash, Empty Trash and Write AI Document return the operation the same way when they continue in Nubbo; for a ZIP, Find Operation shows the File ID of the new file, and for an AI document its Document ID. Delete From Trash Permanently can start more than one operation, so it lists them in `queued`, each with its `operationId`, `status` and `fileIds`.
- **Nubbo AI**: Zapier gives a step 30 seconds and has no way to extend it without a callback from the API. Processing a file (`POST /v1/ai/files/{fileId}/process`) and asking a folder (`POST /v1/ai/ask`) answer in the call and can take up to two minutes, so a step could time out after using credits. They are not offered here. Write AI Document covers questions and summaries over files because it runs in the background.
- **Idempotency**: Zapier gives an action no run id that stays the same across retries of one step, and the input values alone cannot tell a retry from a new run with the same input, so keys are never derived from the input. The actions where a duplicate would hurt (Upload File, Create Share Link, Create File Request, Create Gallery, Create Embed, Create Automation Rule, Create Project, Copy Files and Folders, Compress Into a ZIP, Invite People to Team, Write AI Document) have an optional **Duplicate Guard** field: map a value unique to each run, usually the ID of the trigger item, and the step sends `Idempotency-Key: zapier-<sha256 of the Zap id, the action and that value>` (Upload File uses one key for the upload start and another per upload for its completion). A retry of that run within 24 hours replays the first answer; another run, with another value, creates again. Left empty, every run creates. Create Folder (it skips a folder that exists by default), Create Label (a taken name is refused) and the actions that change state (rename, move, trash, restore, labels, updates, pause and resume) have no such field, so they always run. Every POST and PATCH without a guard sends a random key made for that one call, only so that the call can be repeated safely while the step runs (see Temporary errors).
- **Limits**: `API_RATE_LIMITED` and `API_TRIGGER_TOO_FREQUENT` throw Zapier's `ThrottledError` with the `Retry-After` delay (the API sends whole seconds; an HTTP date is also understood, then `X-RateLimit-Reset`, then 60 seconds), so Zapier retries later. `API_QUOTA_EXCEEDED` and `API_KEY_FAILURES` are plain errors (the quota only resets with the period). A 401 asks to reconnect the account. New Activity Event keeps the saved search types and `RULE_PAUSED_CREATOR_REMOVED` as «(deprecated)» choices, so saved Zaps keep their selection; the API accepts them and they match nothing. `WORKSPACE_READ_ONLY` (a write in a team whose subscription is unpaid) throws `HaltedError`, so the Zap stays on and the step can be replayed once the team's owner pays.
- **Temporary errors**: a 502, 503 or 504 is repeated inside the step after 1, 2, 4 and 8 seconds, or after the `Retry-After` of the answer. Zapier gives a step 30 seconds in all, so waits stop 20 seconds after the step's first request. Repeats of a POST or PATCH carry the same `Idempotency-Key`, so Nubbo applies the change once even when it was made and only the answer was lost. Deletes are not repeated, except Remove Label From File. If a repeat finds the first call still running (`API_IDEMPOTENCY_IN_PROGRESS`), it waits too. Creating a folder, renaming, copying or compressing with the conflict option set to rename is repeated only when the answer did not come from Nubbo itself: after an error from Nubbo, a second run could add another number to the name. When the `Retry-After` does not fit, reads and the actions with a Duplicate Guard filled in throw `ThrottledError`, so Zapier runs the step again later; any other change ends as an error instead, because running the whole step again could make the change twice.
- **Errors** show the API message, its code and the request id. When the answer carries `details.upgradeUrl` (plan and team refusals) and the message does not name it, the error adds it, so the person knows where to upgrade or pay.

## Develop

```sh
cd zapier
npm ci
npm run validate          # schema checks offline; Zapier's integration checks use the saved login
npm test                  # unit tests; the live tests skip without the variables below
```

Live tests run against a Nubbo API you control (never production):

```sh
NUBBO_BASE_URL=http://localhost:<port> \
NUBBO_TEST_API_KEY=nbk_… \
NUBBO_TEST_READ_API_KEY=nbk_… \
npm test
```

They need a Pro space with one bucket, a read-and-write whole-space key and, optionally, a read key. They create files under `zapier-tests/<run>/` and use about 50 requests, so wait a minute between runs (60 requests a minute per Pro key).

## Publishing (owner)

These steps need the Zapier developer account on info@nubbo.app. Run them from `zapier/`. The integration is registered; `.zapierapprc` holds its id.

1. Log in:

   ```sh
   npm ci
   npx zapier-platform login
   ```

2. Check the remote state: `npx zapier-platform versions` and `npx zapier-platform env:get <version>` (the `version` in `package.json`).

3. Push the version. If an older push set `NUBBO_BASE_URL`, remove it so the version uses production:

   ```sh
   npx zapier-platform push
   npx zapier-platform env:unset <version> NUBBO_BASE_URL
   ```

4. With a production key, build one Zap for each trigger, action and search, turn them on and run each one successfully (checks T001 to T005). Include a Zap where a later step uses the File field of New File or Download File, so the file is fetched from the provider. Check in `npx zapier-platform logs --type=http` that trigger polls carry `X-Nubbo-Flow: zapier:<zap id>`.

5. Invite at least two more users and have them turn on live Zaps: check S001 asks for 3 users with live Zaps, and S002 asks for a live Zap on every trigger, action and search. Run `npx zapier-platform validate` until no publishing task is left.

   ```sh
   npx zapier-platform users:add tester@example.com <version>
   npx zapier-platform validate
   ```

6. In the Zapier developer platform, fill in the listing:
   - Description: `Nubbo is a workspace for all your S3-compatible storage.`
   - Logo, homepage `https://nubbo.app`, and the category chosen at register.
   - An admin with an @nubbo.app email.
   - A test account for Zapier's reviewers on `integration-testing@zapier.com`: a Nubbo account with a non-expiring Pro plan, one bucket and a key.

7. Until S001, S002 and T001 pass, the integration stays private. Share it with the invite link: in the Platform UI, open **My Integrations**, choose Nubbo, then **Manage › Sharing**, and copy the public invite link.

8. Once those checks pass, and with the owner's consent, promote the version and send the public submission form:

   ```sh
   npx zapier-platform promote <version>
   ```

9. For a later version, once it is promoted, check with `npx zapier-platform versions` which version the live Zaps use and move them to the new one:

   ```sh
   npx zapier-platform versions
   npx zapier-platform migrate 1.0.0 1.1.0
   ```

## License

[MIT](../LICENSE)
