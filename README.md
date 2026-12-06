# THALORA Resort Guest Companion

A static guest portal with a cinematic Earth intro, a resort walkthrough, Room Service ordering, suite controls, and event reservations. It uses HTML, CSS, and vanilla JavaScript modules. The app ships with its images, fonts, and libraries and requires no build step or package installation.

## Run locally

From the project root, start a static server and open `http://localhost:8080`.

```sh
python -m http.server 8080
```

Serve the project over HTTP so the browser can load the JavaScript modules. Keep `index.html`, `css/`, `js/`, and `assets/` together when publishing to a static host.

## Demo room accounts

| Room code | Password |
|---|---|
| `TH1` | `11111` |
| `TH2` | `22222` |
| `TH3` | `33333` |
| `TH4` | `44444` |
| `TH5` | `55555` |
| `TH6` | `66666` |
| `TH7` | `77777` |
| `TH8` | `88888` |
| `TH9` | `99999` |
| `TH10` | `1010101010` |

## How the demo stores data

The demo credentials in `js/data.js` are visible to the browser. The current sign-in uses session storage, and language, service requests, room-control settings, and reservations use local storage. The cart is held in memory. Requests, reservations, and room controls are simulated in the browser. A production rollout requires server-side authentication, storage, and hotel system integrations. Use sample values for Wi-Fi and other guest data in any public demo.

## Assets and credits

The original Room Service menu is in `assets/menus/restaurant-menu.html`. Keep the vendored library notices in `assets/vendor/` and the font licenses in `assets/fonts/` with the source. Earth texture and map credits are documented in [assets/intro/CREDITS.md](assets/intro/CREDITS.md).
