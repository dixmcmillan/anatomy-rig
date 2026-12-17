---
name: deploy-viewer
description: Deploy the static anatomy-rig viewer from the requested working tree to its configured private host. Use when the user asks to deploy the viewer. A push, PR merge or successful build alone never requests a deployment.
---

Run from the requested anatomy-rig worktree. Check the branch, commit and
`git status --short` first. Both commands include local edits. If the user
asked for a specific revision, use a worktree matching it and preserve
unrelated changes.

- For changed motions, rig, schemas, compiler, a fresh worktree or an
  explicit full rebuild, run `make deploy-homelab`.
- For viewer-only changes, run `make deploy-homelab-quick`. If it refuses
  stale or missing assets, use the full command unless the user requested
  quick only.

The [setup and recovery notes](../../../docs/publishing.md#private-viewer)
describe the local publisher. Keep the target private. Never substitute an
npm or R2 release, or bypass a publisher's safety checks.

Report the revision, local edits included, command and verification result.
If upload or verification fails, stop and check which release is active
before attempting another deployment.
