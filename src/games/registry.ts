export type GameIconName =
	| 'snake'
	| 'grid'
	| 'air'
	| 'run'
	| 'trex'
	| 'blocks'
	| 'bricks'
	| 'flag'
	| 'pairs'

export interface GameControl {
	label: string
	value: string
}

export interface GameCredit {
	author: string
	authorUrl: string
	license: string
	licenseUrl: string
	repoLabel: string
	repoUrl: string
	sourceLabel: string
	sourceUrl: string
}

export interface GameEntry {
	slug: string
	title: string
	subtitle: string
	accent: string
	aspectRatio: number
	icon: GameIconName
	about: string
	controls: GameControl[]
	hint: string
	boardLabel: string
	showPause: boolean
	startText: string | null
	startTextColor?: string
	startBackground?: string
	background: string
	stats?: { label: string; of?: number }[]
	credit: GameCredit
}

const morpheRepository = 'https://github.com/MorpheApp/morphe-manager'
const morpheGames =
	'https://github.com/MorpheApp/morphe-manager/tree/main/app/src/main/java/app/morphe/manager/ui/screen/games'

const morpheCredit = (file: string): GameCredit => ({
	author: 'Morphe (MorpheApp)',
	authorUrl: 'https://github.com/MorpheApp',
	license: 'GPL-3.0',
	licenseUrl: `${morpheRepository}/blob/main/LICENSE`,
	repoLabel: 'Morphe Manager on GitHub',
	repoUrl: morpheRepository,
	sourceLabel: `${file} source`,
	sourceUrl: `${morpheGames}/${file}`,
})

const chromiumCredit: GameCredit = {
	author: 'The Chromium Authors',
	authorUrl: 'https://github.com/chromium/chromium',
	license: 'BSD-3-Clause',
	licenseUrl: 'https://github.com/chromium/chromium/blob/main/LICENSE',
	repoLabel: 'Chromium on GitHub',
	repoUrl: 'https://github.com/chromium/chromium',
	sourceLabel: 'offline.ts source',
	sourceUrl:
		'https://github.com/chromium/chromium/blob/main/components/neterror/resources/dino_game/offline.ts',
}

/**
 * Every game in the arcade, in picker order. Snake is first because it is the
 * default game on /games; the Morphe games follow the order of the MiniGame
 * enum in the Android app, and Chrome Dino sits next to the other dino.
 */
export const games: GameEntry[] = [
	{
		slug: 'snake',
		title: 'Snake',
		subtitle: "Eat food, don't hit yourself",
		accent: '#00afae',
		aspectRatio: 1,
		icon: 'snake',
		about:
			'A faithful browser port of the original Kotlin game: same 20×20 grid, single pending turn, wall and self collisions, and the step delay that tightens by 5ms with every point until it bottoms out at 80ms. Records are committed on game over, restart or when you leave the page, and the best score is kept in this browser.',
		controls: [
			{ label: 'Steer', value: 'Arrows / WASD' },
			{ label: 'Pause', value: 'Space / P' },
			{ label: 'Restart', value: 'R' },
			{ label: 'Mobile', value: 'Swipe or D-pad' },
		],
		hint: 'Arrows / WASD · swipe · Space pauses · R restarts',
		boardLabel: 'Snake game. Use the arrow keys or WASD to steer.',
		showPause: true,
		startText: 'Swipe to start',
		background: '#0b1a2e',
		credit: morpheCredit('SnakeGame.kt'),
	},
	{
		slug: '2048',
		title: '2048',
		subtitle: 'Slide tiles to merge',
		accent: '#f59563',
		aspectRatio: 1,
		icon: 'grid',
		about:
			'The classic slide-and-merge board: every move drops a new 2 (90%) or 4 (10%) tile, equal neighbours merge once and add their value to the score. Reaching 2048 wins the board, but the run keeps going until no move is left.',
		controls: [
			{ label: 'Move', value: 'Arrows / WASD' },
			{ label: 'Restart', value: 'R' },
			{ label: 'Mobile', value: 'Swipe the board' },
		],
		hint: 'Arrows / WASD · swipe · R restarts',
		boardLabel: '2048 board. Use the arrow keys or swipe to move the tiles.',
		showPause: false,
		startText: null,
		background: '#bbada0',
		credit: morpheCredit('Game2048.kt'),
	},
	{
		slug: 'flappy',
		title: 'Flappy',
		subtitle: 'Tap to fly through pipes',
		accent: '#73c02a',
		aspectRatio: 1,
		icon: 'air',
		about:
			'Gravity, a fixed bird and pipes with a 30% gap. Pipes speed up as the run goes on and every pipe passed is a point. The first tap starts the round and gives the first upward impulse, exactly like the app.',
		controls: [
			{ label: 'Flap', value: 'Tap / Space / ↑' },
			{ label: 'Pause', value: 'P' },
			{ label: 'Restart', value: 'R' },
		],
		hint: 'Tap / Space / ↑ to flap · P pauses · R restarts',
		boardLabel: 'Flappy game. Tap or press Space to fly through the pipes.',
		showPause: true,
		startText: 'Tap to fly',
		startBackground: 'rgba(0, 0, 0, 0.28)',
		background: '#70c5ce',
		credit: morpheCredit('FlappyGame.kt'),
	},
	{
		slug: 'dino',
		title: 'Dino',
		subtitle: 'Tap to jump over cacti',
		accent: '#c8b060',
		aspectRatio: 1,
		icon: 'run',
		about:
			'A distance run: the score is distance × 100, speed climbs from 0.35 to 0.8 canvas-widths per second, and cacti arrive faster as the run goes on. Clouds and seagulls are decorative; only cacti end the run. Every 100 points buzzes as a milestone.',
		controls: [
			{ label: 'Jump', value: 'Tap / Space / ↑' },
			{ label: 'Pause', value: 'P' },
			{ label: 'Restart', value: 'R' },
		],
		hint: 'Tap / Space / ↑ to jump · P pauses · R restarts',
		boardLabel: 'Dino game. Tap or press Space to jump over the cacti.',
		showPause: true,
		startText: 'Tap to run',
		startTextColor: 'rgba(245, 240, 232, 0.9)',
		startBackground: 'rgba(66, 66, 66, 0.22)',
		background: '#f5f0e8',
		credit: morpheCredit('DinoGame.kt'),
	},
	{
		slug: 'chrome-dino',
		title: 'Chrome Dino',
		subtitle: 'The offline T-Rex runner',
		accent: '#8ab4f8',
		aspectRatio: 4,
		icon: 'trex',
		about:
			'The current Chromium T-Rex Runner, with the official sprite sheet and sounds. Jump over cacti, duck under pterodactyls, survive the speed ramp, and watch the world invert every 700 points. The high score is saved in this browser.',
		controls: [
			{ label: 'Jump', value: 'Space / ↑ / tap' },
			{ label: 'Duck', value: '↓ / hold button' },
			{ label: 'Restart', value: 'Enter / click' },
		],
		hint: 'Space / ↑ jump · ↓ duck · Enter restarts',
		boardLabel:
			'Chrome Dino. Press Space or Up to jump, Down to duck, Enter to restart.',
		showPause: false,
		startText: null,
		background: '#f7f7f7',
		credit: chromiumCredit,
	},
	{
		slug: 'blocks',
		title: 'Blocks',
		subtitle: 'Fit the shapes, clear lines',
		accent: '#7e57c2',
		aspectRatio: 11 / 18,
		icon: 'blocks',
		about:
			'An 11×18 falling-block board with the app’s seven tetrominoes. Line clears score 100 / 300 / 500 / 800 × level, every 10 lines raises the level and shortens the gravity tick from 550ms down to 110ms.',
		controls: [
			{ label: 'Move', value: '← → / A D' },
			{ label: 'Rotate', value: '↑ / W / X' },
			{ label: 'Soft drop', value: '↓ / S' },
			{ label: 'Hard drop', value: 'Space' },
			{ label: 'Pause', value: 'P' },
			{ label: 'Restart', value: 'R' },
		],
		hint: '← → move · ↑ rotate · ↓ soft drop · Space hard drop · P pauses',
		boardLabel: 'Blocks game. Tap to rotate, drag to move, swipe down to drop.',
		showPause: true,
		startText: 'Tap to rotate, swipe to move, swipe down to drop',
		startBackground: 'rgba(0, 0, 0, 0.45)',
		background: '#11131c',
		stats: [{ label: 'Level' }, { label: 'Lines' }],
		credit: morpheCredit('BlocksGame.kt'),
	},
	{
		slug: 'bricks',
		title: 'Bricks',
		subtitle: 'Bounce the ball, clear the wall',
		accent: '#ef5350',
		aspectRatio: 1,
		icon: 'bricks',
		about:
			'Five rows of bricks, three lives and a paddle. Each brick is 10 points; clearing a wave pays 50 and speeds the ball up by 0.05 up to 1.05. The bounce angle follows where the ball lands on the paddle.',
		controls: [
			{ label: 'Aim', value: 'Drag / ← →' },
			{ label: 'Launch', value: 'Tap / Space / ↑' },
			{ label: 'Pause', value: 'P' },
			{ label: 'Restart', value: 'R' },
		],
		hint: 'Drag / ← → to aim · Space launches · P pauses',
		boardLabel:
			'Bricks game. Drag or use the arrow keys to aim, then tap to launch.',
		showPause: true,
		startText: 'Drag to aim, tap to launch',
		startBackground: 'rgba(0, 0, 0, 0.45)',
		background: '#101828',
		stats: [{ label: 'Lives', of: 3 }],
		credit: morpheCredit('BricksGame.kt'),
	},
	{
		slug: 'miner',
		title: 'Miner',
		subtitle: 'Tap to open, hold to flag',
		accent: '#64b5f6',
		aspectRatio: 1,
		icon: 'flag',
		about:
			'A 9×9 minefield where the first cell is always safe. Every opened cell is 5 points, clearing a field pays 50 and seeds the next one with one more mine (10 → 18). Flags are unlimited; the stat shows how many you placed.',
		controls: [
			{ label: 'Open', value: 'Click / tap' },
			{ label: 'Flag', value: 'Right-click / hold' },
			{ label: 'Restart', value: 'R' },
		],
		hint: 'Click to open · right-click or hold to flag · R restarts',
		boardLabel:
			'Miner game. Click a cell to open it, or right-click / hold to place a flag.',
		showPause: false,
		startText: null,
		background: '#1a1d29',
		stats: [{ label: 'Flags', of: 10 }],
		credit: morpheCredit('MinerGame.kt'),
	},
	{
		slug: 'pairs',
		title: 'Pairs',
		subtitle: 'Flip cards, find the match',
		accent: '#1e5aa8',
		aspectRatio: 1,
		icon: 'pairs',
		about:
			'A 4×4 memory board with eight symbols. A match is 20 points and wins back a strike; a mismatch costs one. Eight strikes, and every cleared board pays 50 before dealing a fresh one.',
		controls: [
			{ label: 'Flip', value: 'Click / tap' },
			{ label: 'Restart', value: 'R' },
		],
		hint: 'Tap cards to flip · R restarts',
		boardLabel: 'Pairs game. Tap two cards to find matching symbols.',
		showPause: false,
		startText: null,
		background: '#161b2b',
		credit: morpheCredit('PairsGame.kt'),
	},
]
