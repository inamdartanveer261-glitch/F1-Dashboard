# 🏎️ APEX — Formula 1 Dashboard

A dark, motorsport-inspired Formula 1 fan dashboard for exploring the driver grid, teams, race calendar and the latest available session information.

![APEX dashboard](https://img.shields.io/badge/Formula%20One-Fan%20Dashboard-ed1c24?style=for-the-badge)
![HTML](https://img.shields.io/badge/HTML5-Structure-e34f26?style=flat-square&logo=html5&logoColor=white)
![CSS](https://img.shields.io/badge/CSS3-Responsive-1572b6?style=flat-square&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-Vanilla-f7df1e?style=flat-square&logo=javascript&logoColor=111)

## ✨ Features

- **Race control overview** — latest available session, meeting and circuit information.
- **Live timing panel** — reads the latest OpenF1 session, positions and intervals; refreshes every 15 seconds and labels the feed LIVE only while the session is actually in progress.
- **Championship standings** — season selector for 2026 and 2025 driver and constructor points.
- **Driver profiles** — season driver archive with nationality, date of birth, permanent number, biography link and available session portrait/team details.
- **Race weekend explorer** — choose a season, Grand Prix and session; view session classification, weather observations and race-control messages when the feed contains them.
- **Strategy & lap analysis** — explore tyre stints, pit-stop records, fastest laps and sector times when session data is available.
- **Results archive** — browse race, qualifying and sprint classifications across seasons from 2018 onward (subject to API coverage).
- **Circuit guide** — circuit names, locations, countries, coordinates and interactive OpenStreetMap location views.
- **Driver comparison** — compare historical race starts, wins, podiums, career points, poles, fastest laps and season titles.
- **F1 newsroom** — quick links to Formula1.com, FIA and BBC Sport coverage.
- **Constructor overview** — teams represented with their identity colours.
- **Race calendar** — season schedule and event locations from OpenF1.
- **Responsive layout** — designed for mobile, tablet and desktop.
- **Graceful failure states** — unavailable feeds are labelled instead of presenting invented live data.
- **One-click refresh** — reload the latest available data.

## 🧠 APEX Pitwall & fan tools

- **Pitwall command assistant** — enter natural-language-style commands to find drivers and circuits, jump to sections, open the next-race area, or prepare a driver comparison. It runs locally in the browser; it is not a hosted generative-AI chatbot and does not require an API key.
- **Personal driver watchlist** — save favourite drivers with one tap. The watchlist is stored in that browser using local storage.
- **Searchable archives** — filter driver cards and the all-time circuit archive by name, team, city or country.
- **Historical circuit directory** — loads the full circuit list from Jolpica rather than only the current season's venues.
- **Installable PWA** — add APEX to a compatible device's home screen. A service worker caches the app shell for basic offline access; live timing, remote APIs and external media still require an internet connection.
- **Interactive 3D Circuit Lab** — inspect available geographic track centre-lines in a rotatable Three.js scene. Track geometry is sourced from the MIT-licensed bacinger/f1-circuits GeoJSON project. The source does not provide verified elevation profiles, so the 3D scene uses a flat track surface; venues absent from the dataset show an availability message.

### Pitwall examples

- `find Max Verstappen`
- `compare Lando Norris vs Oscar Piastri`
- `show driver standings`
- `open Spa circuit`
- `next Grand Prix`
- `show watchlist`
- `help`

## Data, availability & attribution

APEX is an independent fan project and is not affiliated with Formula 1, FIA, or any racing team. Public data availability can vary by season and provider. Live timing is labelled live only when the OpenF1 session feed indicates that a session is currently in progress and position data is available. Historical championship and circuit records use the Jolpica Ergast-compatible API. The app does not provide paid live video streams or bypass regional/subscription restrictions.

- OpenF1 API: https://openf1.org/
- Jolpica API: https://github.com/jolpica/jolpica-f1
- Circuit GeoJSON: https://github.com/bacinger/f1-circuits

## 🧰 Built with

- HTML5
- CSS3
- Vanilla JavaScript
- [OpenF1 API](https://openf1.org/) for publicly available live/recent timing, sessions and 2026 championship data
- [Jolpica F1 API](https://api.jolpi.ca/ergast/f1/) for season standings, driver profiles, race schedules, results, qualifying, sprint and circuit records
- Google Fonts: Barlow Condensed and DM Sans

## 🚀 Run locally

No build tools or package installation are required.

1. Clone this repository:
   ```bash
   git clone https://github.com/inamdartanveer261-glitch/F1-Dashboard.git
   ```
2. Open the project folder.
3. Start a local static server (recommended), for example:
   ```bash
   python -m http.server 8000
   ```
4. Visit `http://localhost:8000`.

You can also open `index.html` directly in a modern browser. A local server is recommended for consistent API access.

## 📡 Data notes

APEX combines OpenF1 session data (driver list, positions, session classification, weather and race-control messages) with Jolpica's season archive (driver and constructor standings, driver records, race/qualifying/sprint results and circuits). The live badge is shown only when the session is inside its scheduled time window and fresh position data is present. Outside a live session, the page labels the order as latest available timing. Public/community APIs can be delayed, rate-limited or temporarily unavailable, and some real-time data may not be publicly exposed. This independent fan project is not an official F1 timing product.

## 🗺️ Roadmap

- [x] Driver championship standings (2026 OpenF1 race-session feed; Jolpica fallback)
- [x] Constructor championship standings (2026 OpenF1 race-session feed; Jolpica fallback)
- [x] Historical season selector for 2025 and 2026
- [ ] Add driver comparison charts and career statistics
- [x] Add tyre stint, pit-stop and fastest-lap/sector tables
- [ ] Add installable PWA support

## ⚠️ Disclaimer

APEX is an independent, unofficial fan project. It is not affiliated with, endorsed by, or connected to Formula 1, Formula One Management, the FIA, or any racing team. Formula 1 names, marks and team identities belong to their respective owners. Data is provided by OpenF1; see its documentation and terms for details.

## 👨‍💻 Author

Built by [Tanvir Inamdar](https://github.com/inamdartanveer261-glitch).

If you like the project, consider giving the repository a ⭐.
