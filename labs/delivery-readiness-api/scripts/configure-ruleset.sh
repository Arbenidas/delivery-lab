#!/usr/bin/env bash
set -euo pipefail
: "${GITHUB_REPOSITORY:?Define GITHUB_REPOSITORY como owner/repo público}"

gh api --method POST "repos/${GITHUB_REPOSITORY}/rulesets" --input - <<'JSON'
{
  "name": "main delivery policy",
  "target": "branch",
  "enforcement": "active",
  "conditions": { "ref_name": { "include": ["~DEFAULT_BRANCH"], "exclude": [] } },
  "rules": [
    { "type": "deletion" },
    { "type": "non_fast_forward" },
    { "type": "required_linear_history" },
    { "type": "pull_request", "parameters": { "required_approving_review_count": 0, "dismiss_stale_reviews_on_push": false, "require_code_owner_review": false, "require_last_push_approval": false, "required_review_thread_resolution": true } },
    { "type": "required_status_checks", "parameters": { "strict_required_status_checks_policy": true, "do_not_enforce_on_create": false, "required_status_checks": [{ "context": "verify" }] } }
  ],
  "bypass_actors": []
}
JSON
