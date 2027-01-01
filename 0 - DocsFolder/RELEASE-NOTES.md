# Release 2.0.13

The Community package is `z-DementedMonkey-LiM-CDU-v2.0.13`.

# Release 2.0.12

The Community package is `z-DementedMonkey-LiM-CDU-v2.0.12`.

## What is new in 2.0.12

- The DH8D browser face paints warm cells amber. The aircraft bridge sends those cells as `yellow`. The face uses the UNS amber color. Green cells stay green. White cells stay white.

# Release 2.0.11

The Community package is `z-DementedMonkey-LiM-CDU-v2.0.11`.

## What is new in 2.0.11

- The DH8D browser face paints FMS arrows. `{` and `}` stay left and right. `^` and `_` become up and down. Arrow characters already sent by the aircraft bridge stay arrows.

# Release 2.0.10

The Community package is `z-DementedMonkey-LiM-CDU-v2.0.10`.

## What is new in 2.0.10

- TC Planes DH8D face and keys. The face uses the UNS-1 5-inch layout. The aircraft bridge sends the CDU screen as `wt737/dh8d`. The FMS WEBSOCKETS page is DATA page 1, RSK 5 MAINT, then LSK 2 on S/W 3000. S/W 2000 uses MAINT RSK 1, which was blank. Export starts on at `127.0.0.1:8088`. IP and port can point at another PC. CPT shows the screen as soon as the page connects. CPT, FO, and BOTH sit on the captain bezel.
- The browser CDU needs the aircraft-side change first. The stock TC Planes Q400 / DH8D does not yet include the CommBus export or the FMS WEBSOCKETS page. That change has to be integrated into the TC Planes DH8D project before the Web CDU can talk to the plane. The aircraft change is proposed in https://github.com/tcplanes/DH8D-fs/pull/22.

# Release 2.0.9

The Community package is `z-DementedMonkey-LiM-CDU-v2.0.9`.

## What is new in 2.0.9

2.0.9 is the 2.0.8 package plus this change:

- Praetor scratchpad export loads from the Adaptive Flight Display plugin slot `e550-charts`. The script reads the shared scratchpad bus and does not replace `MKP.html`. Export starts on at `127.0.0.1:8088`. WEBSOCKETS is added under MAINTENANCE.
- Praetor web keys are panel H events, `H:E550_MKP_L_` and `H:E550_MKP_R_`. Typing a letter does not turn keyboard-entry mode on.
- The web scratchpad reads `__wtfusion-shared-data-bus.data`, the same object the MKP display reads.

# Release 2.0.8

The Community package is `z-DementedMonkey-LiM-CDU-v2.0.8`.

## What is new in 2.0.8

- Praetor export no longer opens a new websocket every second while the hub is closed. A refused connection was blocking the sim and dropping it to a few frames per second. It now waits 30 seconds between tries, the same as the other aircraft.

# Release 2.0.7

The Community package is `z-DementedMonkey-LiM-CDU-v2.0.7`.

## What is new in 2.0.7

- Praetor E550 MKP web face with left and right scratchpads, the cockpit keypad, and the display-unit cluster. The hub opens it when the sim sends `wt737/E550_MKP`.
- Praetor scratchpad export is in this package. `MKP.html` loads `lim_e550_mkp.js`. Export starts on at `127.0.0.1:8088`. The script stays off the Adaptive Flight Display. See `E550-1.1.2-MKP.md`.

# Release 2.0.6

The Community package is `z-DementedMonkey-LiM-CDU-v2.0.6`.

# Release 2.0.5

The Community package is `z-DementedMonkey-LiM-CDU-v2.0.5`.

## What is new in 2.0.5

- Every key plays `ButtonPress.wav` on press and `ButtonRelease.wav` on release, including a held CLR.
- `cdu-server.cfg` `clickStyle` can be `press-release` (default) or `single`. With `single`, `clickSound` picks `click`, `press`, or `release`.
- Opening the hub URL loads the real WT21 CJ4 face. The old generic index layout is gone.

# Release 2.0.4

The Community package is `z-DementedMonkey-LiM-CDU-v2.0.4`.

## What is new in 2.0.4

- A 757-200 or 757-300 title uses the BlueBird 757 face and keys. The title does not have to contain BlueBird.
- The sim aircraft title is the only plane identification. A WinCtrl font no longer chooses the CDU.
- The hub window prints the package version at startup.
- Closing the hub window no longer prints `Console close hook failed`.

# Release 2.0.3

The Community package is `z-DementedMonkey-LiM-CDU-v2.0.3`.

## What is new in 2.0.3

- The hub no longer crashes with `wss.clients is not iterable` when a screen update arrives. 2.0.2 had put the WinCtrl HTTP server into the websocket send list.

# Release 2.0.2

The Community package is `z-DementedMonkey-LiM-CDU-v2.0.2`.

## What is new in 2.0.2

- `cdu-server.cfg` `clickVolume` sets the button click loudness from 0 to 100. 0 is silent. 100 is as loud as the recording. The default is 45.
- BlueBird 757 EXEC light follows `FMC_EXEC_ACTIVE_1` for the captain and `FMC_EXEC_ACTIVE_2` for the first officer.
- Closing the hub window, or pressing Ctrl+C, stops the Node process so the ports are free the next time it starts. The window says to press Ctrl+C.

# Release 2.0.1

The Community package is `z-DementedMonkey-LiM-CDU-v2.0.1`.

## What is new in 2.0.1

- The hub no longer looks for a remote python install. Starting without python no longer fails with `ERR_INVALID_ARG_TYPE`.
- If antivirus removes `web-cdu/runtime/python/python.exe`, the hub stays up. The PMDG, CRJ, 757, and in-sim screens do not use that file.

# Release 2.0.0

The Community package is `z-DementedMonkey-LiM-CDU-v2.0.0`.

## What is new in 2.0.0

- PMDG 737 face and keys. The plate is **PMDG 737 CDU**.
- PMDG 777 face and keys. The plate is **PMDG 777 CDU**.
- BlueBird 757 face and keys. The plate is **BBS 757 CDU**.
- Aerosoft CRJ face and keys. The plate is **CRJ**.
- iFly 737 screen on the FANS 2/B 737 face, plate **iFly 737 CDU**. Key presses are not connected yet.
- iniBuilds A300 stays a screen passthrough. There is no bezel yet.

# Release 1.0.2

Web CDU for Microsoft Flight Simulator. Modified from [dementedmonkey/cj4-mcdu](https://github.com/dementedmonkey/cj4-mcdu) 0.10.0, GPL-3. The Community package is `z-DementedMonkey-LiM-CDU-v1.0.2`.
Pull Request to Pull back into the Original Project submitted.

## What is new in 1.0.2

- Browser face routing fixes so the 747, 737, and UNS pages open from the hub URL instead of staying on a blank WT21 face.
- Separate 747-400 CRT face (dark brown bezel, green phosphor, rounder screen) for the LCF and GST. The 747-8 keeps the tan multi-color face. Routing uses ATC MODEL (`744` vs `748`).
- Hawker and CJ4 LSK pitch tweaks.
- Release minify no longer breaks the UNS instrument in Coherent GT (`WTUns1.js` stays unminified).

## Remove the old CDU mods

Take these folders out of the Community folder before you copy this package in:

- Older Demented Monkey CDU mods, including `z-dementedmonkey-cj4-mcdu` and `z-dementedmonkey-p180-mcdu`
- `z-lim-ffx-cdu-mod`
- LiM 747 mods named `z-LiM-747v2-CDU-v*`
- LiM UNS-1 mods named `z-LiM-UNS1-PLUGIN-v*`
- An older copy of this package, `z-DementedMonkey-LiM-CDU-v*`

The LiM Charts plugin stays. It installs beside this package and the two run together.

## Install

Download the MSFS 2024 zip or the MSFS 2020 zip from this release. Use the MSFS 2024 zip in the MSFS 2024 Community folder. Use the MSFS 2020 zip in the MSFS 2020 Community folder. The folder inside either zip is `z-DementedMonkey-LiM-CDU-v2.0.13`.

Double-click `web-cdu/start-web-cdu.cmd` and leave that window open. Open the URL it prints. Press Ctrl+C in that window to stop the hub. The CDU screen stays dark until the unit in the aircraft has power. If Node.js is not already on the PC, that script downloads a portable copy into `web-cdu/runtime/` the first time and then starts the hub.

Leave the flight and start it again after you install, so the sim loads the new scripts.

## MSFS 2024 aircraft

| Aircraft | Version | Browser face | WEBSOCKETS |
| --- | --- | --- | --- |
| Citation CJ4 | 2.1.10 | CJ4. Other WT21 titles use this face with the plate "WT21 Default" | IDX, page 2, RSK 5 |
| King Air C90 | 1.1.2 | C90, one CDU | IDX, page 2, RSK 5 |
| FlightFX Piaggio P180 | 2.2.7 | P180, one CDU | IDX, page 2, RSK 5 |
| FlightFX Hawker 800XP | 1.6 | 800XP | IDX, page 2, RSK 5 |
| FlightFX Citation X / C750 | 2.3 | Honeywell C750 | NAV, SETTINGS, RSK 1 |
| 737 MAX 8 | 9.11.0 | 737 | MENU, RSK 5 |
| 747-8 | 2.1.7 | 747 | MENU, RSK 5 |
| 747-400 LCF | 2.1.7 | 747-400 CRT | MENU, RSK 5 |
| 747-400 GST | 2.1.6 | 747-400 CRT | MENU, RSK 5 |
| 707-320C | 1.0.0 | 5 in | DATA page 1, RSK 5 MAINT, then RSK 1 |
| Saab 340 | 1.1.3 | 4 in | DATA page 1, RSK 5 MAINT, then RSK 1 |
| Praetor 600 | 1.1.2 | E550 MKP | MAINTENANCE, WEBSOCKETS |
| TC Planes DH8D | TBD | UNS-1 5 in | DATA page 1, RSK 5 MAINT, then LSK 2 |

The browser CDU needs the aircraft-side change first. The stock TC Planes Q400 / DH8D does not yet include the CommBus export or the FMS WEBSOCKETS page. That change has to be integrated into the TC Planes DH8D project before the Web CDU can talk to the plane. The aircraft change is proposed in https://github.com/tcplanes/DH8D-fs/pull/22.

Export starts on for every aircraft. A saved off stays off. That choice is stored per aircraft title.

The MSFS 2020 P180 2.0.6 and the MSFS 2020 Citation X 1.3.8 have no page that can turn export off, so those two stay on.

Dual CDUs have CPT, FO, and BOTH. The King Air C90 and the FlightFX Piaggio P180 are a single CDU.

## MSFS 2020 aircraft

| Aircraft | Version | Result |
| --- | --- | --- |
| Citation CJ4 with Working Title WT21 | 2.0.4 | The plugin attaches. WEBSOCKETS is on IDX, page 2, RSK 5. |
| FlightFX Piaggio P180 | 2.0.6 | That FMC has no plugin. Export stays on. |
| FlightFX Citation X | 1.3.8 | That FMC has no SETTINGS page. Export stays on. |
| TC Planes DH8D | TBD | The MSFS 2020 zip includes the DH8D browser face. The aircraft bridge is not in the stock Q400 yet. |

## Server

`web-cdu/cdu-server.cfg` holds the hub settings:

- `httpPort` 8126, the browser page
- `simPort` 8088, the sim and the browser websocket
- `relayIp` and `relayPort` 8089, the SPAD relay

The sim and the browser connect in to `simPort`. On the aircraft WEBSOCKETS page, set the IP to `127.0.0.1` and the port to `8088` when the sim and the hub are on the same PC.

SPAD listens on `relayPort`. The hub dials out to `relayIp:relayPort` and sends the same messages the plane sends. Set `relayPort` to `0` to turn that off.

## What 1.0.1 added

- `web-cdu/start-web-cdu.cmd` downloads a portable Node.js into `web-cdu/runtime/` when Node is not already on the PC, then starts the hub. No separate Node install steps.
- Separate MSFS 2024 and MSFS 2020 zips. Use the zip that matches your sim.

## What 1.0.0 added

- One Community package for the CJ4, King Air C90, FlightFX Piaggio P180, FlightFX Hawker 800XP, FlightFX Citation X, 737 MAX, 747, 707, and Saab 340.
- HTML CDU faces. The old PNG bezels are gone.
- A WEBSOCKETS page on each aircraft, with export, IP, and port stored for that title.
- The 747, the 707, and the Saab 340, which replace the separate LiM 747 and LiM UNS-1 packages.
- A SPAD relay. SPAD listens, and the hub connects out and speaks as the plane.
- MSFS 2020 support for the CJ4, the P180 2.0.6, and the Citation X 1.3.8.

Demented Monkey's 0.10.0 project supplies the CDU WEBSOCKETS page and the hub configuration in `cdu-server.cfg`. Chart display stays in the LiM Charts plugin.
