# To do

## Project experience

- [x] Show the new-project name warning only after the user interacts with the field.
- [x] Remember a newly created project as the selected project after refresh.
- [x] On mobile, return to the project selector when creation is canceled from there.
- [x] Remove the unsaved-changes alert to avoid the Chrome fullscreen issue.
- [x] Simplify the project editor: remove the preview border and heading, remove the project icon, keep the color, and remove unnecessary titles or labels.
- [x] check the project title header layout

### Fix minor issues before releasing projects

- [x] Temporarily remove the permanent-delete action and its application path until Plan A is implemented. The previous implementation removed only local rows, leaving cloud data behind and allowing it to reappear.
- [x] Verify project creation, editing and soft deletion across two signed-in devices, including changes made offline and synced later. Most project operations have been checked on macOS and some simultaneous operations across devices. Test restoration when the Trash interface returns.
- [x] Close the project editor when its project is deleted on another device.
- [x] If a project is deleted on another device, discard edits to its items and allow navigation. Keep edits to other projects and weekly items.

## Deletion and Trash (projects & items)

### Plan A: syncable permanent deletion

ThisWeek is offline-first: each device has an IndexedDB copy and syncs projects and items with Supabase. `deletedAt` currently marks a record as soft-deleted. Deleted projects are hidden for now; a future Trash interface can offer restoration. Permanent deletion needs a separate state: removing the local row alone cannot tell the server or other devices to delete it.

Plan A keeps a small **tombstone** in place of each permanently deleted project or item:

- Add nullable `hardDeletedAt` locally and `hard_deleted_at` in Supabase. A non-null value means permanently deleted; keep `deletedAt` for recoverable Trash. Do not encode the state as a special string in `deletedAt`, which is a timestamp.
- Clear user content, including titles, descriptions, metadata and encrypted content, from the local and cloud records. Retain the UUID, owner and minimum sync/deletion metadata needed to propagate and enforce the deletion. Account for required database fields without retaining user content.
- A deletion made offline must take effect locally and stay queued for sync until the server confirms it. When other devices receive the tombstone, clear their local content too, even if they have unsynced edits. Devices may be offline for a long time.
- Permanent deletion wins over stale edits and restores, regardless of timestamps or sync order. Enforce this on the server as well as the client so an old device cannot resurrect deleted content by uploading an outdated record.
- Permanently deleting a project also permanently deletes its associated items, not just the project. Handle items known to the server and items that exist only on an offline device; reject later uploads for a permanently deleted project and ensure those devices clear their local item content too. Define how the UI reports that these unsynced items will be lost.
- Keep tombstones for now. Future cleanup must first define a safe way for long-offline devices to reconcile; deleting tombstones without that mechanism could allow old data to return.

Implementation notes for a future agent:

- [ ] Update the Supabase schema and deployed database, IndexedDB data model/migration, TypeScript types and Supabase mappers for both projects and items. Preserve existing users' data and make existing records default to not permanently deleted.
- [ ] Update creation, deletion, queries and sync (`src/lib/items.ts`, `src/lib/sync2.ts` and related code). The current sync uses timestamp-based conflict resolution and upserts, so tombstones need explicit precedence, retry and acknowledgement handling; do not let a stale sync response mark newer local changes as synced.
- [ ] Enforce deletion and project/item consistency in the cloud, including direct writes from older clients and races between deletion and uploads. Keep user ownership and row-level security intact. Make the server-side project deletion and associated item cleanup reliable and atomic or safely retryable.
- [ ] Test offline deletion, retry after failed/interrupted sync, two devices with conflicting edits, a device returning after a long absence, a fresh sign-in, and project items that were never uploaded. Confirm content is cleared in IndexedDB and Supabase, cannot reappear, and remains isolated between users.
- [ ] Design the project deletion UI: warn and request confirmation before permanent deletion, explain that its items will also be permanently deleted, and show the known item count. Consider how to communicate offline or unsynced items and pending deletion.
- [ ] Add Project and Item Trash, including restoration, and consider automatically permanently deleting items and projects after one week in Trash.
- [ ] Consider eventually removing old permanently deleted records if the database grows; first define how devices that have been offline will reconcile safely. Do not make cleanup a prerequisite for the first implementation.


## Sync and upgrade issue

- [x] Fix upload acknowledgement so an edit made during an upload remains unsynced and is retried.

  Previously, `markLocalWithAppliedChanges` updated `syncedAt` by UUID after the server acknowledged an upload. If the user saved version B while version A was in flight, A's response could overwrite B's `syncedAt = null`, making B look synced even though the cloud had A. A later pull could sometimes rediscover B via `modifiedAt`, but this was not guaranteed. The fix snapshots each outgoing mapped payload and only marks a matching current local record as synced inside the IndexedDB transaction; changed records stay pending for the upload loop to retry. It applies to both projects and items, without relying on `version` or timestamp uniqueness. Regression tests: `node --test tests/sync-upload.test.cjs`.

- [ ] Fix sync pagination in `src/lib/sync2.ts`.

  `pullRemoteChanges` fetches 100 rows ordered by `synced_at`, then subtracts 2 milliseconds from the last row's timestamp and uses that as an inclusive lower bound for the next page. If a full page falls within that overlap, the same 100 rows can be fetched indefinitely; any later rows remain unfetched. The overlap is intended to account for PostgreSQL's finer timestamp precision, but applying it on every page prevents progress. The query also has no tie-breaker when rows have the same timestamp. Both projects and items use this code, and an existing account's first sync with the new code starts fetching items from the beginning.

  Ensure each page progresses without skipping rows, including when timestamps are equal or within 2 milliseconds, while preserving safe overlap between sync runs and not advancing the saved cursor past unfetched changes. Test batches below, at and above 100 rows, equal timestamps, and changes arriving while sync runs.

- [ ] Report project and item sync failures as failures rather than showing success.

  `runSync2` catches and logs errors from each table's pull/push, then unconditionally sets the state to `success`. Consequently `startSync` in `src/store/dataSyncStore.ts` receives a resolved promise, and the UI can show “All synced” even if one or both tables failed. Surface any table failure to the existing error state, retain unsynced changes and allow retry; decide whether the other table should still be attempted after one fails. Test pull and upload failures for each table, including one table succeeding while the other fails.

- [ ] Verify upgrading from the current release using existing account and local data, preferably with an isolated copy. Confirm existing weekly data survives and syncs correctly.

## Project ordering

- [ ] Add keyboard controls for moving projects, similar to item controls.
- [ ] Add mouse drag-and-drop for reordering projects. Save and sync the resulting order.

## Item ordering

before doing this: consider rethinking the item selection. i was thinking moving (hovering) mouse on items would select them automatically. (similar to trello which is nice). also drag and droping the whole item would limit the partial text selection. also it would be nice to have ctrl+c to copy only selected partial text. if no selected partial text, then copy the entire selected item.

- [ ] Add mouse drag-and-drop for reordering items.
