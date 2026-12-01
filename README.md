# KSRTC – Find My Bus (Demo)

A Kannada-first React + Express student project for searching Karnataka public-transport demonstration buses and viewing illustrative GPS positions on a map.

## Important data notice
This starter uses **fictional demonstration bus records and simulated coordinates**. It is not connected to KSRTC, BMTC, NWKRTC, KKRTC or official vehicle GPS systems. Bus numbers, schedules, fares, routes and ETAs are illustrative only. Do not present them as verified operational information.

## Requirements
- Node.js 18 or later
- VS Code
- Internet connection for installing packages and loading OpenStreetMap tiles

## Run locally
1. Extract the ZIP.
2. Open the project folder in VS Code.
3. Open Terminal → New Terminal.
4. Run `npm install`.
5. Run `npm run dev`.
6. Open `http://localhost:5173` in your browser.

The API runs at `http://localhost:4000`.

## How to use
- Enter a starting place and/or destination in Kannada or English.
- Choose a corporation or All.
- Click “ಬಸ್ ಹುಡುಕಿ”.
- Select a bus card to center the map on its demonstration location.
- The frontend refreshes every 7 seconds; the backend simulates small GPS movements every 5 seconds.

## Project structure
- `src/App.jsx` – React interface, search and map
- `src/styles.css` – responsive styling
- `server/index.js` – Express API and GPS simulator
- `server/data.js` – illustrative sample data

## Next steps for a real deployment
1. Obtain written permission and an official data/API specification from the relevant transport corporation(s).
2. Integrate authorized vehicle GPS/AVL feeds and route/stop master data.
3. Replace simulated locations with timestamped vehicle coordinates.
4. Calculate ETA using route geometry, speed and traffic data; label estimates clearly.
5. Add authentication and role-based access for authorized fleet operators.
6. Add database persistence, monitoring, privacy and security controls.

Never scrape private systems or imply official affiliation without authorization.
