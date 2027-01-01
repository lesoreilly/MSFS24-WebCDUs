# z-DementedMonkey-LiM-CDU

Web CDU for Microsoft Flight Simulator 2024. Modified from [dementedmonkey/cj4-mcdu](https://github.com/dementedmonkey/cj4-mcdu), GPL-3. See `LICENSE`. The Community folder name credits Demented Monkey and LiM together.

One Community package, `z-DementedMonkey-LiM-CDU-v{version}`, exports the CDU screen to a browser. The hub is Node. Start it with `web-cdu/start-web-cdu.cmd` inside the package. There is no exe server.

Charts and Navigraph login are not part of this package.

The MSFS 2020 zip is for the 2020 CJ4 (Working Title WT21 2.0.4), the 2020 FlightFX Piaggio P180 2.0.6, the 2020 FlightFX Citation X 1.3.8, and the TC Planes DH8D. The DH8D aircraft package version is TBD. The CJ4 plugin attaches, and WEBSOCKETS is on IDX, page 2, RSK 5. The P180 2.0.6 FMC has no plugin. That zip loads `FFX21/FMC/WT21_FMC.html` and then `lim_p180_fmc.js`. Export stays on. That FMC has no page that can turn it off. The Citation X 1.3.8 has no SETTINGS page. That zip sends the screen through the HTML override of `VTX21/FMC/WT21_FMC.html`. Export stays on.

## Install

This package replaces the older Demented Monkey CDU mods and the separate LiM 747 and LiM UNS-1 mods. Remove these folders from the Community folder before you copy this one in:

- Older Demented Monkey CDU mods, including `z-dementedmonkey-cj4-mcdu` and `z-dementedmonkey-p180-mcdu`
- `z-lim-ffx-cdu-mod`
- LiM 747 mods named `z-LiM-747v2-CDU-v*`
- LiM UNS-1 mods named `z-LiM-UNS1-PLUGIN-v*`
- An older copy of this package, `z-DementedMonkey-LiM-CDU-v*`

The LiM Charts plugin stays. It installs beside this package and the two run together.

Use the MSFS 2024 zip in the MSFS 2024 Community folder. Use the MSFS 2020 zip in the MSFS 2020 Community folder. The folder inside either zip is `z-DementedMonkey-LiM-CDU-v2.0.12`. Double-click `web-cdu/start-web-cdu.cmd` and leave that window open while you fly. Press Ctrl+C in that window to stop the hub. If Node.js is not already on the PC, that script downloads a portable copy into `web-cdu/runtime/` the first time and then starts the hub.

The hub prints a local URL and a LAN URL. Open one of them in a browser on this PC or on a tablet on the same network. With no aircraft connected, that URL opens the WT21 CJ4 face so you can test the keys. When the sim sends a screen update, the page switches to the matching face. The screen stays dark until the CDU in the aircraft has power.

After you replace the Community package, leave the flight and start it again so the sim loads the new scripts. A browser refresh is enough for a face change that is only HTML or CSS. Restart `start-web-cdu.cmd` after you edit `cdu-server.cfg`. Two hubs cannot share port 8088.

## Ports

Defaults are in `web-cdu/cdu-server.cfg`:

| Setting | Default | Role |
| --- | --- | --- |
| `httpPort` | 8126 | Browser page |
| `simPort` | 8088 | Sim and browser websocket |
| `relayIp` | 127.0.0.1 | PC where SPAD is listening |
| `relayPort` | 8089 | SPAD websocket. `0` turns the relay off |
| `winCtrlPort` | 8320 | MobiFlight Format WinCtrl port. `0` turns it off |
| `winCtrlExporter` | `auto` | `auto` follows the loaded aircraft. `off` turns the readers off |
| `clickVolume` | 45 | Button click loudness, 0 to 100. 0 is silent. 100 is as loud as the recording |
| `clickStyle` | `press-release` | `press-release` plays ButtonPress on every key down and ButtonRelease on every key up. `single` plays one file on press |
| `clickSound` | `click` | Used when `clickStyle=single`: `click` (`button-click.wav`), `press`, or `release` |

The sim and the browser connect in to `simPort`. On the aircraft WEBSOCKETS page, set the IP to `127.0.0.1` and the port to `simPort` when the sim and the hub are on the same PC.

SPAD listens on `relayPort`. The hub connects out to `relayIp:relayPort` and speaks as the plane: `mcduConnected`, then the same screen updates. Set `relayIp` to the other PC's address when SPAD is not on this machine. SPAD has to be listening before the hub can connect. The hub retries every couple of seconds.

## WinCtrl ingest (MSFS only)

The hub listens on the MobiFlight Format WinCtrl port:

`ws://127.0.0.1:8320/winwing/cdu-captain` (also `cdu-co-pilot`, `cdu-observer`)

That port is 8320. Set `winCtrlPort=0` to turn it off. Do not run MobiFlight Connector as the WinCtrl server on the same PC while it is on. Both want port 8320.

`winCtrlExporter=auto` reads the sim aircraft title and starts the matching screen reader. Set `winCtrlExporter=off` to leave the readers off. The aircraft name and the screen type come from that title. There is no tag or aircraft name to set in `cdu-server.cfg`.

Planes with a LiM WEBSOCKETS page (CJ4, King Air, P180, Hawker, Citation X, 737, 747, 707, Saab 340, Praetor 600, TC Planes DH8D) do not use a reader. When one of those is connected on `simPort`, that feed is the one the browser and SPAD see.

## WEBSOCKETS page

The page stores export, IP, and port for that aircraft title. Every aircraft starts with export on when that title has no saved value. Turning it off is remembered.

| Aircraft | Where |
| --- | --- |
| CJ4, King Air C90, FlightFX Piaggio P180, Hawker 800XP | IDX, page 2, RSK 5 |
| Citation X | NAV, SETTINGS, RSK 1 |
| 737 MAX | MENU, RSK 5 |
| 747-8 | MENU, RSK 5 (747 face) |
| 747-400 GST, 747-400 LCF | MENU, RSK 5 (747-400 CRT face) |
| 707 | DATA page 1, RSK 5 MAINT, then RSK 1 |
| Saab 340 | DATA page 1, RSK 5 MAINT, then RSK 1 |
| Praetor 600 | MAINTENANCE, WEBSOCKETS. Export starts on at `127.0.0.1:8088` |
| TC Planes DH8D | DATA page 1, RSK 5 MAINT, then LSK 2 on S/W 3000. S/W 2000 uses MAINT RSK 1 |

The browser CDU needs the aircraft-side change first. The stock TC Planes Q400 / DH8D does not yet include the CommBus export or the FMS WEBSOCKETS page. That change has to be integrated into the TC Planes DH8D project before the Web CDU can talk to the plane. The aircraft change is proposed in https://github.com/tcplanes/DH8D-fs/pull/22. The aircraft package version is TBD. The browser face is the UNS-1 5 in layout. The protocol is `wt737/dh8d`. SPAD pages are `0 - DocsFolder/SPAD CDU Files/DH8_FMS1.txt` and `DH8_FMS2.txt`.

A WT21 title this package does not recognise still uses the CJ4 face. The plate reads "WT21 Default".

## Browser

`?screen=1` is the left CDU, `?screen=2` is the right CDU, and `?screen=both` shows them side by side. Dual CDUs also have CPT, FO, and BOTH on the face. The King Air C90 and the P180 are a single CDU, so that switch is hidden.

The UNS page has a 4 IN / 5 IN switch. A 707 payload opens the 5 in face. A Saab 340 payload opens the 4 in face. A TC Planes DH8D payload opens the DH8D face, which uses the UNS-1 5-inch layout.

Key clicks play a short click. The first click may be silent until the browser allows audio.

## Develop

From a checkout of this repository:

```bash
npm install
npm run server
```

`npm run build` writes the MSFS 2024 and MSFS 2020 packages under `build/`. `npm run release` also writes `dist/` and the two zips. See `BUILD-PIPELINE.md`.
