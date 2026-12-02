# Single-container Pterodactyl / XRNodes deployment

This layout runs **Minecraft, Sultana, and Lavalink inside the same existing Pterodactyl server/container**. It does not create another Pterodactyl server for the bot or Lavalink.

Expected files in the existing Minecraft server's Files tab:

```text
/home/container/
├── server.jar                 # keep your existing Minecraft jar/name
├── server.properties          # keep your existing Minecraft config
├── world/                     # keep your existing world
└── Sultana/
    ├── package.json
    ├── package-lock.json
    ├── .env                   # secrets go here only if not using Startup variables
    ├── src/
    ├── node_modules/
    ├── .runtime/
    │   └── node/              # optional portable Node runtime
    │       └── bin/node
    ├── pterodactyl/
    │   └── start-companions.sh
    └── lavalink/
        ├── Lavalink.jar       # download official Lavalink v4 jar; do not commit it here
        └── application.yml
```

Do not move, rename, overwrite, or delete the existing Minecraft jar, world, plugins, or configuration.

## Before setup: check the existing container

1. In the XRNodes panel, open the existing Minecraft server's **Startup** tab and note the complete current startup command and Minecraft jar filename.
2. Check the Console for `java -version`, `node -v`, and `npm -v` if the console supports commands. The container needs Java 17+ and Node.js 20.10+.
3. If `node` and `npm` are missing, the Java image may not include them. Ask XRNodes support whether this existing server can use an image containing both Java and Node.js, or whether a portable Node.js runtime can run in the server's unprivileged file area. Do not assume the Files tab's Create Directory option installs software.
4. Check available RAM, CPU, disk, and whether the container permits multiple child processes. Minecraft, Lavalink, and the bot all share the same resource limits.

## 1. Put the repository inside the Minecraft server

1. Create a directory named `Sultana` in the existing server's Files tab.
2. Upload the contents of this repository **inside that Sultana directory** (so `package.json` is at `/home/container/Sultana/package.json`, not one folder deeper).
3. Keep the existing Minecraft files in the root untouched.
4. Upload the official Lavalink v4 release jar into `Sultana/lavalink/` and name it `Lavalink.jar`. The jar is not stored in this Git repository.

## 2. Install Node.js and bot dependencies

The bot requires Node.js 20.10 or newer. Java Minecraft images do not necessarily include Node.js.

- If `node -v` and `npm -v` work, use those commands.
- Otherwise, obtain the official Linux x64 Node.js 22 LTS binary archive from nodejs.org, extract it locally, and upload/extract its contents so that `Sultana/.runtime/node/bin/node` and `Sultana/.runtime/node/bin/npm` exist. The startup helper checks this location automatically.
- Do not install system packages with `apt` or use root commands; a normal Pterodactyl user does not have root access.

From the server console, if command execution is available:

```bash
cd /home/container/Sultana
export PATH="/home/container/Sultana/.runtime/node/bin:$PATH"
npm ci --omit=dev
```

If the container already has Node/npm in PATH, use `npm ci --omit=dev` instead. Install dependencies once after uploading or changing `package-lock.json`.

## 3. Configure Lavalink in this same container

1. Put the Lavalink v4 jar at `Sultana/lavalink/Lavalink.jar`.
2. The repository's `lavalink/application.yml` is configured to listen only on `127.0.0.1:2333`. It is not exposed as a public/private separate server.
3. Set the Pterodactyl Startup environment variable `LAVALINK_PASSWORD` to a long random secret. The same variable is inherited by Lavalink and the bot.
4. Set the bot's `LAVALINK_HOST=127.0.0.1`, `LAVALINK_PORT=2333`, and `LAVALINK_SECURE=false`.

Do not use the sample/default Lavalink password. Do not expose port 2333 publicly; loopback is sufficient because both programs share the container.

## 4. Configure Sultana

Set the bot's required environment variables in the existing server's Startup variables, if XRNodes allows custom variables, or in `Sultana/.env`. **`LAVALINK_PASSWORD` must be a Pterodactyl Startup environment variable** so the Lavalink Java process receives it too:

- `DISCORD_TOKEN`
- `CLIENT_ID`
- `GUILD_ID` (if required by your bot configuration)
- `NODE_ENV=production`
- `LOG_LEVEL=info`
- `PORT` = a free local HTTP port, for example `3000`
- `WEB_HOST=127.0.0.1`
- `LAVALINK_HOST=127.0.0.1`
- `LAVALINK_PORT=2333`
- `LAVALINK_PASSWORD` = the same secret as the Lavalink process
- `LAVALINK_SECURE=false`
- `LAVALINK_NAME=Local-Lavalink`
- `AUTO_MIGRATE=true`

Never commit `.env`, Discord tokens, or passwords to GitHub.

### PostgreSQL is still required

Sultana uses PostgreSQL via the `pg` driver. A standard Minecraft server's Pterodactyl database allocation is commonly MySQL/MariaDB and is not a substitute for PostgreSQL.

Use a PostgreSQL 15+ endpoint from a provider that permits remote connections (for example, a managed PostgreSQL service). Configure:

- `POSTGRES_HOST`
- `POSTGRES_PORT` (usually `5432`)
- `POSTGRES_DB`
- `POSTGRES_USER`
- `POSTGRES_PASSWORD`
- `POSTGRES_SSL` (set according to the provider's requirement)

This database does not require another Minecraft/Pterodactyl game server, but it must be a real PostgreSQL service. Do not use `localhost` unless PostgreSQL is actually running inside this same container.

## 5. Start bot and Lavalink alongside Minecraft

The helper `pterodactyl/start-companions.sh` starts Lavalink and Sultana in the background and writes their logs to:

- `Sultana/logs/pterodactyl/lavalink.log`
- `Sultana/logs/pterodactyl/bot.log`

It checks for Java, Node.js, the Lavalink jar, the password, and installed bot dependencies before starting.

**Do not replace your current Minecraft startup command blindly.** Pterodactyl normally runs the configured startup command directly, and its documentation notes that shell operators need an explicit shell wrapper. The final startup command must first run this helper using `bash` (so executable file permissions are not required) and then execute your *exact existing Minecraft Java command* as the foreground process. The exact wrapper depends on the current Startup tab command, jar filename, and XRNodes image. Get those details before changing it.

Conceptually, the wrapper is:

```bash
bash -lc 'cd /home/container/Sultana && bash ./pterodactyl/start-companions.sh; cd /home/container; exec <YOUR-EXISTING-MINECRAFT-STARTUP-COMMAND>'
```

Replace the placeholder with the full current Minecraft Java command exactly as shown in Startup. Do not paste the placeholder literally. If XRNodes does not permit a shell wrapper or multiple child processes, ask support before proceeding.

When the Pterodactyl container stops, Docker stops the processes in that container. The helper does not change your Minecraft jar, world, or plugins.

## 6. First test

1. Back up the existing Minecraft server before changing its Startup command.
2. Confirm Node.js, Java, Lavalink jar, bot dependencies, Discord variables, and PostgreSQL connection are ready.
3. Only then add the helper call to the existing startup command, preserving the Minecraft command.
4. Start the server and inspect `Sultana/logs/pterodactyl/lavalink.log` and `bot.log`.
5. Confirm the Minecraft console reaches its normal `Done` message, the bot logs in, PostgreSQL connects, and the Lavalink node connects.

If Minecraft fails to start, restore the original Startup command. Do not delete the Sultana folder or Minecraft files while troubleshooting.

## Troubleshooting

- **node: command not found:** use the portable Node runtime at `Sultana/.runtime/node/bin/` or ask XRNodes about a Java+Node image.
- **Lavalink jar missing:** verify exact path and filename: `Sultana/lavalink/Lavalink.jar`.
- **Lavalink auth failed:** ensure the inherited `LAVALINK_PASSWORD` is set and identical for both processes.
- **Bot cannot reach Lavalink:** with both processes in this same container, use `127.0.0.1:2333`; check Lavalink's log for bind/startup errors.
- **Database connection failed:** use a PostgreSQL 15+ endpoint, not a MySQL/MariaDB database.
- **Out of memory / lag:** all three processes share the same RAM and CPU limits. Lavalink and Node use memory in addition to Minecraft's Java heap.
- **Minecraft startup breaks:** restore the original Startup command; do not guess the jar filename or replace the command with an example.

Never send your Discord token, database password, or Lavalink password in screenshots or chat. Enter secrets only in private Pterodactyl variables or the untracked `.env` file.
