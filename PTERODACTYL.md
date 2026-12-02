# Pterodactyl / XRNodes deployment

This guide runs Sultana, PostgreSQL, and Lavalink as separate Pterodactyl services. It does not require changing or stopping an existing Minecraft server. Keep every service on its own allocated port; do not reuse the Minecraft server's allocation.

## 1. Create the bot server

1. In the XRNodes panel, create a new server using the Node.js egg.
2. Choose Node.js 20.10+ (Node 22 LTS is also suitable).
3. Allocate a free TCP port for the bot's HTTP health/API server (for example, 3000). Do not use the Minecraft port.
4. Upload/clone this repository into the bot server.
5. Install dependencies from the server console:
   `npm ci --omit=dev`
6. Set the startup command to:
   `npm start`

## 2. Arrange PostgreSQL (important)

Sultana uses the Node `pg` driver and requires **PostgreSQL 15+**. The standard Pterodactyl **Databases** tab commonly provisions MySQL/MariaDB, which is **not compatible** with this bot. Do not enter a MySQL database in the PostgreSQL variables.

Choose one PostgreSQL option:

- Ask XRNodes support whether they provide PostgreSQL 15+ and a host/port reachable from your bot server; or
- Use a managed PostgreSQL provider; or
- Ask XRNodes whether they allow a separate PostgreSQL server/container with a dedicated allocated TCP port.

Once you have PostgreSQL connection details, add these in the bot server's **Startup** variables:

- `POSTGRES_HOST` = PostgreSQL host/IP supplied by the provider
- `POSTGRES_PORT` = PostgreSQL port (usually 5432)
- `POSTGRES_DB` = database name
- `POSTGRES_USER` = database username
- `POSTGRES_PASSWORD` = database password
- `POSTGRES_SSL` = `false` for private/plain TCP connections, or `true` only if the provider requires TLS
- `AUTO_MIGRATE` = `true`

Alternatively set `POSTGRES_URL` to the provider's complete PostgreSQL connection URI. Do not set both styles with conflicting values. Do not use `localhost` for a separately hosted database. If the provider uses a URI, URL-encode special characters in its username/password as required by the provider.

## 3. Create a separate Lavalink server

1. Create another Pterodactyl server using a Java egg/image. Use Java 17+ (Java 21 is a good choice).
2. Allocate a free TCP port for Lavalink (normally 2333). This must be different from the Minecraft and bot allocations.
3. Obtain the official Lavalink v4 `Lavalink.jar` release and upload it to this server.
4. Upload this repository's `lavalink/application.yml` as the Lavalink configuration file in the Lavalink server's root directory.
5. In the Lavalink server's Startup variables, set `LAVALINK_PASSWORD` to a long random password you create. Keep it private.
6. Set the Lavalink startup command to the Java egg's normal jar command, using the uploaded filename, for example:
   `java -Xms128M -Xmx1G -jar Lavalink.jar`
7. Start Lavalink and confirm its console says the server is listening on the allocated port.

The bot and Lavalink are separate containers: **do not set the bot's LAVALINK_HOST to localhost**. Use the Lavalink allocation's reachable address/IP and allocated port. If XRNodes provides private container-to-container networking, prefer the private address; otherwise use the node address and allocated port. Ask support if containers on the same node cannot reach each other through allocations.

## 4. Configure the bot's Startup variables

Set these in the bot server's Startup tab:

- `DISCORD_TOKEN` = your Discord bot token
- `CLIENT_ID` = Discord application ID
- `GUILD_ID` = your Discord server ID (kept for setup compatibility)
- `NODE_ENV` = `production`
- `LOG_LEVEL` = `info`
- `PORT` = the bot server's allocated HTTP port
- `WEB_HOST` = `0.0.0.0`
- `POSTGRES_HOST`, `POSTGRES_PORT`, `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` = values from step 2
- `POSTGRES_SSL` = `false`, unless XRNodes explicitly requires SSL
- `AUTO_MIGRATE` = `true`
- `LAVALINK_HOST` = reachable address/IP of the Lavalink allocation (not localhost)
- `LAVALINK_PORT` = Lavalink's allocated port
- `LAVALINK_PASSWORD` = exactly the same password configured for Lavalink
- `LAVALINK_SECURE` = `false` for a normal TCP allocation; use `true` only if TLS is actually configured
- `LAVALINK_NAME` = `XRNodes-Lavalink`

Do not set `LAVALINK_NODES_FILE` or `LAVALINK_NODES` when using the single self-hosted Lavalink server. The code now gives explicit `LAVALINK_HOST` settings priority over the sample node file.

## 5. Discord configuration and first boot

1. In the Discord Developer Portal, enable **Server Members Intent** and **Message Content Intent** if you use features that need them.
2. Invite the bot with the permissions it needs, including Connect and Speak for music.
3. Start PostgreSQL (if it is a separate service), then Lavalink, then the bot.
4. On first boot, Sultana runs its database migrations when `AUTO_MIGRATE=true`.
5. Check the bot console for a successful PostgreSQL connection, Discord login, and a Lavalink node connection.
6. Check the bot's HTTP health endpoint at `http://<bot-allocation-address>:<bot-port>/health` if the allocation is reachable from your browser.

## Troubleshooting

- **Music says no Lavalink nodes are connected:** confirm the Lavalink server is running, bot's `LAVALINK_HOST` is not localhost, port is correct, password matches exactly, and both allocations are reachable.
- **Lavalink authentication failed:** the `LAVALINK_PASSWORD` value in both servers must match exactly.
- **Connection refused / timeout:** check the Lavalink allocation, server firewall, and whether XRNodes allows server-to-server traffic on that allocation.
- **Database connection refused:** use the exact database hostname from the panel; localhost only works if PostgreSQL runs in the same container.
- **Port already in use:** allocate a different free port. Do not alter the existing Minecraft server allocation.
- **No PostgreSQL option:** ask XRNodes support for PostgreSQL 15+ service access before starting the bot; persistent database storage is required.

Never put bot tokens, database passwords, or Lavalink passwords in GitHub files or screenshots. Enter them only in the relevant Pterodactyl Startup variables.
