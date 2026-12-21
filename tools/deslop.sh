#!/bin/sh
# Quét cấu trúc mã bằng deslop-please trên bản sao tạm của mã đã commit.
# Chỉ giữ các tệp trong assets/ mà index.html đang gọi.
set -eu
command -v deslop-please >/dev/null 2>&1 || { echo "Chưa cài deslop-please: cargo install deslop-please" >&2; exit 2; }
root=$(git rev-parse --show-toplevel)
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
git -C "$root" archive HEAD | tar -x -C "$tmp"
live=$(grep -o 'assets/[A-Za-z0-9._-]*\.js' "$root/index.html" | sort -u)
for f in "$tmp"/assets/*.js; do
  rel=assets/$(basename "$f")
  echo "$live" | grep -qx "$rel" || rm -f "$f"
done
echo '{"name":"ubkt-dashboard"}' > "$tmp/package.json"
cd "$tmp"
deslop-please --lang js "$@"
