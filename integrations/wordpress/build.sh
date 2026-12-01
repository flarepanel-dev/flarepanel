#!/bin/sh
# Builds flarepanel-wordpress.zip (the folder WordPress expects inside the zip
# is "flarepanel-analytics") and copies it to the docs site's downloads.
set -eu
cd "$(dirname "$0")"
rm -f flarepanel-wordpress.zip
zip -rq -X flarepanel-wordpress.zip flarepanel-analytics -x '*.DS_Store'
mkdir -p ../../apps/docs/public/downloads
cp flarepanel-wordpress.zip ../../apps/docs/public/downloads/
echo "Built $(pwd)/flarepanel-wordpress.zip"
