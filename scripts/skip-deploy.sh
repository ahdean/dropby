#!/usr/bin/env bash
# Vercel runs this before each deployment (vercel.json): 0 skips it, 1 builds it.
# Skipped when only notes (docs/, any .md file) or tests changed since the last deployment that worked, as the site would be the same.
# When that can't be told (a new branch, or more than ten commits ago, which is all Vercel downloads), it builds.
last="${VERCEL_GIT_PREVIOUS_SHA:-}"
if [ -z "$last" ] || ! git cat-file -e "$last^{commit}" 2>/dev/null; then
  echo "Can't tell what changed since the last deployment: building."
  exit 1
fi
if git diff --quiet "$last" HEAD -- . ':(exclude)docs' ':(exclude)tests' ':(exclude,glob)**/*.md' ':(exclude)vitest.config.mts'; then
  echo "Only notes or tests changed since $last: skipping."
  exit 0
fi
echo "The app changed since $last: building."
exit 1
