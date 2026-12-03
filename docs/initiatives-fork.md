# Initiatives fork

The fork starts at upstream `v0.22.1`. Its working branch is
`initiatives-native`. The fork's `master` is reserved for upstream and
contains no product changes from this branch.

## Update from upstream

```sh
git remote add upstream https://github.com/Paca-AI/paca.git  # first time only
git fetch upstream --tags
git switch initiatives-native
git merge upstream/master
git push origin initiatives-native
```

For a stable release, merge its tag instead of the current upstream branch.
Resolve conflicts on `initiatives-native`. Review the changes, build both
applications and verify the upgraded stack against a disposable database before
replacing an existing installation. Fork migrations use the `initiatives_`
prefix to avoid colliding with upstream migration names.

## Project type and timeline

The project creation dialog offers **Initiatives** to administrators who can
manage plugins. The core records the project kind and guards against insertion
of native work cards into that project. An already registered Initiative project
is detected when upgrading a database with Initiatives 0.4 installed.
Documents and saved views remain native to Paca.

Initiatives 0.4 is the storage layer for the initiative cards and links. Install
it before creating initiative projects. The fork uses its existing API
and keeps its global permission gate. Users still need the original project's
read and write permissions for the work items. There is no duplication of
or write to another project's items through the initiative project's API.

The native Timeline/Gantt uses Paca's normal renderer and view tabs. Each
initiative has a date range derived from its visible work and can be expanded.
Dragging or resizing a delivery uses the native PATCH endpoint in its original
project. Clicking it opens that task. Clicking an initiative opens its own
editable record. Saved zoom and hierarchy visibility are native Gantt options.
Other native view types (table/board) retain their original project-only
scope. The plugin's trans-project dashboards and Gantt views are still available.

Home adds a small initiatives-in-progress block for the same administrators.
This uses the installed plugin and leaves the rest of Home in place.

## Before deploying

Back up the database and plugin volumes together. Prepare the API and web
images from this branch using the upstream Dockerfiles. Restore the backup to
an isolated environment with matching plugin assets, then check:

- the old Initiative project is classified as Initiatives and no issue was moved;
- ordinary work projects still use their original Timeline;
- in the Initiative project's native Timeline, expand a row, move a demo
  delivery, and confirm the new dates in the original project;
- a viewer without write access to the origin project cannot reschedule;
- the existing Documentation, saved dashboards and Home work as expected.

This branch does not migrate initiative records into native tasks. You can
revert serving the fork to the previous upstream web/API images. Its additive
migration stores a project setting and adds two triggers to the database.
If retiring the fork permanently, review and remove those triggers
(`paca_fork_register_initiative_project` and
`paca_fork_restrict_initiative_project_cards`) after backing up. The original
plugin has its own separate guard and remains usable.
