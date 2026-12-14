## 1.1.0

Triggers catch up on bursts and skip the key's own changes

1. Update trigger/new_file, trigger/new_inbox_upload and trigger/new_activity: a burst larger than one poll arrives over the next polls instead of being cut at 50.
2. Update trigger/new_file, trigger/new_inbox_upload and trigger/new_activity: changes made with the same API key are left out in Nubbo and do not count toward the monthly trigger events.
3. Update trigger/new_activity: the activity types match the current Nubbo catalog.

## 1.0.0

First public version.
