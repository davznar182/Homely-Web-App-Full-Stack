PR branch & git commands

Create a branch, add changes, and push to origin (replace `<your-branch>` and remote if needed):

```bash
git checkout -b feature/supabase-migration
git add .
git commit -m "Migrate persistence to Supabase: schema, RPCs, RLS, runbook"
git push -u origin feature/supabase-migration
```

PR body
- Use `PR_DESCRIPTION.md` as the PR body. Attach `DEPLOY_CHECKLIST.md` and `DEPLOYMENT_NOTES.md` to the PR description or as files in the branch.

Review checklist
- Confirm schema/migrations under `db/migrations/`
- Confirm scripts under `scripts/migrate/`
- Confirm RLS and RPC ACLs applied and smoke tests pass in staging
- Request at least one reviewer with DB admin knowledge
