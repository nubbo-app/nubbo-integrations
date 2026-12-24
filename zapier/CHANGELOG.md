## 1.2.0

Every action of the Nubbo API, and background work returns its operation

1. Add create/copy_files, create/compress_files, create/add_to_favorites, create/remove_from_favorites, create/hide_files, create/show_files, create/delete_from_trash, create/empty_trash and create/cancel_operation.
2. Add create/update_label, create/delete_label, create/merge_labels, create/delete_link, create/delete_inbox, create/delete_gallery, create/update_embed, create/delete_embed, create/update_automation, create/delete_automation, create/pause_automation and create/resume_automation.
3. Add create/create_project, create/update_project, create/archive_project, create/delete_project and create/remove_project_items.
4. Add create/invite_people, create/resend_invite, create/revoke_invite, create/change_member_role, create/remove_member, create/set_access and create/remove_access, and search/find_member, search/find_member_access, search/check_member_removal, search/find_invite, search/check_invites and search/find_access. They work in teams only, with an API key for the whole team.
5. Add create/write_ai_document, create/get_ai_credits and search/find_ai_document, for API keys that may use Nubbo AI.
6. Add search/find_operation, which follows work that runs in the background, and search/get_statistics.
7. Add search/find_bucket, search/list_folder, search/find_trash, search/find_label_group, search/find_inbox_uploads, search/find_embed, search/find_automation, search/find_archived_project and search/find_activity.
8. Update create/update_link, create/update_inbox and create/update_gallery: every setting can be changed, and Remove clears the optional ones.
9. Update create/create_gallery, create/create_label, create/create_embed and create/create_automation: new optional fields.
10. Update create/add_folder_to_project: it is now called Add Items to Project and also adds more folders, share links, file requests, galleries, embeds and automation rules.
11. Update search/find_file: filters by label, size, date, hidden items and favorites, and a sort order. Update search/find_link, search/find_inbox, search/find_gallery and search/find_project: search by ID.
12. Update create/restore_files: the Operation ID and status of a large restore are output fields.
13. Update create/set_automation_state: hidden for new Zaps, replaced by create/pause_automation and create/resume_automation. Zaps that use it keep working.
14. Update the labels of create/move_files, create/trash_files, create/restore_files and trigger/new_activity.
15. Update create/rename_file and create/move_files: the Operation ID and status of a move or rename that continues in Nubbo, for example a folder move, a large move or a folder rename, are output fields that later steps can map. The operation finishes on its own; search/find_operation shows its state.
16. Update create/rename_file and create/move_files: Originals Left (sourcesLeft) is an output field too. It is true when everything reached its new place but some originals are still in the old one.
17. Temporary 502, 503 and 504 answers are retried inside the step with growing waits, or after the wait the API asks for. Repeated writes carry an idempotency key, so a change whose answer was lost is not made twice.
18. Update create/rename_file and create/move_files: If the Name Is Taken can replace the existing item, which goes to the trash. create/copy_files has it too.
19. Update trigger/new_activity: new activity types for copies and for what guests do in a shared folder.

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
