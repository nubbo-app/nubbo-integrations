# Nubbo app for Make

The source of the Nubbo app for [Make](https://www.make.com). It runs on the Nubbo public API (`/v1`, reference at `https://api.nubbo.app/v1/docs`). The layout is the local development format of the Make Apps Editor for VS Code: one `makecomapp.json` manifest and one folder per component.

## What the app has

| Component | Items |
|---|---|
| Connection | `nubbo`: an API key (`nbk_…`) for `api.nubbo.app`. Verified with `GET /v1/me`; the connection shows the space and the key name. |
| Triggers (polling) | Watch new files, Watch new file request uploads, Watch new activity |
| Account | Get the API key and quota |
| Buckets | List buckets |
| Files and folders | List a folder, Search files, Get a file or folder, Create a folder, Rename a file or folder, Move files and folders, Copy files and folders, Compress into a ZIP, Add to favorites, Remove from favorites, Hide, Show, Get an operation, Wait until done, Cancel an operation, Get a download link, Add a label to a file, Remove a label from a file |
| Uploads and downloads | Upload a file, Download a file, Start an upload, Sign upload parts, Complete an upload, Abort a multipart upload |
| Trash | Move to the trash, Restore from the trash, List the trash, Delete from the trash permanently, Empty the trash |
| Labels | List labels, Create a label, Update a label, Merge labels, Delete a label, List label groups |
| Projects | List projects, Get a project, Create a project, Update a project (also archives it), Delete a project, Add items to a project, Remove items from a project |
| Share links, file requests, galleries, embeds | List, create, get, update and delete for each; plus List file request uploads |
| Automation rules | List, create, get, update, delete, pause, resume |
| Activity | List activity |
| Statistics | Get statistics |
| Team | List team members, Change the role of a team member, Check a team member removal, Remove a team member, List team invitations, Invite people to the team, Check emails before inviting, Resend a team invitation, Revoke a team invitation, List who has access, Get the access of a team member, Give or change access, Remove access |
| Nubbo AI | Process a file with Nubbo AI, Ask about a folder, Write an AI document, Get an AI document, Get the AI credits |
| Other | Make an API call |
| RPCs | `listBuckets`, `listInboxes`, `listLabels`, `listLabelGroups`, `listProjects`, `listLinks`, `listGalleries`, `listEmbeds`, `listAutomations`, `listMembers`, `listInvites` (dynamic options of the select fields) |

## Layout

```text
makecomapp.json         manifest: components, code files, Make origin
general/base.iml.json   base URL ({{connection.baseUrl}}/v1), timeout, error mapping, log sanitization
general/common.json     common data: the request timeout
general/readme.md       the app description that Make shows to users
connections/nubbo/      connection communication and parameters
modules/<id>/           communication, epoch (triggers), static and mappable parameters, interface, samples, scope
modules/groups.json     module groups in the Make module picker
rpcs/<id>/              dynamic options for select fields
assets/icon-512.png     app icon to upload in the app settings
scripts/deploy.mjs      deploys the source to Make through its API
```

## How it works

- **Authorization in the base.** The base sends `Authorization: Bearer {{connection.apiKey}}` to `https://api.nubbo.app/v1`. The requests to the storage provider (the presigned PUT of Upload a file and the GET of Download a file) set `Authorization` to `{{undefined}}`, so the key never reaches a provider, and `log.sanitize` hides it in Make's logs.
- **Download a file** asks for the link with `fileNameInLink: false`. Make decodes the query of a URL before sending it, which breaks a file name encoded in the signed link; without it the link survives. The module returns the file object with `fileName` and `data`. Errors from the storage provider show its status and answer.
- **Make an API call** appends the path unchanged after `https://api.nubbo.app/`, so it must include the version (for example `/v1/buckets`), and a mapped value cannot send the key to another host.
- **Background moves and renames.** Move files and folders finishes small moves of files in the call. Folder moves, moves to another bucket and moves of large selections or very large files continue in Nubbo. A folder rename that Nubbo runs in the background returns the folder when it finishes within 15 seconds and otherwise also continues in Nubbo. Renaming a file over 5 GB also continues in Nubbo. The module then succeeds without the moved items or the renamed item and returns the operation instead, for example `{"operationId": "0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a70", "status": "queued"}` (the answer says `queued`; Get an operation reports `queued`, `running`, `done` or `failed`). Both modules list `operationId` and `status` in their output; `operationId` is empty when the work finished in the call. The operation finishes on its own; to wait for it, map `operationId` into Wait until done, or into Get an operation (`GET /v1/operations/{operationId}`) after a Sleep module or in a later run, until `status` is `done` or `failed`. Then check `failedCount` and `failedCodes` (and `error.code` when it is `failed`): a folder can still fail, for example with `FILES_MOVE_INTERRUPTED`; sending the same move or rename again finishes it. `failedCount` and `failedCodes` also include files that stayed in the old place because the new one already had a file with that name. When everything reached its new place but some originals are still in the old one, the call succeeds with the usual output plus `sourcesLeft: true`. Nubbo deletes those originals later if it can confirm the copy; otherwise they stay there as their own files. Both modules list it as Originals left.
- **Other background work.** Copy files and folders, Compress into a ZIP, Restore from the trash, Empty the trash and Write an AI document return `operationId` and `status` the same way when they continue in Nubbo. Get an operation then shows the file ID of a ZIP in `result.fileId` and the ID of an AI document in `documentId`. Delete from the trash permanently can start more than one operation, so it lists them in `queued`, each with its `operationId`, `status` and `fileIds`.
- **Wait until done.** It asks for the operation every 5 seconds until its `status` is `done` or `failed`, for 30 seconds by default and 240 at most, so it ends inside the 300 seconds of the app timeout. Each check counts as one API request. When the time runs out it succeeds and returns the operation with `stillRunning: true`. A failed or canceled operation also comes as output: check `status`, `cancelled` and `error.code`. Make takes the pause and the number of repeats only as fixed values, so the maximum wait is a deadline kept in `temp`, with 48 repeats as the ceiling.
- **Timeout.** Make stops a request after 40 seconds by default and allows up to 300 seconds, set in the common data and read by the base for the whole app. Process a file with Nubbo AI and Ask about a folder answer in the call and can take minutes, so the app uses 300 seconds.
- **Team and Nubbo AI.** The team modules work in teams only, with an API key for the whole team whose creator is an owner or admin. The Nubbo AI modules need Nubbo AI on and allowed for the API key.
- **Idempotency key of the AI modules.** Make repeats a module by itself after a `ConnectionError`, a `RateLimitError` or a `ModuleTimeoutError` when **Store incomplete executions** is on, and an AI call that runs twice uses credits twice. The Make documentation gives an app no variable that is the same when a module run is repeated and different between runs and bundles, so Process a file with Nubbo AI, Ask about a folder and Write an AI document have an optional **Idempotency key** field for a value the scenario maps. The app sends `Idempotency-Key: make-<sha256 of the scenario id, the module and that value>` (Process a file adds the file and the action). For 24 hours a repeat returns the first answer without using credits, a repeat while the first call still runs answers `API_IDEMPOTENCY_IN_PROGRESS`, a `ConnectionError` that Make tries again later, and a repeat after an error runs again. The same value with other input answers `[422]`. Left empty, no key is sent. The Execution ID of the scenario alone does not work, because it is the same for every bundle.
- **Dates.** Every date in an output goes through `parseDate`, so Make shows it as a date.
- **Triggers.** Make keeps only the id and the date of the last item a trigger emitted. Each item carries its own `cursor`, which resumes right after that item, and the trigger id is `<position>|<activity id>|<cursor>`. The next poll sends the part after the last `|` as `since`, so a poll continues right after the last item Make emitted, whatever the Limit. With `since` the API answers what came after, oldest first, up to 100 items; the trigger date is then the poll time plus 37 ms per place in the page (under 4 s), so Make's date filter never drops an item, each item has its own date, and the dates and the zero-padded `<position>` both follow the order of the API. Items Make did not emit come again in the next poll and are not counted twice as trigger events. Until the first item is emitted (right after the scenario is turned on, or after a start date is chosen) the poll goes without `since`: the latest 50 items come newest first, the trigger date is the item date, Make keeps those newer than the start and emits the oldest first.
- **Limit** on triggers (default 2, up to 100) is the most items one run emits. Scenarios saved before it existed keep 100.
- `X-Nubbo-Flow: make:{{scenario.id}}` gives each scenario its own position and once-a-minute floor when several scenarios share a key and filter.
- **Ignore changes made with this connection's API key** (Watch new files and Watch new activity, on by default) sends `excludeOwnKey=true`. The API leaves out what the key of this connection did before anything is counted, so those events do not count toward the monthly trigger events and never hold the cursor back. Every item still carries `madeByThisKey` (true when the action was made with the key of this connection).
- The "Choose where to start" list reads `GET /v1/activity`, not the trigger, so opening it does not take the poll slot. The epoch inherits the query of the trigger, so it drops `since` and `excludeOwnKey`, which `/v1/activity` rejects, and `inboxId` and `prefix`, because the pickers filter by themselves. Both pickers read at most three pages of 100 items (`pagination.page <= 3`, as Make recommends for RPCs) and filter them. Watch new file request uploads keeps the uploads whose `resource.id` is the chosen file request. Watch new files keeps the files whose current `file.path` starts with the Folder as typed, spaces trimmed (`indexOf(…) == 0`; IML has no `startsWith`), so a leading slash or a missing trailing slash can list differently from the trigger, which normalizes the Folder on the server. The trigger itself filters by file request and folder on the server.
- **Activity types** that no longer fire (the saved search events and `RULE_PAUSED_CREATOR_REMOVED`) stay in List activity and Watch new activity as "(deprecated)" options, so saved scenarios keep their selection. The API accepts them and they match nothing.
- Upload a file always gets one presigned PUT: `/v1` answers multipart only when the file is above 5 GB (`singleMax`) or when `multipart: true` is sent, which the module never sends, and Make's largest file size (1000 MB on Enterprise plans) is far below 5 GB. Start an upload, Sign upload parts, Complete an upload and Abort a multipart upload cover files above that size or bytes that another tool sends: Nubbo only signs the URLs, and the bytes go to them with Make's HTTP module (one PUT per part).
- Create and update modules send the filled-in parameters as they are (`omit(parameters, …)` without the path parameters), so mapping `erase` sends `null` and removes a password, an expiry date, a limit, a cover or a label group. Lists and texts that the API empties with an empty value instead of `null` (allowed file extensions, allowed sites, label description, name pattern and link password of a rule) turn `erase` into that empty value. Fields the API cannot empty (names, paths, layouts, route categories and other rule settings) ignore `erase`.
- Writes do not send `Idempotency-Key`, because Make offers no value that stays the same across its retries. Make an API call can send one.
- **Temporary errors (5xx, such as 502, 503 and 504).** Make retries a `ConnectionError` by itself with growing waits, from 1 minute to 3 hours, when **Store incomplete executions** is on in the scenario settings. It runs the module again from the start and offers no way to pass the wait of a `Retry-After` header. Reads and the changes that can be repeated without harm (trash, restore, delete from the trash, favorites, hide and show, labels and projects, whose names are unique, project items, team roles, access and invitations, which skip people already invited, updates, pause and resume, delete, the separate upload modules, Create a folder with Skip and Rename a file or folder unless it is set to Rename) keep that error type. A 5xx can also arrive after Nubbo made the change, so the modules that would then make it twice answer a `DataError`, which Make never retries by itself: Create a share link, a file request, a gallery, an embed or an automation rule, Create a folder unless it is set to Skip, Rename a file or folder set to Rename, Move files and folders, Copy files and folders, Compress into a ZIP, Resend a team invitation, Process a file with Nubbo AI, Ask about a folder and Write an AI document without an Idempotency key, the last step of Upload a file and Make an API call with any method but GET. When a create of the first group answers 503 `SHARED_STATE_UNAVAILABLE`, Nubbo stopped before creating anything, so it stays a `ConnectionError` and Make repeats it. The `DataError` message asks to check in Nubbo whether the change was made before running the module again. With **Store incomplete executions** off, a `DataError` stops the run and counts towards the consecutive errors after which Make turns the scenario off (3 by default); turn that setting on to keep the bundle instead.
- Errors map to Make error types: 400, 404, 409, 422 `DataError`; 401 `InvalidAccessTokenError` (missing, wrong, revoked or expired key); 403 `InvalidConfigurationError` only when the key or the space cannot work at all (`ACCOUNT_SUSPENDED`, `WORKSPACE_SUSPENDED`, `WORKSPACE_DRAFT_INACTIVE`, `WORKSPACE_DISSOLVING`, `API_PLAN_REQUIRED`, `API_KEY_MCP_ONLY`, `API_KEY_READ_ONLY`, `API_KEY_WHOLE_SPACE_REQUIRED`); `ConnectionError` for `WORKSPACE_READ_ONLY` (a write in a team whose subscription is unpaid), because the team writes again as soon as its owner pays, with no change to the scenario, so Make retries with its backoff instead of turning the scenario off at once; `DataError` for the rest (plan limits, one bucket or item refused); 410 `InvalidConfigurationError` (`ACCOUNT_SCHEDULED_FOR_DELETION`, the only 410 of `/v1`: the key's owner account is in its deletion grace period); 429 `RateLimitError`. A storage provider refusing a presigned upload or download is a `DataError` (429 `RateLimitError`). Messages show the Nubbo code, for example `[404] API_FILE_NOT_FOUND: …`. Plan and team refusals (`API_PLAN_REQUIRED`, `WORKSPACE_DRAFT_INACTIVE`, `WORKSPACE_READ_ONLY`) carry the Nubbo page where the plan is upgraded or paid in their message. `WORKSPACE_DRAFT_INACTIVE` and `WORKSPACE_DISSOLVING` never clear by themselves: no key can be created in a team before its payment, a team never goes back to draft and dissolving a team revokes its keys at once, which cancelling the dissolution does not undo.

## Deploy to Make

The app needs a Make account for Nubbo (info@nubbo.app) with access to Custom apps.

1. In Make, open **Custom apps** and create an app:
   - Name: `nubbo` (Make adds a suffix if the name is taken; it becomes part of the app ID).
   - Label: `Nubbo`.
   - Description: `One workspace for all your S3 storage. Automate it from Make.`
   - Theme: `#094ad7`.
   - Language: English. Audience: global.
2. Upload `assets/icon-512.png` as the app icon.
3. Note the zone in the address bar (for example `eu2.make.com`). In `makecomapp.json`, set `origins[0].baseUrl` to `https://<zone>.make.com/api` and `origins[0].appId` to the app ID Make shows (the name with its suffix).
4. In Make, open your profile, **API access**, and create a token with the scopes `sdk-apps:read` and `sdk-apps:write`. Save it in `make/.secrets/apikey` (the folder is ignored by git; never commit it).
5. From `make/`, compare the source with Make: `node scripts/deploy.mjs --dry-run`. It lists what would be created or changed and writes nothing.
6. Deploy: `node scripts/deploy.mjs`. It creates the components that are missing, updates the rest and writes the pairing of each new component into `origins[0].idMapping`; commit that change so later deploys update the same components. It needs Node 20 or later and no packages. It never publishes the app.
7. Later changes: edit the files, then run the script again. `--only module:<id>` (also `rpc:<id>` and `connection:<id>`, repeatable) deploys one component.

The app in `makecomapp.json` is `nubbo` on `eu1.make.com`, already paired. The **Make Apps Editor** extension for VS Code (`Integromat.apps-sdk`) reads the same `makecomapp.json` and token file.

## Test

Use a Nubbo account with Pro, and a key from **Settings › API** on `app.nubbo.app`.

1. Create a connection and paste the key. The connection name shows `<space> · <key name>`. Try a wrong key once: it must fail with `API_KEY_INVALID`.
2. Scenario A (actions, one chain): Create a folder > Upload a file (map a file from an HTTP "Get a file" module) > Get a file or folder > Download a file > Get a download link > Rename a file or folder > Create a label > Add a label to a file > Create a share link > Update a share link (map `erase` to the password) > Create a file request > Create a gallery > Create an embed > Create an automation rule > Pause and resume it > Move files and folders > Copy files and folders > Compress into a ZIP > Wait until done > Get an operation > Move to the trash > Restore from the trash > Delete modules for what was created > Make an API call (`GET`, URL `/v1/buckets`).
3. Scenario B (searches): List buckets, List a folder, Search files, List share links, List file requests, List galleries, List embeds, List automation rules, List labels, List projects, List activity, each with a limit above 100 on a folder with more than 100 files once, so the log shows a second page.
4. Scenario C (triggers), one per trigger, scheduled every minute (or 15 minutes on a free Make plan):
   - Turn it on with **From now on** and Limit 2, upload 5 files in Nubbo, run it three times a minute apart: 2, 2 and 1 bundles, oldest first, nothing older, nothing skipped or repeated.
   - Open the execution log of two runs in a row. Check that the request header `X-Nubbo-Flow` reads `make:<scenario id>` (not just `make:`), and that the `since` of a run equals the `cursor` of the last bundle the run before emitted. If `since` is never sent, the trigger still works but only with the latest 50 items per run: tell the developer.
   - With Ignore changes made with this connection's API key off, upload a file with Upload a file in the same scenario and check that its bundle has `madeByThisKey: true`. With it on, that upload never arrives.
   - Two scenarios with the same key and filter must both get every file.
   - Watch new file request uploads: upload through a file request link in a private window.
   - Watch new activity: pick `LABEL_CREATED`, create a label in Nubbo.
   - **Run once** twice within a minute answers `API_TRIGGER_TOO_FREQUENT` as a rate limit error: that is expected.
5. Scenario D (errors): Get a file or folder with an ID that does not exist (`[404] API_FILE_NOT_FOUND`), and Create a folder with a read-only key (`[403] API_KEY_READ_ONLY`).

## Invite link and review

Publishing cannot be undone, and published components cannot be deleted, so the app stays private until the API answers in production.

1. Deploy the connection (`node scripts/deploy.mjs --only connection:nubbo`), create a production connection and run scenarios A to D on `api.nubbo.app`.
2. Remove any test modules or connections made in the Make web editor.
3. Click **Publish**. Make shows the invite link: open it with another Make organization and check that the app installs and a connection works.
4. On the **Modules** tab, make every module visible.
5. Open **Review**, fill in the API documentation (`https://api.nubbo.app/v1/docs`), the help link (`https://nubbo.app`), the categories (File management, Cloud storage) and the links to scenarios A to D, then **Request review**. Answer Make's emails; after each fix deploy, run the scenarios again and reply.

After approval, Make gives the app a development version: deploy changes there first, test, then promote.

## Known limits

- Polling only: Nubbo sends no webhooks, so there are no instant triggers. The shortest interval is one minute.
- The first poll after turning a scenario on reads at most the latest 50 items.
- Upload a file does one presigned PUT, which covers every file Make can hold. Files above 5 GB need the multipart modules; the parts go to the presigned URLs with the HTTP module or another tool.
- Embed `config` takes a collection (for example the output of Parse JSON); anything left out keeps the default of the kind.
