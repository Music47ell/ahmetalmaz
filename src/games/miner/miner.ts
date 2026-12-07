/**
 * Browser port of MinerGame.kt from Morphe Manager.
 *
 * Upstream:
 * https://github.com/MorpheApp/morphe-manager/blob/main/app/src/main/java/app/morphe/manager/ui/screen/games/MinerGame.kt
 *
 * Original game and Kotlin source © 2026 Morphe, licensed GPL-3.0. This port is
 * an unofficial adaptation and is distributed under the same licence.
 *
 * Mirrors the Android state machine: nine-by-nine fields seeded on the first
 * reveal with the clicked cell and its neighbours kept safe, a flood fill for
 * empty cells, an endless score with a bonus field every time the board clears,
 * and the same palette and cell proportions.
 */

import { rewardHaptic } from '../shared/haptics'
import { GameUi } from '../shared/ui'

const GRID = 9
const CELLS = GRID * GRID
const MINE_COUNT_START = 10
const MINE_COUNT_MAX = 18
const CELL_POINTS = 5
const FIELD_BONUS = 50

// The app's field padding (Defaults.SpaceExtraSmall) around the board.
const FRAME_PADDING = 4
const LONG_PRESS_MS = 500
const PRESS_SLOP = 10
const CLICK_SUPPRESS_MS = 400

const COLORS = {
	hidden: '#39415C',
	revealed: '#232838',
	exploded: '#EF5350',
} as const

// Classic per-count palette, kept bright enough to read on the dark revealed cell.
const NUMBER_COLORS = [
	'#64B5F6',
	'#81C784',
	'#E57373',
	'#BA68C8',
	'#FFB74D',
	'#4DD0E1',
	'#F06292',
	'#BDBDBD',
] as const

/** One field of mines. Replaced whole on every move, like the Kotlin class. */
interface MineField {
	mines: boolean[]
	counts: number[]
	revealed: boolean[]
	flagged: boolean[]
	seeded: boolean
}

const emptyField = (): MineField => ({
	mines: Array<boolean>(CELLS).fill(false),
	counts: Array<number>(CELLS).fill(0),
	revealed: Array<boolean>(CELLS).fill(false),
	flagged: Array<boolean>(CELLS).fill(false),
	seeded: false,
})

const neighbors = (index: number): number[] => {
	const row = Math.floor(index / GRID)
	const col = index % GRID
	const result: number[] = []
	for (let dr = -1; dr <= 1; dr++) {
		for (let dc = -1; dc <= 1; dc++) {
			if (dr === 0 && dc === 0) continue
			const r = row + dr
			const c = col + dc
			if (r >= 0 && r < GRID && c >= 0 && c < GRID) result.push(r * GRID + c)
		}
	}
	return result
}

const shuffle = (values: number[]) => {
	for (let i = values.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1))
		const value = values[i]
		const other = values[j]
		if (value === undefined || other === undefined) continue
		values[i] = other
		values[j] = value
	}
}

export const mountMiner = (root: HTMLElement): (() => void) => {
	const grid = root.querySelector<HTMLElement>('[data-mine-grid]')
	if (!grid) return () => {}
	const cellElements = [
		...root.querySelectorAll<HTMLElement>('[data-mine-cell]'),
	]
	if (cellElements.length !== CELLS) return () => {}
	if (root.dataset.minerReady === 'true') return () => {}
	root.dataset.minerReady = 'true'

	const cells = cellElements.map((cell) => ({
		cell,
		number: cell.querySelector<HTMLElement>('[data-mine-number]'),
		flag: cell.querySelector<HTMLElement>('[data-mine-flag]'),
		dot: cell.querySelector<HTMLElement>('[data-mine-dot]'),
	}))

	let field = emptyField()
	let mineCount = MINE_COUNT_START
	let pressTimer = 0
	let pressIndex: number | null = null
	let pressStart: { x: number; y: number } | null = null
	let suppressClickIndex: number | null = null
	let suppressTimer = 0

	const ui = new GameUi(root, {
		slug: 'miner',
		showPause: false,
		startText: null,
		onStartPrompt: () => {},
		onRestart: () => restart(),
	})

	const statOf = root.querySelector<HTMLElement>('[data-game-stat-of="0"]')

	const flagsPlaced = (): number =>
		field.flagged.filter((flagged) => flagged).length

	const updateMineStat = () => {
		if (statOf) statOf.textContent = `/${mineCount}`
	}

	const cellFromEvent = (event: Event): number | null => {
		const target = event.target
		if (!(target instanceof Element)) return null
		const cell = target.closest<HTMLElement>('[data-mine-cell]')
		const index = Number.parseInt(cell?.dataset.mineCell ?? '', 10)
		return Number.isFinite(index) ? index : null
	}

	const render = () => {
		for (const [index, { cell, number, flag, dot }] of cells.entries()) {
			const mine = field.mines[index] === true
			const revealed = field.revealed[index] === true
			const flagged = field.flagged[index] === true
			const count = field.counts[index] ?? 0

			cell.style.backgroundColor = revealed
				? mine
					? COLORS.exploded
					: COLORS.revealed
				: COLORS.hidden

			if (number && flag && dot) {
				const showNumber = revealed && !mine && count > 0
				number.style.display = showNumber ? 'block' : 'none'
				flag.style.display = !revealed && flagged ? 'block' : 'none'
				dot.style.display = revealed && mine ? 'block' : 'none'

				if (showNumber) {
					number.textContent = String(count)
					const color = NUMBER_COLORS[count - 1]
					if (color) number.style.color = color
				} else {
					number.textContent = ''
				}
			}

			const hiddenLabel = flagged ? 'flagged' : 'hidden'
			cell.setAttribute(
				'aria-label',
				revealed
					? mine
						? `Cell ${index + 1}: mine`
						: count > 0
							? `Cell ${index + 1}: ${count} adjacent mines`
							: `Cell ${index + 1}: empty`
					: `Cell ${index + 1}: ${hiddenLabel}`,
			)
		}
	}

	/** Keeps the grid square inside the padded frame and locks the digits to the cell. */
	const applySize = () => {
		const width = ui.frame.clientWidth
		const height = ui.frame.clientHeight
		if (!width || !height) return
		const size = Math.min(width, height) - FRAME_PADDING * 2
		if (size <= 0) return
		grid.style.width = `${size}px`
		grid.style.height = `${size}px`
		const cellSize = cells[0]?.cell.clientWidth ?? 0
		if (!cellSize) return
		for (const { number } of cells) {
			if (number) number.style.fontSize = `${cellSize * 0.52}px`
		}
	}

	const seed = (around: number): MineField => {
		const safe = new Set<number>([around, ...neighbors(around)])
		const candidates: number[] = []
		for (let index = 0; index < CELLS; index++) {
			if (!safe.has(index)) candidates.push(index)
		}
		shuffle(candidates)

		const mines = Array<boolean>(CELLS).fill(false)
		for (let index = 0; index < mineCount; index++) {
			const candidate = candidates[index]
			if (candidate !== undefined) mines[candidate] = true
		}

		const counts = Array.from({ length: CELLS }, (_, index) =>
			mines[index] === true
				? 0
				: neighbors(index).filter((neighbor) => mines[neighbor] === true)
						.length,
		)
		return { ...field, mines, counts, seeded: true }
	}

	/** Opens [start] and every neighbour of an empty cell; returns how many opened. */
	const floodFill = (
		state: MineField,
		start: number,
		revealed: boolean[],
	): number => {
		let opened = 0
		const queue = [start]
		while (queue.length > 0) {
			const cell = queue.shift()
			if (cell === undefined) break
			if (
				revealed[cell] === true ||
				state.flagged[cell] === true ||
				state.mines[cell] === true
			)
				continue
			revealed[cell] = true
			opened++
			if (state.counts[cell] === 0) {
				for (const neighbor of neighbors(cell)) {
					if (revealed[neighbor] !== true) queue.push(neighbor)
				}
			}
		}
		return opened
	}

	const isCleared = (state: MineField): boolean =>
		state.mines.every((mine, index) => mine || state.revealed[index] === true)

	// Hands the player a fresh, denser field and keeps the score running.
	const clearField = () => {
		ui.score.value += FIELD_BONUS
		rewardHaptic()
		mineCount = Math.min(mineCount + 1, MINE_COUNT_MAX)
		field = emptyField()
		updateMineStat()
	}

	const reveal = (index: number) => {
		if (ui.round.isGameOver || ui.round.isPaused) return
		if (field.revealed[index] === true || field.flagged[index] === true) return
		ui.round.start()

		// Mines are laid only once the first cell is known, so the opening move is safe.
		const current = field.seeded ? field : seed(index)
		if (current.mines[index] === true) {
			// Every mine comes up with the one that was stepped on.
			field = {
				...current,
				revealed: current.mines.map(
					(mine, cell) => mine || current.revealed[cell] === true,
				),
			}
			render()
			ui.endRound()
			return
		}

		const revealed = [...current.revealed]
		const opened = floodFill(current, index, revealed)
		ui.score.value += opened * CELL_POINTS
		field = { ...current, revealed }

		if (isCleared(field)) clearField()

		render()
		ui.update([String(flagsPlaced())])
	}

	const toggleFlag = (index: number) => {
		if (ui.round.isGameOver || ui.round.isPaused || field.revealed[index])
			return
		ui.round.start()
		field = {
			...field,
			flagged: field.flagged.map((flagged, cell) =>
				cell === index ? !flagged : flagged,
			),
		}
		render()
		ui.update([String(flagsPlaced())])
	}

	function restart() {
		field = emptyField()
		mineCount = MINE_COUNT_START
		ui.score.reset()
		ui.round.reset()
		ui.update(['0'])
		updateMineStat()
		render()
		ui.announce('Ready. Open a cell to start.')
	}

	const clearPress = () => {
		if (pressTimer) window.clearTimeout(pressTimer)
		pressTimer = 0
		pressIndex = null
		pressStart = null
	}

	const onPointerDown = (event: PointerEvent) => {
		if (event.pointerType === 'mouse') return
		const index = cellFromEvent(event)
		if (index === null) return
		clearPress()
		pressIndex = index
		pressStart = { x: event.clientX, y: event.clientY }
		pressTimer = window.setTimeout(() => {
			pressTimer = 0
			const pressed = pressIndex
			pressIndex = null
			pressStart = null
			if (pressed === null) return
			// Flag on hold, and swallow the click that follows the release.
			suppressClickIndex = pressed
			toggleFlag(pressed)
		}, LONG_PRESS_MS)
	}

	const onPointerUp = () => {
		const suppress = suppressClickIndex !== null
		clearPress()
		if (!suppress) return
		window.clearTimeout(suppressTimer)
		suppressTimer = window.setTimeout(() => {
			suppressClickIndex = null
		}, CLICK_SUPPRESS_MS)
	}

	const onPointerMove = (event: PointerEvent) => {
		if (pressIndex === null || !pressStart) return
		const deltaX = event.clientX - pressStart.x
		const deltaY = event.clientY - pressStart.y
		if (Math.hypot(deltaX, deltaY) <= PRESS_SLOP) return
		clearPress()
	}

	const onPointerCancel = () => clearPress()

	const onClick = (event: MouseEvent) => {
		const index = cellFromEvent(event)
		if (index === null) return
		if (suppressClickIndex === index) {
			suppressClickIndex = null
			return
		}
		suppressClickIndex = null
		if (event.shiftKey) toggleFlag(index)
		else reveal(index)
	}

	const onContextMenu = (event: MouseEvent) => {
		event.preventDefault()
		// A touch context menu stands in for the long-press timer, whichever wins.
		if (pressIndex !== null) {
			const pressed = pressIndex
			clearPress()
			suppressClickIndex = pressed
			toggleFlag(pressed)
			return
		}
		if (suppressClickIndex !== null) return
		if (event.button !== 2) return
		const index = cellFromEvent(event)
		if (index !== null) toggleFlag(index)
	}

	const onKeyDown = (event: KeyboardEvent) => {
		if (event.key.toLowerCase() !== 'r') return
		event.preventDefault()
		restart()
		ui.focus()
	}

	grid.addEventListener('pointerdown', onPointerDown)
	grid.addEventListener('click', onClick)
	grid.addEventListener('contextmenu', onContextMenu)
	window.addEventListener('pointerup', onPointerUp)
	window.addEventListener('pointercancel', onPointerCancel)
	window.addEventListener('pointermove', onPointerMove)
	ui.frame.addEventListener('keydown', onKeyDown)

	const resizeObserver = new ResizeObserver(() => applySize())
	resizeObserver.observe(ui.frame)
	resizeObserver.observe(grid)

	restart()
	applySize()

	return () => {
		resizeObserver.disconnect()
		grid.removeEventListener('pointerdown', onPointerDown)
		grid.removeEventListener('click', onClick)
		grid.removeEventListener('contextmenu', onContextMenu)
		window.removeEventListener('pointerup', onPointerUp)
		window.removeEventListener('pointercancel', onPointerCancel)
		window.removeEventListener('pointermove', onPointerMove)
		ui.frame.removeEventListener('keydown', onKeyDown)
		clearPress()
		window.clearTimeout(suppressTimer)
		ui.destroy()
		delete root.dataset.minerReady
	}
}
