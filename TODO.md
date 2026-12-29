# To do

## Project experience

- [x] Show the new-project name warning only after the user interacts with the field.
- [x] Remember a newly created project as the selected project after refresh.
- [x] On mobile, return to the project selector when creation is canceled from there.
- [x] Remove the unsaved-changes alert to avoid the Chrome fullscreen issue.
- [x] Simplify the project editor: remove the preview border and heading, remove the project icon, keep the color, and remove unnecessary titles or labels.
- [x] check the project title header layout

## Deletion and Trash

- [ ] Implement permanent deletion using Plan A for projects and items: keep `deletedAt` for Trash and add `hardDeletedAt` for permanent deletion.
- [ ] On permanent deletion, clear user content while retaining the identifiers and metadata required for sync. Keep the deletion queued locally when offline until the cloud confirms it.
- [ ] Make permanent deletion win over stale edits on every device and enforce that rule in the cloud. Permanently deleting a project must also remove the contents of its associated items.
- [ ] Design the project deletion UI: warn and request confirmation before permanent deletion, explain that its items will also be permanently deleted, and show the known item count. Consider how to communicate offline or unsynced items and pending deletion.
- [ ] Add Item Trash and consider automatically permanently deleting items and projects after one week in Trash.
- [ ] Consider eventually removing old permanently deleted records if the database grows; first define how devices that have been offline will reconcile safely.

## Project ordering

- [ ] Add keyboard controls for moving projects, similar to item controls.
- [ ] Add mouse drag-and-drop for reordering projects. Save and sync the resulting order.

## Item ordering

before doing this: consider rethinking the item selection. i was thinking moving (hovering) mouse on items would select them automatically. (similar to trello which is nice). also drag and droping the whole item would limit the partial text selection. also it would be nice to have ctrl+c to copy only selected partial text. if no selected partial text, then copy the entire selected item.

- [ ] Add mouse drag-and-drop for reordering items.
