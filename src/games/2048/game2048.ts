/**
 * Browser port of Game2048.kt from Morphe Manager.
 *
 * Upstream:
 * https://github.com/MorpheApp/morphe-manager/blob/main/app/src/main/java/app/morphe/manager/ui/screen/games/Game2048.kt
 *
 * Original game and Kotlin source © 2026 Morphe, licensed GPL-3.0. This port is
 * an unofficial adaptation and is distributed under the same licence.
 */

import { rewardHaptic, tickHaptic } from '../shared/haptics'
import { GameUi } from '../shared/ui'

type Direction = 'left' | 'right' | 'up' | 'down'

const BOARD_SIZE = 4
const SWIPE_THRESHOLD = 14

const EMPTY_TILE_BG = '#cdc1b4'

const TILE_BACKGROUNDS: Record<number, string> = {
	2: '#eee4da',
	4: '#ede0c8',
	8: '#f2b179',
	16: '#f59563',
	32: '#f67c5f',
	64: '#f65e3b',
	128: '#edcf72',
	256: '#edcc61',
	512: '#edc850',
	1024: '#edc53f',
	2048: '#edc22e',
}

const tileBackground = (value: number): string =>
	TILE_BACKGROUNDS[value] ?? '#3c3a32'

const tileForeground = (value: number): string =>
	value <= 4 ? '#776e65' : '#ffffff'

const tileFontRatio = (value: number): number => {
	if (value < 100) return 0.34
	if (value < 1000) return 0.28
	if (value < 10000) return 0.2
	return 0.16
}

const KEY_DIRECTIONS: Record<string, Direction> = {
	arrowup: 'up',
	arrowdown: 'down',
	arrowleft: 'left',
	arrowright: 'right',
	w: 'up',
	s: 'down',
	a: 'left',
	d: 'right',
}

const emptyBoard = (): number[][] =>
	Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(0))

const cloneBoard = (board: number[][]): number[][] =>
	board.map((row) => [...row])

const sameBoard = (a: number[][], b: number[][]): boolean =>
	a.every((row, r) => row.every((value, c) => value === b[r]?.[c]))

/** Slide one line left, merging pairs once, exactly like Game2048State.slide. */
const slide = (line: number[]): { line: number[]; gained: number } => {
	const packed = line.filter((value) => value !== 0)
	const out: number[] = []
	let gained = 0
	let index = 0
	while (index < packed.length) {
		const current = packed[index]
		if (current !== undefined && current === packed[index + 1]) {
			const value = current * 2
			out.push(value)
			gained += value
			index += 2
		} else if (current !== undefined) {
			out.push(current)
			index += 1
		}
	}
	while (out.length < BOARD_SIZE) out.push(0)
	return { line: out, gained }
}

export const mount2048 = (root: HTMLElement): (() => void) => {
	const grid = root.querySelector<HTMLElement>('[data-2048-grid]')
	const winLabel = root.querySelector<HTMLElement>('[data-2048-win]')
	const tileElements = [
		...root.querySelectorAll<HTMLElement>('[data-2048-tile]'),
	]
	if (!grid || !winLabel || !tileElements.length) return () => {}
	if (root.dataset.game2048Ready === 'true') return () => {}
	root.dataset.game2048Ready = 'true'

	let board = emptyBoard()
	let hasWon = false
	let swipeStart: { x: number; y: number } | null = null
	let ui: GameUi

	const spawnTile = () => {
		const empties: Array<[number, number]> = []
		for (let r = 0; r < BOARD_SIZE; r++) {
			for (let c = 0; c < BOARD_SIZE; c++) {
				if (board[r]?.[c] === 0) empties.push([r, c])
			}
		}
		if (!empties.length) return
		const cell = empties[Math.floor(Math.random() * empties.length)]
		if (!cell) return
		const [r, c] = cell
		const row = board[r]
		if (!row) return
		row[c] = Math.random() < 0.9 ? 2 : 4
	}

	const render = () => {
		tileElements.forEach((tile, index) => {
			const r = Math.floor(index / BOARD_SIZE)
			const c = index % BOARD_SIZE
			const value = board[r]?.[c] ?? 0
			const label = tile.querySelector<HTMLElement>('[data-2048-value]')
			tile.style.backgroundColor =
				value === 0 ? EMPTY_TILE_BG : tileBackground(value)
			tile.style.color = tileForeground(value)
			if (!label) return
			label.textContent = value === 0 ? '' : String(value)
			const size = tile.clientWidth
			label.style.fontSize = size ? `${size * tileFontRatio(value)}px` : ''
		})
	}

	const updateWin = () => {
		winLabel.hidden = !(hasWon && !ui.round.isGameOver)
	}

	const checkGameOver = () => {
		if (board.some((row) => row.includes(0))) return
		for (let r = 0; r < BOARD_SIZE; r++) {
			for (let c = 0; c < BOARD_SIZE; c++) {
				const value = board[r]?.[c]
				if (c + 1 < BOARD_SIZE && board[r]?.[c + 1] === value) return
				if (r + 1 < BOARD_SIZE && board[r + 1]?.[c] === value) return
			}
		}
		ui.endRound()
	}

	const move = (direction: Direction) => {
		if (!ui.round.isPlaying) return

		const snapshot = cloneBoard(board)
		const next = cloneBoard(board)
		let gained = 0

		const applyRow = (r: number) => {
			const result = slide(next[r] ?? [])
			next[r] = result.line
			gained += result.gained
		}

		if (direction === 'left') {
			for (let r = 0; r < BOARD_SIZE; r++) applyRow(r)
		} else if (direction === 'right') {
			for (let r = 0; r < BOARD_SIZE; r++) {
				const result = slide([...(next[r] ?? [])].reverse())
				next[r] = result.line.reverse()
				gained += result.gained
			}
		} else if (direction === 'up') {
			for (let c = 0; c < BOARD_SIZE; c++) {
				const column = Array.from(
					{ length: BOARD_SIZE },
					(_, r) => next[r]?.[c] ?? 0,
				)
				const result = slide(column)
				for (let r = 0; r < BOARD_SIZE; r++) {
					const row = next[r]
					if (row) row[c] = result.line[r] ?? 0
				}
				gained += result.gained
			}
		} else {
			for (let c = 0; c < BOARD_SIZE; c++) {
				const column = Array.from(
					{ length: BOARD_SIZE },
					(_, r) => next[BOARD_SIZE - 1 - r]?.[c] ?? 0,
				)
				const result = slide(column)
				const reversed = result.line.reverse()
				for (let r = 0; r < BOARD_SIZE; r++) {
					const row = next[r]
					if (row) row[c] = reversed[r] ?? 0
				}
				gained += result.gained
			}
		}

		if (sameBoard(snapshot, next)) return

		board = next
		ui.score.value += gained
		if (!hasWon && board.some((row) => row.some((value) => value >= 2048))) {
			hasWon = true
			rewardHaptic()
		} else if (gained > 0) {
			tickHaptic()
		}
		spawnTile()
		render()
		ui.update()
		checkGameOver()
		updateWin()
	}

	function restart() {
		board = emptyBoard()
		hasWon = false
		ui.score.reset()
		ui.round.reset()
		// 2048 is playable the moment the board exists, so there is no start flag.
		ui.round.start()
		spawnTile()
		spawnTile()
		render()
		ui.update()
		updateWin()
		ui.announce('New board dealt. Use the arrow keys or swipe.')
	}

	ui = new GameUi(root, {
		slug: '2048',
		showPause: false,
		startText: null,
		onStartPrompt: () => {},
		onRestart: () => restart(),
	})

	const onKeyDown = (event: KeyboardEvent) => {
		const direction = KEY_DIRECTIONS[event.key.toLowerCase()]
		if (direction) {
			event.preventDefault()
			move(direction)
			return
		}
		if (event.key.toLowerCase() === 'r') {
			event.preventDefault()
			restart()
			ui.focus()
		}
	}

	const onPointerDown = (event: PointerEvent) => {
		swipeStart = { x: event.clientX, y: event.clientY }
	}

	const onPointerUp = (event: PointerEvent) => {
		if (!swipeStart) return
		const startPoint = swipeStart
		swipeStart = null
		const deltaX = event.clientX - startPoint.x
		const deltaY = event.clientY - startPoint.y
		if (Math.max(Math.abs(deltaX), Math.abs(deltaY)) < SWIPE_THRESHOLD) return
		if (Math.abs(deltaX) > Math.abs(deltaY)) {
			move(deltaX > 0 ? 'right' : 'left')
		} else {
			move(deltaY > 0 ? 'down' : 'up')
		}
	}

	const onPointerCancel = () => {
		swipeStart = null
	}

	ui.frame.addEventListener('keydown', onKeyDown)
	ui.frame.addEventListener('pointerdown', onPointerDown)
	ui.frame.addEventListener('pointerup', onPointerUp)
	ui.frame.addEventListener('pointercancel', onPointerCancel)

	const resizeObserver = new ResizeObserver(() => render())
	resizeObserver.observe(grid)

	restart()

	return () => {
		resizeObserver.disconnect()
		ui.frame.removeEventListener('keydown', onKeyDown)
		ui.frame.removeEventListener('pointerdown', onPointerDown)
		ui.frame.removeEventListener('pointerup', onPointerUp)
		ui.frame.removeEventListener('pointercancel', onPointerCancel)
		ui.destroy()
		delete root.dataset.game2048Ready
	}
}
