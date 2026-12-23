# User shortcuts

The user types these in messages. Read them as commands.

| Shortcut | Meaning |
|---|---|
| `>>>>` | Commit, push to remote, **and** build a release APK (`cd android && ./gradlew assembleRelease -q`, then copy `app/build/outputs/apk/release/app-release.apk` to `~/Desktop/Spendox_Test_ddmmyyHHMM.apk` = build date and 24-hour time, `date +%d%m%y%H%M`, e.g. Spendox_Test_2112262238.apk; always this format unless the user gives another name). |
| `>>` | Commit and push to remote only. **No APK.** |
| `-??` | Discuss only. Propose, answer, explain; **do not change any code** until the user says to. |
| `[[]]` | Implement what was just discussed. |
