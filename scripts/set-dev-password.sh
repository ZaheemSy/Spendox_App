#!/bin/zsh
# Sets the password of the Developer page (DEV APK). Run in Terminal: zsh scripts/set-dev-password.sh
# Only a salted hash is saved, in src/developer/password.ts (not in git). Build the DEV APK again afterwards.
set -e
cd "$(dirname "$0")/.."
read -rs "P1?New password (at least 8 characters): "; echo
read -rs "P2?Same password again: "; echo
[[ "$P1" == "$P2" ]] || { echo "The two passwords are not the same. Nothing changed."; exit 1; }
[[ ${#P1} -ge 8 ]] || { echo "Too short. Nothing changed."; exit 1; }
DEV_PW="$P1" node -e "
const c = require('crypto'), S = c.randomBytes(16).toString('hex');
const f = b => c.createHash('sha256').update(b).digest();
let h = f(S + process.env.DEV_PW);
for (let i = 0; i < 5000; i++) h = f(Buffer.concat([h, Buffer.from(S)]));
require('fs').writeFileSync('src/developer/password.ts',
  '/** Not in git. Written by scripts/set-dev-password.sh. */\nexport const PASSWORD_SALT: string = \'' + S + '\';\nexport const PASSWORD_HASH: string = \'' + h.toString('hex') + '\';\n');
"
echo "Password saved. Now build: zsh scripts/build-apks.sh"
