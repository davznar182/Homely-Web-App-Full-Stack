Monitoring and alerts — post-deploy guidance

Short-term checks (first 60 minutes)
- Errors: watch application error rate and logs for uncaught exceptions
- Auth failures: monitor token errors, permission denied messages
- RPC failures: inspect errors from `redeem_reward` and `complete_task`

Suggested alerts
- High error rate: trigger if > 5% request errors for 5 minutes
- Spike in auth failures: trigger if >10 failed auth attempts/minute
- RPC permission errors: trigger on repeated `permission denied` responses

Logging
- Ensure server logs include request id, user id (if available) and RPC names.
- Persist logs to your logging provider (Sentry/Datadog/LogDNA/etc.) and create dashboard widgets for:
  - Error rate
  - Auth failures
  - RPC failures

Incident runbook (brief)
1. Check logs and identify whether errors are from RLS/ACL (permission denied) or application code.
2. If RLS/ACL misconfiguration, roll back to previous release and restore backups if needed.
3. If app bug, deploy hotfix to fix RPC handling or input validation.
