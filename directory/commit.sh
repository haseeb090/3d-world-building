#!/usr/bin/env bash
# commit.sh <folder> <branch>
#
# Puts the folder on the branch as one commit after the last, and pushes it. Run by
# .github/workflows/directory.yml, which sets GIT_INDEX_FILE, so neither the files checked out nor their
# own index is touched. The branch holds the folder and nothing else, so its history is its own.
#
# Whoever has the edition gets a change only when its version has changed, so a folder that differs from the
# branch's under the same version is refused: raise "version" in directory/listing.json.
set -euo pipefail
folder=$1 branch=$2 repository=$PWD
version_of() { node -p 'JSON.parse(require("node:fs").readFileSync(0, "utf8")).version'; }

git -C "$folder" --git-dir="$repository/.git" --work-tree=. add --all --force .
tree=$(git write-tree)
version=$(version_of < "$folder/.claude-plugin/plugin.json")

after=()
if git ls-remote --exit-code --heads origin "refs/heads/$branch" > /dev/null; then
  git fetch --quiet --depth=1 origin "refs/heads/$branch"
  if [ "$tree" = "$(git rev-parse 'FETCH_HEAD^{tree}')" ]; then
    echo "$branch holds this already"
    exit 0
  fi
  if [ "$version" = "$(git show FETCH_HEAD:.claude-plugin/plugin.json | version_of)" ]; then
    echo "The edition has changed and is still $version: raise \"version\" in directory/listing.json" >&2
    exit 1
  fi
  after=(-p "$(git rev-parse FETCH_HEAD)")
fi

commit=$(git commit-tree "$tree" "${after[@]}" -m "Edition $version" -m "Made from ${GITHUB_SHA:-$(git rev-parse HEAD)} by directory/build.cjs.")
git push origin "$commit:refs/heads/$branch"
