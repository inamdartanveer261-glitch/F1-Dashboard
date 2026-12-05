# 🏎️ APEX — Formula 1 Dashboard

A dark, motorsport-inspired Formula 1 fan dashboard for exploring the driver grid, teams, race calendar and the latest available session information.

![APEX dashboard](https://img.shields.io/badge/Formula%20One-Fan%20Dashboard-ed1c24?style=for-the-badge)
![HTML](https://img.shields.io/badge/HTML5-Structure-e34f26?style=flat-square&logo=html5&logoColor=white)
![CSS](https://img.shields.io/badge/CSS3-Responsive-1572b6?style=flat-square&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-Vanilla-f7df1e?style=flat-square&logo=javascript&logoColor=111)

## ✨ Features

- **Race control overview** — latest available session, meeting and circuit information.
- **Driver leaderboard** — displays the latest available positions when timing data exists.
- **Driver grid** — driver cards with team colours and numbers.
- **Constructor overview** — teams represented with their identity colours.
- **Race calendar** — 2026 event schedule with dates and locations.
- **Responsive layout** — designed for mobile, tablet and desktop.
- **Graceful fallback** — sample data keeps the interface usable if the API is unavailable.
- **One-click refresh** — reload the latest available data.

## 🧰 Built with

- HTML5
- CSS3
- Vanilla JavaScript
- [OpenF1 API](https://openf1.org/) for publicly available Formula 1 timing and session data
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

APEX requests data from the public OpenF1 API. The availability and freshness of timing data depend on the source and whether a session has taken place. Outside active sessions, the leaderboard may show the latest available order or fallback sample data. The dashboard does not claim to provide guaranteed live timing.

## 🗺️ Roadmap

- [ ] Add driver championship standings
- [ ] Add constructor championship standings
- [ ] Add circuit maps and track details
- [ ] Add historical race results and season selector
- [ ] Add driver comparison charts
- [ ] Add installable PWA support

## ⚠️ Disclaimer

APEX is an independent, unofficial fan project. It is not affiliated with, endorsed by, or connected to Formula 1, Formula One Management, the FIA, or any racing team. Formula 1 names, marks and team identities belong to their respective owners. Data is provided by OpenF1; see its documentation and terms for details.

## 👨‍💻 Author

Built by [Tanvir Inamdar](https://github.com/inamdartanveer261-glitch).

If you like the project, consider giving the repository a ⭐.
