#!/usr/bin/env bash
# commit.sh <folder> <branch>
#
# Puts the folder on the branch as one commit after the last, and pushes it. Run by
# .github/workflows/directory.yml, which sets GIT_INDEX_FILE, so neither the files checked out nor their
# own index is touched. The branch holds the folder and nothing else, so its history is its own.
set -euo pipefail
folder=$1 branch=$2 repository=$PWD

git -C "$folder" --git-dir="$repository/.git" --work-tree=. add --all --force .
tree=$(git write-tree)

after=()
if git ls-remote --exit-code --heads origin "refs/heads/$branch" > /dev/null; then
  git fetch --quiet --depth=1 origin "refs/heads/$branch"
  if [ "$tree" = "$(git rev-parse 'FETCH_HEAD^{tree}')" ]; then
    echo "$branch holds this already"
    exit 0
  fi
  after=(-p "$(git rev-parse FETCH_HEAD)")
fi

commit=$(git commit-tree "$tree" "${after[@]}" -m "${GITHUB_REF_NAME:-by hand}" -m "Made from ${GITHUB_SHA:-$(git rev-parse HEAD)} by directory/build.cjs.")
git push origin "$commit:refs/heads/$branch"
