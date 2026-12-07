# Browser games

Small, dependency-free browser games. Most are ported from
[Morphe Manager](https://github.com/MorpheApp/morphe-manager); Chrome Dino is
ported from [Chromium](https://github.com/chromium/chromium). Served at
[/games](../pages/games/index.astro).

## Layout

```
src/games/
  registry.ts            # every upstream game, its metadata and port status
  shared/
    GameShell.astro      # HUD, field frame, overlays, pause / restart row
    ui.ts                # GameUi: score, record, overlays, lifecycle
    score.ts             # GameScore from MiniGameConfig.kt
    round.ts             # started / over / paused flags
    haptics.ts           # Vibration API versions of the app's haptics
  <slug>/
    <Game>.astro         # board markup and the mount call
    <game>.ts            # framework-free game logic and rendering
```

`registry.ts` drives the picker, the per-game info panel and the credits.

## Shared shell

`GameShell.astro` renders the parts every game shares: Score / Best / optional
stat tiles, the rounded field, the start prompt, the Game Over / Paused panels,
and the Pause / Start over buttons. It takes:

| Prop                                | Purpose                                                            |
| ----------------------------------- | ------------------------------------------------------------------ |
| `slug`                              | Storage key and the `[data-game-slug]` mount selector              |
| `accent`                            | The game's own colour; tints the Best tile at 18% and its label    |
| `aspectRatio`                       | Width / height of the field (default `1`; Blocks is `11 / 18`)     |
| `boardLabel`                        | Accessible name for the focusable field                            |
| `hint`                              | Keyboard / gesture hint under the field                            |
| `startText`                         | Text of the start pill; `null` for games that start on first input |
| `startTextColor`, `startBackground` | The upstream prompt colours                                        |
| `showPause`                         | Render the Pause button (turn-based games have no pause)           |
| `stats`                             | Extra tiles, e.g. `[{ label: 'Level' }, { label: 'Lines' }]`       |
| `background`                        | Field background colour                                            |

The `board` slot fills the field; give it `h-full w-full`. The `controls` slot
is for game-specific controls such as Snake's D-pad.

## GameUi

Each game creates one `GameUi` from its root, then owns its board and loop:

```ts
const ui = new GameUi(root, {
	slug: 'flappy',
	showPause: true,
	startText: 'Tap to fly',
	onStartPrompt: () => tap(), // act like the game's tap, not just a flag
	onRestart: () => restart(), // reset board, ui.score.reset(), ui.round.reset()
})
```

`GameUi` owns:

- `ui.score`: `value`, `high`, `best`, `isNewRecord`, `commit()`, `reset()`
- `ui.round`: `isStarted`, `isGameOver`, `isPaused`, `isPlaying`
- `ui.update(stats?)`: score, Best highlight, stat values, overlay, buttons
- `ui.endRound()`: commits the record, sets game over, fires the double buzz
- `ui.pause()` / `ui.resume()`: the shared Pause / Continue actions
- `ui.focus()` / `ui.frame`: focusable field and where input listeners go
- `ui.announce(text)`: screen-reader status line
- `ui.commitAndPause()`: the app's `pauseActiveGame` on tab hide / switching

The shell handles `visibilitychange`, `pagehide` and the `game:deactivate`
event (fired by the picker when another game is selected): it commits the
record and pauses the round.

## Adding a game

1. Read the upstream `.kt` file in the MorpheApp repository.
2. Create `src/games/<slug>/<Game>.astro` using `GameShell`, and
   `<slug>.ts` using `GameUi`. Copy `snake/` or `2048/` as a template.
3. Keep the mechanics, constants and palette from the Kotlin source. Use
   `ui.score.value`, `ui.round`, `ui.update(...)` and `ui.endRound()` instead
   of re-implementing the HUD.
4. Mount from the component script with
   `document.querySelectorAll('[data-game-slug="<slug>"]')`.
5. Add the game to `registry.ts` and to the picker page.

Canvas games must size by device pixel ratio and redraw from a
`ResizeObserver`; DOM games should recompute their cell/font sizes on resize.

## Parity with the app

The Morphe ports follow the Kotlin state machines closely: single pending
turns in Snake, `GameScore` commit rules, the same speed curves, palettes,
start prompts and Game Over / Paused overlays. Chrome Dino follows Chromium's
current `offline.ts`: the 600x150 world, official sprites and sounds, the same
physics, collision boxes, obstacle gaps, night-mode trigger and game-over
panel. The web-only additions are keyboard and touch controls,
`localStorage` instead of platform preferences, `requestAnimationFrame`
instead of platform timing, and the Vibration API in place of platform haptics.

## Credit and licensing

The Morphe games and their Kotlin sources are © 2026 Morphe and the MorpheApp
contributors, licensed under
[GPL-3.0](https://github.com/MorpheApp/morphe-manager/blob/main/LICENSE).

Chrome Dino and its sprite sheet and sounds are © 2014 The Chromium Authors,
licensed under
[BSD-3-Clause](https://github.com/chromium/chromium/blob/main/LICENSE). The
local asset license is in `public/games/chrome-dino/LICENSE.txt`.

Each port is an unofficial adaptation; the rest of this site remains MIT.
