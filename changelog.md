# Changelog

## 2.0.13 — 2027-01-01

The package folder is `z-DementedMonkey-LiM-CDU-v2.0.13`.

## 2.0.12 — 2027-01-01

The package folder is `z-DementedMonkey-LiM-CDU-v2.0.12`.

- The DH8D browser face paints warm cells amber. The aircraft bridge sends those cells as `yellow`. The face uses the UNS amber color. Green cells stay green. White cells stay white.

## 2.0.11 — 2026-12-30

The package folder is `z-DementedMonkey-LiM-CDU-v2.0.11`.

- The DH8D browser face paints FMS arrows. `{` and `}` stay left and right. `^` and `_` become up and down. Arrow characters already sent by the aircraft bridge stay arrows.

## 2.0.10 — 2026-12-18

The package folder is `z-DementedMonkey-LiM-CDU-v2.0.10`.

- TC Planes DH8D browser face. The face uses the UNS-1 5-inch layout. The aircraft bridge sends `wt737/dh8d`. The FMS WEBSOCKETS page is DATA page 1, RSK 5 MAINT, then LSK 2 on S/W 3000. S/W 2000 uses MAINT RSK 1, which was blank. Export starts on at `127.0.0.1:8088`. IP and port can point at another PC. CPT shows the screen as soon as the page connects. CPT, FO, and BOTH sit on the captain bezel.
- The browser CDU needs the aircraft-side change first. The stock TC Planes Q400 / DH8D does not yet include the CommBus export or the FMS WEBSOCKETS page. That change has to be integrated into the TC Planes DH8D project before the Web CDU can talk to the plane. The aircraft change is proposed in https://github.com/tcplanes/DH8D-fs/pull/22.

## 2.0.9 — 2026-12-18

The package folder is `z-DementedMonkey-LiM-CDU-v2.0.9`.

- 2.0.9 is the 2.0.8 package plus this change. Praetor scratchpad export loads from the Adaptive Flight Display plugin slot `e550-charts`. The script reads the shared scratchpad bus and does not replace `MKP.html`. Export starts on at `127.0.0.1:8088`. WEBSOCKETS is added under MAINTENANCE.
- Praetor web keys are panel H events, `H:E550_MKP_L_` and `H:E550_MKP_R_`. Typing a letter does not turn keyboard-entry mode on.
- The web scratchpad reads `__wtfusion-shared-data-bus.data`, the same object the MKP display reads.

## 2.0.8 — 2026-12-12

The package folder is `z-DementedMonkey-LiM-CDU-v2.0.8`.

- Praetor export no longer opens a new websocket every second while the hub is closed. A refused connection was blocking the sim and dropping it to a few frames per second. It now waits 30 seconds between tries, the same as the other aircraft.

## 2.0.7 — 2026-12-11

The package folder is `z-DementedMonkey-LiM-CDU-v2.0.7`.

- Praetor E550 MKP web face (`e550.html`) with left and right scratchpads, the cockpit keypad, and the display-unit cluster. Opens when the sim sends `wt737/E550_MKP`.
- Praetor scratchpad export loads from this package. `MKP.html` imports `lim_e550_mkp.js`. Export starts on at `127.0.0.1:8088`. The script stays off the Adaptive Flight Display. See `0 - DocsFolder/E550-1.1.2-MKP.md`.

## 2.0.6 — 2026-11-14

The package folder is `z-DementedMonkey-LiM-CDU-v2.0.6`.

## 2.0.5 — 2026-11-14

The package folder is `z-DementedMonkey-LiM-CDU-v2.0.5`.

- Every key plays `ButtonPress.wav` on press and `ButtonRelease.wav` on release, including a held CLR.
- `cdu-server.cfg` `clickStyle` can be `press-release` (default) or `single`. With `single`, `clickSound` picks `click`, `press`, or `release`.
- Opening the hub URL loads the real WT21 CJ4 face. The old generic index layout is gone.

## 2.0.4 — 2026-11-01

The package folder is `z-DementedMonkey-LiM-CDU-v2.0.4`.

- A 757-200 or 757-300 title uses the BlueBird 757 face and keys. The title does not have to contain BlueBird.
- The sim aircraft title is the only plane identification. A WinCtrl font no longer chooses the CDU.
- The hub window prints the package version at startup.
- Closing the hub window no longer prints `Console close hook failed`.

## 2.0.3 — 2026-10-29

The package folder is `z-DementedMonkey-LiM-CDU-v2.0.3`.

- The hub no longer crashes with `wss.clients is not iterable` when a screen update arrives. 2.0.2 had put the WinCtrl HTTP server into the websocket send list.

## 2.0.2 — 2026-10-27

The package folder is `z-DementedMonkey-LiM-CDU-v2.0.2`.

- `cdu-server.cfg` `clickVolume` sets the button click loudness from 0 to 100. 0 is silent. 100 is as loud as the recording. The default is 45.
- BlueBird 757 EXEC light follows `FMC_EXEC_ACTIVE_1` for the captain and `FMC_EXEC_ACTIVE_2` for the first officer.
- Closing the hub window, or pressing Ctrl+C, stops the Node process so the ports are free the next time it starts. The window says to press Ctrl+C.

## 2.0.1 — 2026-10-27

The package folder is `z-DementedMonkey-LiM-CDU-v2.0.1`.

- The hub no longer looks for a remote python install. Starting without local python no longer fails with `ERR_INVALID_ARG_TYPE`.
- If antivirus removes `web-cdu/runtime/python/python.exe`, the hub stays up. The PMDG, CRJ, 757, and in-sim screens do not use that file.

## 2.0.0 — 2026-10-26

The package folder is `z-DementedMonkey-LiM-CDU-v2.0.0`.

- PMDG 737 face and keys. The plate is PMDG 737 CDU.
- PMDG 777 face and keys. The plate is PMDG 777 CDU.
- BlueBird 757 face and keys. The plate is BBS 757 CDU.
- Aerosoft CRJ face and keys. The plate is CRJ.
- iFly 737 screen on the FANS 2/B 737 face. The plate is iFly 737 CDU. Key presses are not connected yet.
- iniBuilds A300 stays a screen passthrough. There is no bezel yet.
- `cdu-server.cfg` is the browser port, the sim port, the SPAD relay, WinCtrl port 8320, and `winCtrlExporter`. `0` turns the relay or WinCtrl off. `winCtrlExporter=auto` follows the loaded aircraft.

## 1.0.2 — 2026-10-25

- Browser face routing fixes so the 747, 737, and UNS pages open from the hub URL.
- Separate 747-400 CRT face for the LCF and GST. The 747-8 keeps the tan face. Routing uses ATC MODEL (`744` vs `748`).
- Hawker and CJ4 LSK pitch tweaks.
- Release minify leaves `WTUns1.js` unminified so the UNS instrument still runs in Coherent GT.

## 1.0.1 — 2026-10-15

- `start-web-cdu.cmd` downloads a portable Node.js into `web-cdu/runtime/` when Node is not already on the PC.
- Separate MSFS 2024 and MSFS 2020 release zips.

## 1.0.0 — 2026-10-14

LiM fork of dementedmonkey/cj4-mcdu 0.10.0. The entries below 1.0.0 are that project's history.

- One Community package, `z-DementedMonkey-LiM-CDU-v{version}`, and a Node hub. The pkg exe is not shipped. `start-web-cdu.cmd` starts `web-cdu/index.js`.
- HTML/CSS faces for the CJ4, King Air C90, P180, Hawker 800XP, Citation X, 737, 747, and UNS-1 (4 in and 5 in). CPT, FO, and BOTH on dual CDUs. C90 and P180 stay a single CDU.
- WEBSOCKETS page on each family. Export starts on for every aircraft. The choice is stored per aircraft title.
- Avionics plugin file is `html_ui/Plugins/DM_LiM_CDU.xml`.
- SPAD relay: the hub dials out to `relayIp:relayPort` and speaks as the plane. SPAD listens.
- CJ4, King Air, P180, and Hawker use the avionics plugin. No Working Title CJ4 FMC script is shipped. Citation X, the 737, and the 747 use a short HTML override that loads the sim's own avionics script. The UNS-1 ships a patched Working Title UNS-1 instrument.
- The separate FS2020 P180 package is not included. The FS2020 Community copy uses `minimum_game_version` 1.39.6. FS2020 CJ4 with Working Title WT21 2.0.4 loads the plugin, and the WEBSOCKETS menu is on IDX, page 2, RSK 5. FS2020 P180 2.0.6 connects through the `FFX21/FMC/WT21_FMC.html` override and `lim_p180_fmc.js`. Export stays on. That FMC has no page that can turn it off. FS2020 Citation X 1.3.8 has no SETTINGS page, so export stays on. Citation X version 2 is in beta with the newer avionics; the WEBSOCKETS page returns with that FMC.

## 0.10.0
* Support FFX P180 2024 version
* Added new plugin for the P180 in 2020

## 0.9.0
* Support FFX C750
* Use character grid layout in WT21 CDU for better fidelity
* Rework CSS for more modularity and fewer magic values
* Update NPM packages

## 0.8.0
* Support different CDU hardware styles in the app
* Add support for Asobo 737 MAX 8
* Add Turboprop-style CDU for WT21 (C90, P180)
* Improve handling of sim connection and disconnection
* Adjust package to correctly override P180 in SU2

## 0.7.0
* Update documentation to indicate FS2024 support
* Add support for FFX Piaggio P180 in FS2020

## 0.6.0
* Updated for SU15.
* Use the new WT21 plugin system

## 0.5.1
* Requires AAU1 1.30.7.0 beta.  Use 0.3.0 if you're still on the released SU11.
* Add check for conflicting programs at startup

## 0.5.0
* Requires AAU1 1.30.7.0 beta.  Use 0.3.0 if you're still on the released SU11.
* Rework electrical bus logic to not require hacking panel.xml
* Change data format of the mod for future expansion

## 0.4.0
* Requires the AAU1 beta.  Use 0.3.0 if you're still on the released SU11.
* Compatibility with AAU1 version 1.30.5.0
* Support split CDUs (click the top left/right screws)

## 0.3.0
* Add optional click sounds to button presses _(Available by adding /sound to the URL)_
* Update readme to reference 0.12.14 version of WT mod
* Clear the screen when the sim disconnects
* Fix WT bug showing GS on POS INIT 2 page
* Fix WT bug causing PROGRESS page to flicker

## 0.2.0
* Change websocket port from 8081 to 8088 to avoid conflict with PilotEdge
* Fix scratchpad disappearing on some screens
* Add version number to EXE filename

## 0.1.0
* Initial release
