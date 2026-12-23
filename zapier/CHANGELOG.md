## 1.1.2

Background moves and renames return their operation

1. Update create/rename_file and create/move_files: the Operation ID and status of a move or rename that continues in Nubbo, for example a folder move, a large move or a folder rename, are output fields that later steps can map. The operation finishes on its own; its state is at GET /v1/operations/{operationId}.
2. Update create/rename_file and create/move_files: Originals Left (sourcesLeft) is an output field too. It is true when everything reached its new place but some originals are still in the old one.
3. Temporary 502, 503 and 504 answers are retried inside the step with growing waits, or after the wait the API asks for. Repeated writes carry an idempotency key, so a change whose answer was lost is not made twice.

## 1.1.1

Deprecated activity types stay selectable and unpaid teams keep Zaps on

1. Update trigger/new_activity: the saved search events and RULE_PAUSED_CREATOR_REMOVED are back as choices marked (deprecated), so Zaps saved with them stay valid. Nubbo accepts them and they match nothing.
2. Update trigger/new_file and trigger/new_activity: the toggle is now called Ignore Changes Made With This Connection's API Key.
3. Update every action: a write refused because the team's subscription is unpaid (WORKSPACE_READ_ONLY) halts the step instead of failing it, so the Zap stays on and the step can be replayed once the team's owner pays.

## 1.1.0

Triggers catch up on bursts and skip the key's own changes

1. Update trigger/new_file, trigger/new_inbox_upload and trigger/new_activity: a burst larger than one poll arrives over the next polls instead of being cut at 50.
2. Update trigger/new_file, trigger/new_inbox_upload and trigger/new_activity: changes made with the same API key are left out in Nubbo and do not count toward the monthly trigger events.
3. Update trigger/new_activity: the activity types match the current Nubbo catalog.

## 1.0.0

First public version.
