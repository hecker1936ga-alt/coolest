# Minecraft Client Dashboard

A Node.js web dashboard and automated Minecraft client manager built with Express and Mineflayer.

## Features

- **Web Control Panel**: Configure server address, port, account details, movement options, and modules directly in the browser.
- **Live Status Monitoring**: View connection state, coordinates, uptime, and recent notices via `/` and `/health`.
- **Configurable Modules**: Optional auto-auth, movement helpers, combat, bed interaction, chat responses, and Discord webhook notifications.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Update `settings.json` or configure settings from the web dashboard after starting.
3. Start the server:
   ```bash
   npm start
   ```

## Environment Variables

- `PORT` — HTTP port for the web dashboard (defaults to `3000`).
