#!/bin/zsh
# Builds both release APKs to the Desktop (or the folder given):
#   Spendox_Test_ddmmyyHHMM_DEV.apk   only for the developer: no activation, code generator inside
#   Spendox_Test_ddmmyyHHMM_user.apk  for customers: needs a code, no generator
# Both have the same app ID, so a phone holds one of them at a time.
set -e
cd "$(dirname "$0")/.."
OUT="${1:-$HOME/Desktop}"
NAME="Spendox_Test_$(date +%d%m%y%H%M)"
APK=android/app/build/outputs/apk/release/app-release.apk
MARK=spendox-code-generator # testID in DeveloperScreen.tsx

[[ -s src/licence/key.ts ]] || { echo "src/licence/key.ts (the secret key) is missing. Put your safe copy back."; exit 1; }
grep -Eq "PASSWORD_HASH: string = '[0-9a-f]{64}'" src/developer/password.ts || { echo "Set the developer password first: zsh scripts/set-dev-password.sh"; exit 1; }
# Also stops when an earlier build was cut off (power) and left the DEV version behind.
grep -q "IS_DEV_APP: boolean = false" src/flavor.ts || { echo "src/flavor.ts is not the user version. Put it back: git checkout src/flavor.ts"; exit 1; }

SAVED="$(mktemp)"
cp src/flavor.ts "$SAVED"
trap 'cp "$SAVED" src/flavor.ts' EXIT
trap 'exit 1' INT TERM

has_generator() { unzip -p "$1" assets/index.android.bundle | LC_ALL=C grep -a -c "$MARK" || true; }

echo "== user APK"
(cd android && ./gradlew assembleRelease -q)
[[ "$(has_generator $APK)" == 0 ]] || { echo "STOPPED: the code generator is inside the user APK."; exit 1; }
cp "$APK" "$OUT/${NAME}_user.apk"

echo "== DEV APK"
cat > src/flavor.ts <<'DEV'
// DEV version, written by scripts/build-apks.sh. Do not commit.
export const IS_DEV_APP: boolean = true;
export { DeveloperScreen } from './developer/DeveloperScreen';
export { checkDevPassword } from './developer/devAuth';
DEV
(cd android && ./gradlew assembleRelease -q)
[[ "$(has_generator $APK)" != 0 ]] || { echo "STOPPED: the code generator is missing from the DEV APK."; exit 1; }
cp "$APK" "$OUT/${NAME}_DEV.apk"

# The build folder must not keep the DEV app under the normal name.
cp "$OUT/${NAME}_user.apk" "$APK"
echo "Done: $OUT/${NAME}_user.apk and $OUT/${NAME}_DEV.apk"
