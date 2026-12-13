# LandMarked

**🥉 3rd Place · TECHNATION Data Intelligence Track · [SummerHacks 2026](https://devpost.com/software/cascade-4nr5x8)**

Photograph a Toronto landmark and it's yours for three hours. When your claim expires, the next person can take the spot. Both photos stay on the map.

[Watch the demo](https://www.youtube.com/watch?v=WxCnn0RYv-8) · [View the submission](https://devpost.com/software/cascade-4nr5x8) · [Architecture](#architecture) · [Run locally](#run-locally)

![The LandMarked map with the SummerHacks venue at Stackt Market selected and the photo claim panel open](docs/images/stackt-market.png)

*Stackt Market, Toronto. One of 4,235 places in the map snapshot. Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) via OpenFreeMap.*

## What colour is a neighbourhood?

A mural at noon and the same wall at dusk can look completely different. We wanted the map to show that change. Open a pin to browse its photo history, or open the dashboard to see how the colours shift by hour across the city.

The browser extracts a palette, brightness, saturation and an estimate of sky coverage from each photo. The server groups similar colours and weights them by how much of each image they occupy. The dashboard shows the six most prominent colours alongside a heatmap of where people took photos.

![LandMarked dashboard with the six-colour palette, recent claims and a heatmap of Toronto using simulated activity](docs/images/dashboard.png)

*The demo uses real landmark locations and simulated players, photos and claims. The counts above are sample data.*

## Architecture

One Node.js process serves the TypeScript app, handles claims over HTTP and sends live updates to the map, activity feed and dashboard over WebSockets.

```mermaid
flowchart TB
    web["TypeScript browser app<br/>MapLibre + camera"]
    api["Node.js server<br/>Claims + in-memory state"]
    db[("SQLite<br/>Landmarks, claims,<br/>photo metadata")]
    files["Photo archive<br/>JPEG files on disk"]
    vision["Optional vision model<br/>Landmark match"]

    web -->|"HTTP · claims + archives"| api
    api -->|"WebSocket · live updates"| web
    api <--> db
    api <-->|"Save and serve"| files
    api -.->|"Photo check"| vision
```

### From camera to dashboard

1. **Capture.** The [browser](web/main.ts) resizes the JPEG and [analyses the pixels](web/analyse.ts) in parallel. It sends the photo, image summary and GPS reading to `POST /api/claim`.
2. **Verify.** The [claim handler](server/index.ts) checks distance, current ownership and any required trivia answer. It computes a perceptual hash from the browser’s 9 × 8 greyscale grid and compares it with hashes of earlier photos at that pin. A configured [vision provider](server/vision.ts) can also check the landmark match.
3. **Store.** The server writes the JPEG to disk, saves metadata and the three-hour claim in [SQLite](server/db.ts), then updates its [in-memory state](server/state.ts). It returns the neighbourhood palette before and after the photo so the player can see what changed.
4. **Broadcast.** A `claimed` event updates the pin and feed immediately. Every two seconds a `tick` delivers updated standings and statistics to the [dashboard](web/dashboard.ts), including the [blended palette](shared/palette.ts) and heatmap.

### Loading 4,235 landmarks

On connection, `/ws` sends an `init` message with compact [pin records](server/state.ts), recent activity, standings and statistics. The map clusters nearby places and renders individual markers only in the visible area. Opening a pin fetches its history from `GET /api/landmark/:id`. That keeps full photo histories out of the initial WebSocket message.

**Deployment tradeoff.** On startup the server rebuilds its in-memory state from SQLite. It derives ownership from the most recent unexpired claim, so no background job has to release a pin. This design assumes a single server. Multiple instances would need to share photo storage, coordinate claims and relay updates between their WebSocket clients.

[Why 41 map markers overlapped](https://nishantshah.xyz/notes-map-pins.html)

## Run locally

Use **Node.js 24** and npm. The demo needs no API keys, camera or GPS. Map tiles require internet access.

```sh
git clone https://github.com/nishantshah0/LandMarked.git
cd LandMarked
npm ci
npm run demo
```

Open the [dashboard](http://localhost:8788/dashboard.html), [map](http://localhost:8788/) or [activity feed](http://localhost:8788/now.html). Each run generates sample activity in a temporary copy of the bundled database. The demo disables new claims and leaves your local archive alone.

<details>
<summary>Play with real photos or develop locally</summary>

From the repo root, stop the demo and run these commands on macOS or Linux. The copy step preserves any existing database.

```sh
mkdir -p data
cp -n seed/landmarks.db data/seen.db
npm run dev
```

Open [localhost:5173](http://localhost:5173/). The API runs on port 8787. For phone testing, serve the app over HTTPS so the browser can request camera and location access.

The standard claim radius is 100 m. Stackt Market has a 600 m allowance for indoor GPS drift.

**Privacy.** Photos and handles are public to anyone who can access the instance. The server records the distance to the landmark. GPS coordinates and image summaries come from the browser, so the game relies on honest clients. If you enable vision checks, the configured provider receives the submitted photo.

**Development.** Run `npm run typecheck` and `npm run build` to check changes. The [configuration](shared/config.ts) defines the venue, map bounds and claim rules. See [.env.example](.env.example) for optional model settings.

</details>

<details>
<summary>Refresh the map or deploy</summary>

The bundled [snapshot](seed/landmarks.db) lets the app start without querying OpenStreetMap. To refresh it, run `npm run seed -- --force` locally. Use `npm run funfacts -- --gated` to generate questions for iconic places if you have configured a model. This can incur API charges. Stop the server before running `npm run snapshot` to export the landmarks without the photo and claim history.

The [Docker image](Dockerfile) installs the snapshot on first boot. Mount persistent storage at `/app/data` for the database and photographs. The [Render configuration](render.yaml) uses `/healthz` for health checks.

</details>

## Team

We built LandMarked at SummerHacks 2026 in Toronto.

- [Nishant Shah](https://github.com/nishantshah0) - neighbourhood analytics, dashboard visualizations, live activity page and walking routes
- [Ibrahim Qureshi](https://devpost.com/ibrahimqureshi1223) - map pin design, category icons, photo cards and camera interactions
- [Joshua Zhang](https://devpost.com/jz7567) - Toronto map expansion, geographic heatmap, leaderboards and 3D buildings
