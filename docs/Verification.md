# Verification

The packaged demo was exercised in Chromium at a 360 px mobile viewport. Checks covered device search, room filtering, saved routines and duplicate names, floor plan counts, camera dialogs and toggles, door interlocks, alarm arming and clearing, motion, smoke and leak events, garage schedules, the Away routine, and the loading of previously stored device settings.

The schedules and camera feeds were verified in simulation. The architecture includes proposed hardware and network connections for a later deployment.

## Reproduce

Use Node.js 22 or later and Chromium or Google Chrome. Start a local server from the extracted project folder.

```sh
python -m http.server 8765 --bind 127.0.0.1
```

In a second terminal, start a dedicated browser profile with debugging bound to localhost.

```sh
chromium --headless --remote-debugging-address=127.0.0.1 --remote-debugging-port=9339 --user-data-dir="$(mktemp -d)"
```

In a third terminal, run the check.

```sh
node tests/check-demo.mjs
node tests/check-demo.mjs http://127.0.0.1:8765/src/
```

The test seeds browser storage for the test origin. Use a disposable browser profile. A successful run prints the verified checks. Stop the local server and test browser when done.
