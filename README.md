<p align="center">
  <img src="./docs/banner.png" alt="Rabisco! — drawing and guessing game" />
</p>

# Rabisco!
Rabisco! is a multiplayer drawing and guessing game built to play with family on the local Wi-Fi network.

One computer hosts the game (ideally plugged into the TV) and everyone plays from their phone's browser. No sign-up, no internet, no database: everything runs on the local network and lives in memory.

---

## Features

- Rooms with a short code and a QR code to join
- Up to 10 players, with nicknames and avatars
- Real-time drawing synced to every phone (pencil, eraser, colors, sizes)
- Server-controlled 60-second turns; the secret word only reaches the drawer
- Guess validation that requires accents but ignores case and spaces; near misses on accents are hinted only to the guesser
- Points by order of correct guesses (10 / 7 / 5 / 3, drawer gets 8); first to 100 wins
- Letter hints and the option to skip your turn while drawing
- Optional selfie for each player, shown big on the podium when they win
- TV mode with a large canvas, scoreboard and guesses
- Background music on the TV from a YouTube video or playlist (needs internet), with player photos dancing to the beat
- Reconnection that keeps your score if a phone drops or reloads
- 215 PT-BR words in 10 categories, with difficulty levels
- Installable as a PWA

---

## Tech Stack

<p>
  <img src="https://skillicons.dev/icons?i=ts,nextjs,react,tailwind,nodejs,docker" />
</p>

---

## Documentation

- Running locally → [LOCAL.md](./LOCAL.md)

---

## Author

[Douglas Vinicius Caldas Bonin](https://github.com/dviniciusbonin)
