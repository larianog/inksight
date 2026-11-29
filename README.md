# InkSight

InkSight is a mobile-first tattoo archive built with React Native and Expo. Browse and search tattoo photos, filter by their extracted details, inspect artist and artwork metadata, and add photos for Gemini-powered tagging.

The Expo app runs on iOS and Android. Its Express API stores images, talks to PostgreSQL, and calls Gemini when photos are uploaded.

<img width="1691" height="943" alt="image" src="https://github.com/user-attachments/assets/3423f182-2c6a-4942-aa5f-f988884b6d4d" />

## Requirements

- Node.js 22.13 or newer and npm
- A PostgreSQL server, running locally or reachable over the network
- Expo Go on a phone, or an iOS Simulator / Android emulator
- A Gemini API key to use AI tagging when uploading photos

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create your environment file:

   ```bash
   cp .env.example .env
   ```

3. Edit `.env` and set your PostgreSQL connection and Gemini key. The default database settings expect a local PostgreSQL server, a `postgres` user, and a database named `inksight_db`. Create that database if needed:

   ```bash
   createdb inksight_db
   ```

   The API creates the `Photos` table when it starts. If your PostgreSQL setup uses a password, enter it as `DB_PASSWORD`. You can use `DATABASE_URL` instead of the individual `DB_*` values.

4. Set `EXPO_PUBLIC_API_URL` to the address the phone or simulator uses to reach the computer running the API:

   | Where the app runs | Example value |
   | --- | --- |
   | iOS Simulator | `http://localhost:3000` |
   | Android emulator | `http://10.0.2.2:3000` |
   | Physical phone on the same Wi-Fi | `http://YOUR_COMPUTER_LAN_IP:3000` |

   For example, use `http://192.168.1.20:3000` for a computer with LAN address `192.168.1.20`. The phone and computer need to be on the same network. Restart Expo after changing this value.

## Run in development

Open two terminal windows in the project directory.

**Terminal 1 — start the API:**

```bash
npm run dev:api
```

The API connects to PostgreSQL and listens on port `3000` by default.

**Terminal 2 — start Expo:**

```bash
npm run dev
```

Scan the QR code with Expo Go. You can also press `a` to open an Android emulator or `i` to open an iOS Simulator (macOS required). The API address must be reachable from that device.

To launch both processes together, run `npm run dev:all` after configuring `.env`.

## Useful commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Expo development server |
| `npm run dev:api` | Start the Express API and connect to PostgreSQL |
| `npm run dev:all` | Start Expo and the API together |
| `npm run android` | Start Expo and open Android |
| `npm run ios` | Start Expo and open iOS Simulator |
| `npm run web` | Start the Expo web preview |
| `npm run lint` | Type-check the Expo app |
| `npm run build` | Export Android and iOS JavaScript bundles |

## Uploading photos

Choose up to 20 images from the device photo library. Each image is uploaded to the API, tagged by Gemini, and saved with its metadata in PostgreSQL. Set `GEMINI_API_KEY` in `.env` before uploading. The API accepts JPG, PNG, and WebP images up to 25 MB each.

Uploaded image files are stored in `data/blobs/`. PostgreSQL stores each image's path and extracted tags.

## Configuration

See `.env.example` for the full list of settings:

- `EXPO_PUBLIC_API_URL` — API base URL embedded in the Expo app
- `GEMINI_API_KEY` — Gemini key for AI tag extraction
- `PORT` — API port (default `3000`)
- `CORS_ORIGINS` — allowed browser origins for the API (add the Expo preview origin if using a LAN IP or tunnel)
- `DATABASE_URL` or `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_SSL` — PostgreSQL connection

## Tech stack

- React Native, Expo, TypeScript, Expo ImagePicker
- Node.js and Express API
- PostgreSQL
- Google Gemini via `@google/genai`
