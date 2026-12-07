# Chrome Dino

The T-Rex Runner from Chromium's offline network error page, ported to the
browser as a standalone arcade card.

Upstream:

- https://github.com/chromium/chromium/tree/main/components/neterror/resources/dino_game
- https://github.com/chromium/chromium/blob/main/components/neterror/resources/dino_game/offline.ts

Assets (in `public/games/chrome-dino`):

- `offline-sprite-2x.png` from Chromium's `200-offline-sprite.png`
- `hit.mp3`, `score-reached.mp3`, `button-press.mp3` from Chromium's sounds folder
- `LICENSE.txt` is Chromium's BSD 3-Clause license

Original game and assets © 2014 The Chromium Authors, licensed under BSD
3-Clause. This is an unofficial browser adaptation.

## Port notes

The port keeps the current Chromium physics and visuals: the 600x150 world,
the official sprite sheet and sound effects, run/jump/duck/crash frames, small
and large cacti with grouped obstacles, pterodactyls, speed acceleration,
collision boxes, ground bumps, clouds, the 700-point night-mode inversion and
the Game Over panel with its animated restart button.

The score, high score and game-over panel are drawn inside the canvas, as in
Chrome. The best score is persisted in `localStorage` under
`games:chrome-dino:best`.

Web additions: a focusable canvas, keyboard controls, on-screen Jump and Duck
buttons on small screens, an external Start over button and a screen-reader
status line. The high-score reset gesture, slow-speed toggle, gamepad input,
audio cues for accessibility and the alternative game modes are not ported.
