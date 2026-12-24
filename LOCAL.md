# Running locally

Rabisco! runs on one computer and the players join from their phones on the **same Wi-Fi network**.
Internet is only needed once, to install the dependencies or build the Docker image.

| Port | Service |
| ---- | ------- |
| 3000 | Web app (Next.js) |
| 3001 | Multiplayer server (Socket.IO) |

Phones must reach **both ports** on the host computer.

---

## Option 1: Docker (recommended)

Requirements: Docker with Compose.

The QR code needs the computer's Wi-Fi address (`LAN_IP`). Containers cannot see the host's
network on macOS and Windows, so the address is detected on the host by a script.

### Using the script (macOS and Linux)

From the project root, run:

```bash
./scripts/docker-up.sh
```

The script:

1. Detects the Wi-Fi address of the interface on the default route, skipping virtual interfaces
   (Docker, OrbStack, VPNs).
2. Exports it as `LAN_IP`.
3. Runs `docker compose up -d --build`, which builds the image and starts the game in the background.

Expected output:

```
LAN_IP=192.168.1.9 -> phones join at http://192.168.1.9:3000
 Container rabisco-server Started
 Container rabisco-web Started
```

Then open `http://localhost:3000` on the computer and scan the QR code with the phones.

Useful commands:

```bash
./scripts/docker-up.sh                     # start again, e.g. after switching Wi-Fi or editing words
LAN_IP=192.168.0.20 ./scripts/docker-up.sh # force a specific address
docker compose logs -f                     # follow the logs
docker compose down                        # stop the game
```

Extra arguments are passed to `docker compose up` (e.g. `./scripts/docker-up.sh --force-recreate`).
If you get `permission denied`, run `chmod +x scripts/docker-up.sh` or use `sh scripts/docker-up.sh`.

### Without the script (Windows, or plain Compose)

Set the address in `.env`, which Compose reads automatically:

```bash
cp .env.example .env    # then edit LAN_IP
docker compose up -d --build
```

Find the address with `ipconfig getifaddr en0` (macOS), `hostname -I` (Linux) or `ipconfig` (Windows).
Update `.env` when you switch Wi-Fi networks.

If the room is opened through the LAN address (`http://192.168.1.9:3000`) instead of `localhost`,
the QR code is correct even without `LAN_IP`.

---

## Option 2: Node.js

Requirements: Node.js 20.9+.

```bash
npm install      # first time only
npm run dev      # development mode, with hot reload
```

For game night, use the production build. It is faster on phones:

```bash
npm run build
npm start
```

The terminal prints the addresses:

```
🎨 Rabisco! iniciado com sucesso!

   Local:      http://localhost:3000
   Rede local: http://192.168.1.9:3000
```

---

## How to play

1. On the host computer (ideally connected to the TV), open `http://localhost:3000`.
2. Choose:
   - **Usar esta tela como TV**: the computer only displays the game. The first phone to join becomes the host.
   - **Criar sala**: the computer also plays, as the host.
3. On the phones, scan the QR code, or open the LAN address and type the room code.
4. The host picks the difficulty and taps **Começar partida**.

Players take turns drawing for 60 seconds each. Guesses score 10 / 7 / 5 / 3 by order, and the
drawer gets 8 if anyone guesses. The first player to reach 100 points wins; that turn ends right
away and the podium is shown. The goal is `WINNING_SCORE` in `packages/shared/src/constants.ts`.

Each player can take an optional selfie next to the nickname (or later, in the lobby). It replaces
the emoji avatar and shows up big on the podium for the winner. Photos are resized on the phone to
320×320 and kept only in the server's memory, like everything else. The phone's native camera is
used because the browser camera API requires HTTPS, which the local network does not have.

**Music on the TV**: in the lobby, the host can paste a YouTube video or playlist link under
**Música na TV**. It plays in a loop in a small player in the corner of the TV screen (YouTube does
not allow a hidden player), with pause and volume buttons. Notes:

- It needs internet; the rest of the game does not. Without internet the player says so and the game goes on.
- Some videos (often official music videos) do not allow playback outside YouTube; the player says
  so and the host can pick another link.
- Browsers block audio until someone interacts with the page. If the player shows **Tocar música**,
  tap it once on the TV.
- While the music plays, the players' photos dance on the TV. The browser cannot read the audio of
  a YouTube player, so the dance follows a beat (110 BPM by default): tap the 🥁 button on the
  mini player a few times in rhythm with the song and the photos follow your tempo.

The drawer can reveal letters (**Dar dica**) or skip the turn (**Passar a vez**, two taps). Players
who already guessed keep their points when the drawer skips.

---

## Installing as an app (PWA)

- **iPhone (Safari)**: Share → **Add to Home Screen**. Opens full screen.
- **Android (Chrome)**: menu ⋮ → **Add to Home screen**. Because phones use `http://LAN-IP`, Chrome
  creates a shortcut that opens in the browser. A full PWA install requires HTTPS, which a local
  network without a certificate does not have.
- **Computer**: on `http://localhost:3000` with the production build, Chrome offers **Install app**,
  and the service worker shows a friendly page if the server goes down.

Anyone who closes the browser mid-game and reopens the link sees **"Continuar como…"** and returns
with the same score.

---

## Firewall

- **macOS**: on first run, allow incoming connections for `node` (or Docker). If you denied it:
  System Settings → Network → Firewall → Options → set `node` to "Allow incoming connections".
- **Windows**: accept the Windows Defender prompt for **Private networks**, or as administrator:
  ```powershell
  netsh advfirewall firewall add rule name="Rabisco" dir=in action=allow protocol=TCP localport=3000,3001 profile=private
  ```
  Make sure the Wi-Fi is set as a **Private** network, not Public.
- **Linux (ufw)**: `sudo ufw allow 3000:3001/tcp`

---

## Troubleshooting

- **Phone does not open the page**: check it is on the same Wi-Fi (not mobile data) and uses the LAN
  address. Guest networks or networks with "client isolation" block devices from reaching each other.
- **Page opens but stays on "Reconectando…"**: port 3001 is blocked by the firewall.
- **Switched Wi-Fi networks**: the computer's IP changes. Restart the game (`./scripts/docker-up.sh` detects
  the new address) and use the new IP.
- **Several IPs in the terminal**: use the one starting with `192.168.` or `10.`. The others are
  usually VPN, Docker or virtual machine interfaces.
- **Port in use**: `SERVER_PORT=4001 npm run dev` changes the server port. In that case also set
  `NEXT_PUBLIC_SERVER_PORT=4001`.

---

## Adding words

Words live in `apps/server/words/`, one JSON file per category. Edit a file or create a new one
(`minha-categoria.json`) and restart the server (with Docker, run `./scripts/docker-up.sh` again to rebuild):

```json
{
  "category": "Família",
  "words": [
    { "word": "Tia Bia dançando", "difficulty": "facil" },
    { "word": "churrasco do vovô", "difficulty": "medio" }
  ]
}
```

Difficulties: `facil`, `medio`, `dificil`. Duplicate words (ignoring accents) are discarded.

---

## Project structure

```
apps/
  server/   Socket.IO server: rooms, turns, scoring, words (in-memory state)
  web/      Next.js (App Router) + Tailwind: phone and TV screens
packages/
  shared/   Types, event contracts and Zod schemas used by both sides
scripts/
  docker-up.sh    Detects the LAN address and starts Docker Compose
```

The server is the source of truth: it picks the drawer and the word, controls the timer, validates
guesses and computes points. The secret word only reaches the drawer's phone until the turn ends.
Drawings travel as normalized points, not images, and anyone who joins or reconnects mid-turn
receives the full drawing.

---

## Tests

```bash
npm test           # room rules, words, scoring and a full match with real Socket.IO clients
npm run typecheck
```
