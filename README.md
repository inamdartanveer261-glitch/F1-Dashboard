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
