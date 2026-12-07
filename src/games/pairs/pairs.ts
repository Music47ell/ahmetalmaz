/**
 * Browser port of PairsGame.kt from Morphe Manager.
 *
 * Upstream:
 * https://github.com/MorpheApp/morphe-manager/blob/main/app/src/main/java/app/morphe/manager/ui/screen/games/PairsGame.kt
 *
 * Original game and Kotlin source © 2026 Morphe, licensed GPL-3.0. This port is
 * an unofficial adaptation and is distributed under the same licence.
 *
 * Mirrors the Android state machine: eight pairs dealt into a 4x4 board, eight
 * strikes that every match wins back, an 800 ms peek before a pair is judged,
 * and a fresh board each time the grid is cleared.
 */

import { rewardHaptic, tickHaptic } from '../shared/haptics'
import { GameUi } from '../shared/ui'

const GRID = 4
const PAIR_COUNT = (GRID * GRID) / 2
const STRIKES = 8
const MATCH_POINTS = 20
const BOARD_BONUS = 50
const PEEK_MS = 800

const STRIKE_LEFT = '#5ce8e7'
const STRIKE_SPENT = '#3a4055'

const SYMBOL_NAMES = [
	'star',
	'heart',
	'bolt',
	'cloud',
	'paw',
	'music note',
	'anchor',
	'umbrella',
] as const

const SYMBOL_COLORS = [
	'#fdd835',
	'#ef5350',
	'#64b5f6',
	'#b0bec5',
	'#ffa726',
	'#ba68c8',
	'#4dd0e1',
	'#81c784',
] as const

const wrapSvg = (body: string): string =>
	`<svg viewBox="0 0 24 24" width="100%" height="100%" fill="currentColor" aria-hidden="true" focusable="false" style="display:block">${body}</svg>`

// One filled glyph per pair, in the order of the upstream Material Symbols.
const SYMBOLS: readonly string[] = [
	wrapSvg(
		'<path d="M12 2.6l2.9 5.9 6.5.95-4.7 4.6 1.1 6.5L12 17.5l-5.8 3.05 1.1-6.5-4.7-4.6 6.5-.95z"/>',
	),
	wrapSvg(
		'<path d="M12 21S4.2 16.1 2.4 11.8A5.3 5.3 0 0 1 12 6.1a5.3 5.3 0 0 1 9.6 5.7C19.8 16.1 12 21 12 21z"/>',
	),
	wrapSvg('<path d="M13.4 2 4 14.2h6L8.6 22 20 9.8h-6z"/>'),
	wrapSvg(
		'<path d="M7 18a4.8 4.8 0 0 1-.7-9.55A5.8 5.8 0 0 1 17.8 9.4 4.3 4.3 0 0 1 17.3 18z"/>',
	),
	wrapSvg(
		'<circle cx="6.2" cy="8.6" r="2.1"/><circle cx="10.4" cy="5.6" r="2.1"/><circle cx="14.8" cy="5.9" r="2.1"/><circle cx="18.6" cy="9.2" r="2.1"/><path d="M12 11c-3.1 0-5.8 2.3-5.8 5 0 1.6 1.3 2.7 2.9 2.7 1 0 1.9-.5 2.9-.5s1.9.5 2.9.5c1.6 0 2.9-1.1 2.9-2.7 0-2.7-2.7-5-5.8-5z"/>',
	),
	wrapSvg(
		'<circle cx="8" cy="17.5" r="3.5"/><path d="M10.5 17.5V4h2.5c.3 2.2 1.7 3.6 4 4v2.8c-1.5-.1-2.9-.6-4-1.6v8.3z"/>',
	),
	wrapSvg(
		'<path fill-rule="evenodd" d="M12 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6zm0 1.4a1.6 1.6 0 1 1 0 3.2 1.6 1.6 0 0 1 0-3.2z"/><path d="M11 8h2v13h-2z"/><path d="M5 12h14v2H5z"/><path d="M12 21c-4.97 0-9-4.03-9-9h2c0 3.87 3.13 7 7 7s7-3.13 7-7h2c0 4.97-4.03 9-9 9z"/>',
	),
	wrapSvg(
		'<path d="M12 2C7.03 2 3 6.03 3 11h18c0-4.97-4.03-9-9-9z"/><rect x="11" y="10" width="2" height="10" rx="1"/><circle cx="11" cy="20" r="2.2"/>',
	),
]

/** Eight pairs dealt in shuffled order, exactly like PairsGameState.deal. */
const deal = (): number[] => {
	const cards: number[] = []
	for (let value = 0; value < PAIR_COUNT; value++) cards.push(value, value)
	for (let index = cards.length - 1; index > 0; index--) {
		const swap = Math.floor(Math.random() * (index + 1))
		const current = cards[index]
		const other = cards[swap]
		if (current === undefined || other === undefined) continue
		cards[index] = other
		cards[swap] = current
	}
	return cards
}

const emptyMatched = (): boolean[] =>
	new Array<boolean>(GRID * GRID).fill(false)

export const mountPairs = (root: HTMLElement): (() => void) => {
	const area = root.querySelector<HTMLElement>('[data-pairs-area]')
	const grid = root.querySelector<HTMLElement>('[data-pairs-grid]')
	const strikeDots = [
		...root.querySelectorAll<HTMLElement>('[data-pairs-strike]'),
	]
	const cardButtons = [
		...root.querySelectorAll<HTMLButtonElement>('[data-pairs-card]'),
	]
	if (!area || !grid || !cardButtons.length) return () => {}
	if (root.dataset.pairsReady === 'true') return () => {}
	root.dataset.pairsReady = 'true'

	let cards = deal()
	let matched = emptyMatched()
	let firstPick: number | null = null
	let secondPick: number | null = null
	let strikes = STRIKES
	let peekTimer: number | null = null

	let ui: GameUi

	const clearPeekTimer = () => {
		if (peekTimer === null) return
		window.clearTimeout(peekTimer)
		peekTimer = null
	}

	const isFaceUp = (index: number): boolean =>
		matched[index] === true || index === firstPick || index === secondPick

	const renderSymbols = () => {
		cardButtons.forEach((button, index) => {
			const symbol = button.querySelector<HTMLElement>('[data-pairs-symbol]')
			const value = cards[index]
			if (!symbol || value === undefined) return
			symbol.innerHTML = SYMBOLS[value] ?? ''
			symbol.style.color = SYMBOL_COLORS[value] ?? '#ffffff'
		})
	}

	const render = () => {
		strikeDots.forEach((dot, index) => {
			dot.style.backgroundColor = index < strikes ? STRIKE_LEFT : STRIKE_SPENT
		})

		cardButtons.forEach((button, index) => {
			const value = cards[index]
			const faceUp = isFaceUp(index)
			const flip = button.querySelector<HTMLElement>('[data-pairs-flip]')
			if (flip) {
				flip.style.transform = faceUp ? 'rotateY(180deg)' : 'rotateY(0deg)'
			}
			button.setAttribute('aria-pressed', faceUp ? 'true' : 'false')
			button.setAttribute(
				'aria-label',
				faceUp
					? `Card ${index + 1}, ${SYMBOL_NAMES[value ?? 0] ?? 'card'}`
					: `Card ${index + 1}, face down`,
			)
		})
	}

	// A cleared board deals the next one instead of ending the round.
	const dealNextBoard = () => {
		ui.score.value += BOARD_BONUS
		rewardHaptic()
		cards = deal()
		matched = emptyMatched()
		renderSymbols()
	}

	const resolvePair = () => {
		const first = firstPick
		const second = secondPick
		if (first === null || second === null) return
		firstPick = null
		secondPick = null

		const isMatch = cards[first] === cards[second]
		if (isMatch) {
			matched[first] = true
			matched[second] = true
			ui.score.value += MATCH_POINTS
			strikes = Math.min(STRIKES, strikes + 1)
			if (matched.every((value) => value)) {
				dealNextBoard()
			} else {
				tickHaptic()
			}
		} else {
			strikes -= 1
		}

		render()
		if (!isMatch && strikes <= 0) {
			ui.endRound()
		} else {
			ui.update()
		}
	}

	// The pending pair is judged after the peek, and only while the round runs.
	const schedulePeek = () => {
		clearPeekTimer()
		if (secondPick === null || ui.round.isPaused) return
		peekTimer = window.setTimeout(() => {
			peekTimer = null
			resolvePair()
		}, PEEK_MS)
	}

	const restart = () => {
		clearPeekTimer()
		cards = deal()
		matched = emptyMatched()
		firstPick = null
		secondPick = null
		strikes = STRIKES
		ui.score.reset()
		ui.round.reset()
		renderSymbols()
		render()
		ui.update()
		ui.announce('New board dealt. Tap two cards to find a matching pair.')
	}

	const flip = (index: number) => {
		if (ui.round.isGameOver || ui.round.isPaused) return
		if (secondPick !== null) return
		if (matched[index] === true) return
		if (index === firstPick) return

		ui.round.start()
		if (firstPick === null) {
			firstPick = index
		} else {
			secondPick = index
		}
		render()
		ui.update()
		schedulePeek()
	}

	// Largest square grid that fits the area left below the strike row.
	const layout = () => {
		const width = area.clientWidth
		const height = area.clientHeight
		if (!width || !height) return
		const cell = Math.floor(Math.min(width, height) / GRID)
		const size = cell * GRID
		grid.style.width = `${size}px`
		grid.style.height = `${size}px`
		grid.style.setProperty('--pairs-cell', `${cell}px`)
	}

	ui = new GameUi(root, {
		slug: 'pairs',
		showPause: false,
		startText: null,
		onStartPrompt: () => {},
		onRestart: () => restart(),
		onPause: () => clearPeekTimer(),
		onResume: () => schedulePeek(),
	})

	const onClick = (event: MouseEvent) => {
		const button = (event.target as HTMLElement | null)?.closest<HTMLElement>(
			'[data-pairs-card]',
		)
		if (!button) return
		const index = Number.parseInt(button.dataset.pairsCard ?? '', 10)
		if (Number.isInteger(index)) flip(index)
	}

	const onKeyDown = (event: KeyboardEvent) => {
		if (event.key.toLowerCase() !== 'r') return
		event.preventDefault()
		restart()
		ui.focus()
	}

	ui.frame.addEventListener('keydown', onKeyDown)
	grid.addEventListener('click', onClick)

	const resizeObserver = new ResizeObserver(() => layout())
	resizeObserver.observe(area)

	layout()
	restart()

	return () => {
		clearPeekTimer()
		resizeObserver.disconnect()
		ui.frame.removeEventListener('keydown', onKeyDown)
		grid.removeEventListener('click', onClick)
		ui.destroy()
		delete root.dataset.pairsReady
	}
}
