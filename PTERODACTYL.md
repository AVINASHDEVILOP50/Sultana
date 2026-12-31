# KKQ — Standalone Pterodactyl deployment (Node.js 25)

This guide is for a **dedicated Node.js Pterodactyl server for KKQ**. It does not run inside or modify the Minecraft server. Do not use the old same-container Minecraft/Lavalink procedure.

## 1. Upload the repository

1. Download this repository branch as a ZIP from GitHub and extract it.
2. Upload the repository contents to the root of the new Pterodactyl server (the folder where `package.json` will appear).
3. Confirm that `package.json`, `package-lock.json`, `src/`, and `scripts/` are directly in the server root.
4. Do not upload `.env` with real secrets or any local `node_modules` folder.

## 2. Startup settings

- Select the Node.js 25 egg/image available from your host.
- Set the main file to `src/app.js` if the egg asks for one.
- If the egg allows a custom startup command, use `npm start`.
- Install dependencies with `npm ci --omit=dev` once after upload (or let the egg install from the lockfile if its startup template does this).
- Start the server and inspect Console for errors.

The project declares Node.js `>=20.10.0`, so Node.js 25 meets its declared engine range. Node.js 25 is end-of-life, however; use a supported LTS egg when the host adds one.

## 3. Required Pterodactyl variables

Create these in Startup → Variables. Keep every secret private.

| Variable | Value |
| --- | --- |
| `DISCORD_TOKEN` | Bot token from Discord Developer Portal |
| `CLIENT_ID` | Discord application/client ID |
| `NODE_ENV` | `production` |
| `LOG_LEVEL` | `info` |
| `PORT` | `3000` or the allocated port if the panel requires one |
| `WEB_HOST` | `0.0.0.0` |
| `AUTO_MIGRATE` | `true` |
| `POSTGRES_HOST` | PostgreSQL host |
| `POSTGRES_PORT` | Usually `5432` |
| `POSTGRES_DB` | Database name |
| `POSTGRES_USER` | Database username |
| `POSTGRES_PASSWORD` | Database password |
| `POSTGRES_SSL` | `true` if required by the provider; otherwise `false` |

You can use `POSTGRES_URL` instead of the five PostgreSQL host/user/password fields. If using the URL, set `POSTGRES_SSL` to match your provider's connection requirements.

**Database:** PostgreSQL 15+ is required for persistent data. A normal Pterodactyl MySQL/MariaDB allocation is not compatible. Do not set the host to `localhost` unless PostgreSQL is actually running in this same container.

Optional:
- `GUILD_ID` is not required for global slash-command registration.
- `OWNER_IDS` is a comma-separated list of Discord user IDs that should have owner access.
- `TMDB_API_KEY` and `SENTRY_DSN` are optional integrations.

## 4. Music / Lavalink

The bot uses Lavalink v4 through Riffy. The dedicated Node.js server does not automatically include Java or Lavalink. **Do not set `LAVALINK_HOST=127.0.0.1`** unless Lavalink is running inside this exact same container.

For music, arrange a separate Lavalink v4 service (a compatible external host or another Pterodactyl server with a Java 17+ egg), then set:

- `LAVALINK_HOST` = hostname/IP reachable from the KKQ server
- `LAVALINK_PORT` = Lavalink port, usually `2333`
- `LAVALINK_PASSWORD` = exact password configured on the Lavalink service
- `LAVALINK_SECURE` = `true` only when connecting over TLS
- `LAVALINK_NAME` = `KKQ-Music`

Keep Lavalink's password private. Do not expose the Lavalink port publicly without firewall/authentication protections. If no Lavalink service is ready yet, leave `LAVALINK_HOST` empty; the bot can start, but music commands will not work until a node is configured.

## 5. Discord Developer Portal

Enable the privileged Gateway Intents required by the bot:
- Server Members Intent
- Message Content Intent

The bot also uses Guilds, Guild Messages, Message Reactions, Direct Messages, Voice States, and Guild Bans intents. Invite it with the permissions required by the commands you intend to use, including Manage Roles, Manage Channels, Manage Messages, Kick/Ban Members, Moderate Members, View Channels, Send Messages, Embed Links, Attach Files, Read Message History, and Connect.

## 6. First boot and checks

1. Save the variables and start the server.
2. Check the console for a successful Discord login and PostgreSQL initialization.
3. Confirm the bot appears online in Discord.
4. Test a basic command such as `/ping`.
5. Test music only after the Lavalink node is reachable.
6. Check `/health` and `/ready` on the configured HTTP port if the host exposes it. `/ready` should report ready only after Discord and PostgreSQL are healthy.

## Troubleshooting

- **Missing token/client ID:** set `DISCORD_TOKEN` and `CLIENT_ID` in Startup variables.
- **PostgreSQL connection refused/authentication failed:** verify provider hostname, port, database, username, password, SSL setting, and remote-access allowlist.
- **Bot starts in degraded/in-memory mode:** fix PostgreSQL before relying on data; in-memory data is lost when the process restarts.
- **No Lavalink nodes configured:** configure the external Lavalink variables above. Music will remain unavailable until then.
- **Slash commands missing:** confirm `CLIENT_ID`, bot invite scopes `bot` and `applications.commands`, and check startup logs for command registration errors.
- **Node version warning:** Node 25 is EOL. Move to a supported LTS egg when available.

Never paste Discord tokens, database passwords, or Lavalink passwords into chat or screenshots.
