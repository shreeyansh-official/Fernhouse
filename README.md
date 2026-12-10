# Fernhouse | Smart Home Automation
Internship project submission

Fernhouse is an interactive, browser-based smart home simulation. It demonstrates device controls, room navigation, camera previews, door and alarm behavior, sensor rules, and scheduled or saved routines. The architecture report describes the proposed physical installation and local hub.

## Review the project

1. Extract this folder.
2. Start the demo from this folder with `python -m http.server 8765 --bind 127.0.0.1` and visit `http://127.0.0.1:8765/demo/fernhouse.html` in a current browser. There are no external application dependencies.
3. Open `docs/Fernhouse-Internship-Report.pdf` for the project report and architecture diagrams.
4. Use `docs/Demo-Walkthrough.md` for a short presentation and `docs/Device-Register.csv` for the full device and connection inventory.

You can also open `demo/fernhouse.html` directly. Use the local server for reliable browser storage and repeatable testing. Daily schedules use the browser's local time and run while the dashboard is open. Reset demo restores the original devices, schedules, routines, and activity.

## Folder guide

| Path | Contents |
| --- | --- |
| `src/index.html` | Dashboard structure and dialogs |
| `src/styles.css` | Botanical theme, responsive layout, and visual states |
| `src/app.js` | Device simulation, camera rendering, automations, and storage |
| `build.mjs` | Generates the standalone demo from the source files |
| `demo/fernhouse.html` | Generated standalone demo |
| `docs/Fernhouse-Internship-Report.pdf` | Overview, proposed floor plan, connection topology, device placement, automation, and verification |
| `docs/Device-Register.csv` | Device IDs, placements, protocols, and proposed connection routes |
| `docs/Demo-Walkthrough.md` | Presentation sequence and expected results |
| `docs/Verification.md` | Test results and reproduction instructions |
| `docs/Fernhouse-Dashboard.png` | Screenshot of the packaged demo |
| `tests/check-demo.mjs` | Browser verification script |

The submitted implementation uses simulated devices and camera views. The proposed installation includes a local hub, a Zigbee coordinator, IP devices, and wired cameras. Hardware models and actual installation locations depend on the site.

## Work with the source

With the local server running, open `http://127.0.0.1:8765/src/` to run directly from the separate source files. Edit the files in `src/` and refresh the browser to see changes. Run `node build.mjs` to rebuild the standalone demo. The build uses only Node.js built-in modules.

The JavaScript implements the browser simulation, including device state, scheduling, and security behavior. The PDF describes the planned local hub and hardware deployment.
