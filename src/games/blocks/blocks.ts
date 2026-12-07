/**
 * Browser port of BlocksGame.kt from Morphe Manager.
 *
 * Upstream:
 * https://github.com/MorpheApp/morphe-manager/blob/main/app/src/main/java/app/morphe/manager/ui/screen/games/BlocksGame.kt
 *
 * Original game and Kotlin source © 2026 Morphe, licensed GPL-3.0. This port is
 * an unofficial adaptation and is distributed under the same licence.
 *
 * Mirrors the Android state machine: an 11 x 18 board, spawn-rotation pieces
 * turned and kicked inside their own box, the gravity / level curve, the 180 ms
 * line-clear flash and the same palette, geometry and gesture thresholds.
 */

import { rewardHaptic, tickHaptic } from '../shared/haptics'
import { GameUi } from '../shared/ui'

const COLS = 11
const ROWS = 18
const LINES_PER_LEVEL = 10
const CLEAR_FLASH_MS = 180
const LINE_SCORES = [0, 100, 300, 500, 800] as const
const KICKS = [0, -1, 1, -2, 2] as const
const HARD_DROP_CELLS = 4
const AXIS_LOCK_CELLS = 0.6
const TAP_SLOP = 6

interface Tetromino {
	box: number
	cells: readonly (readonly [number, number])[]
	color: string
}

// Shapes and colours from BlocksGame.kt: spawn layout only, rotations derived.
const TETROMINOES: readonly Tetromino[] = [
	// I
	{
		box: 4,
		cells: [
			[0, 1],
			[1, 1],
			[2, 1],
			[3, 1],
		],
		color: '#5C6BC0',
	},
	// O
	{
		box: 2,
		cells: [
			[0, 0],
			[1, 0],
			[0, 1],
			[1, 1],
		],
		color: '#26A69A',
	},
	// T
	{
		box: 3,
		cells: [
			[1, 0],
			[0, 1],
			[1, 1],
			[2, 1],
		],
		color: '#EC407A',
	},
	// S
	{
		box: 3,
		cells: [
			[1, 0],
			[2, 0],
			[0, 1],
			[1, 1],
		],
		color: '#FFB74D',
	},
	// Z
	{
		box: 3,
		cells: [
			[0, 0],
			[1, 0],
			[1, 1],
			[2, 1],
		],
		color: '#9CCC65',
	},
	// J
	{
		box: 3,
		cells: [
			[0, 0],
			[0, 1],
			[1, 1],
			[2, 1],
		],
		color: '#B0BEC5',
	},
	// L
	{
		box: 3,
		cells: [
			[2, 0],
			[0, 1],
			[1, 1],
			[2, 1],
		],
		color: '#7E57C2',
	},
]

const COLORS = {
	background: '#11131c',
	field: '#1B1E2B',
	grid: 'rgba(255, 255, 255, 0.0784)',
	inset: 'rgba(255, 255, 255, 0.16)',
	flash: 'rgba(255, 255, 255, 0.8)',
} as const

const emptyRow = (): number[] => Array<number>(COLS).fill(0)

const emptyBoard = (): number[][] => Array.from({ length: ROWS }, emptyRow)

/** Rotates the spawn layout clockwise inside its own box. */
const rotatedCells = (type: number, rotation: number): [number, number][] => {
	const piece = TETROMINOES[type]
	if (!piece) return []
	let cells = piece.cells.map(([x, y]) => [x, y] as [number, number])
	for (let turn = 0; turn < rotation % 4; turn++) {
		cells = cells.map(([x, y]) => [piece.box - 1 - y, x] as [number, number])
	}
	return cells
}

const roundedRect = (
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	width: number,
	height: number,
	radius: number,
) => {
	const r = Math.min(radius, width / 2, height / 2)
	ctx.beginPath()
	ctx.moveTo(x + r, y)
	ctx.lineTo(x + width - r, y)
	ctx.quadraticCurveTo(x + width, y, x + width, y + r)
	ctx.lineTo(x + width, y + height - r)
	ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height)
	ctx.lineTo(x + r, y + height)
	ctx.quadraticCurveTo(x, y + height, x, y + height - r)
	ctx.lineTo(x, y + r)
	ctx.quadraticCurveTo(x, y, x + r, y)
	ctx.closePath()
}

interface Gesture {
	pointerId: number
	step: number
	piece: number
	lastX: number
	lastY: number
	totalX: number
	totalY: number
	dragX: number
	dragY: number
	vertical: boolean | null
}

export const mountBlocks = (root: HTMLElement): (() => void) => {
	const canvas = root.querySelector<HTMLCanvasElement>('[data-blocks-canvas]')
	if (!canvas) return () => {}
	const ctx = canvas.getContext('2d')
	if (!ctx) return () => {}
	if (root.dataset.blocksReady === 'true') return () => {}
	root.dataset.blocksReady = 'true'

	let board = emptyBoard()
	let pieceType = 0
	let pieceRotation = 0
	let pieceX = 0
	let pieceY = 0
	let pieceCount = 0
	let lines = 0
	let clearingRows: number[] = []
	let clearTimer: number | null = null
	let nextTickAt = 0
	let frameHandle = 0
	let gesture: Gesture | null = null
	let ui: GameUi

	const level = () => 1 + Math.floor(lines / LINES_PER_LEVEL)
	const tickDelay = () => Math.max(110, 550 - (level() - 1) * 45)
	const isClearing = () => clearingRows.length > 0
	const canPlay = () => ui.round.isPlaying && !isClearing()

	/** Cells the falling piece occupies, in board coordinates. */
	const pieceCells = (): [number, number][] =>
		rotatedCells(pieceType, pieceRotation).map(
			([x, y]) => [pieceX + x, pieceY + y] as [number, number],
		)

	const collides = (
		type: number,
		rotation: number,
		ox: number,
		oy: number,
	): boolean =>
		rotatedCells(type, rotation).some(([cx, cy]) => {
			const x = ox + cx
			const y = oy + cy
			return (
				x < 0 ||
				x >= COLS ||
				y >= ROWS ||
				(y >= 0 && (board[y]?.[x] ?? 0) !== 0)
			)
		})

	/** Row the piece would reach if dropped now, which is where a hard drop puts it. */
	const landingY = () => {
		let y = pieceY
		while (!collides(pieceType, pieceRotation, pieceX, y + 1)) y++
		return y
	}

	const resizeCanvas = () => {
		const width = canvas.clientWidth
		const height = canvas.clientHeight
		if (!width || !height) return
		const ratio = Math.min(window.devicePixelRatio || 1, 2)
		const pixelWidth = Math.round(width * ratio)
		const pixelHeight = Math.round(height * ratio)
		if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
			canvas.width = pixelWidth
			canvas.height = pixelHeight
		}
		ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
	}

	/** One tile: a rounded body plus the flat white inset the app uses. */
	const drawBlock = (color: string, x: number, y: number, cell: number) => {
		const pad = cell * 0.08
		ctx.fillStyle = color
		roundedRect(
			ctx,
			x + pad,
			y + pad,
			cell - pad * 2,
			cell - pad * 2,
			cell * 0.28,
		)
		ctx.fill()

		const inset = cell * 0.3
		ctx.fillStyle = COLORS.inset
		roundedRect(
			ctx,
			x + inset,
			y + inset,
			cell - inset * 2,
			cell - inset * 2,
			cell * 0.1,
		)
		ctx.fill()
	}

	const draw = () => {
		const width = canvas.clientWidth
		const height = canvas.clientHeight
		if (!width || !height) return

		ctx.clearRect(0, 0, width, height)
		ctx.fillStyle = COLORS.background
		ctx.fillRect(0, 0, width, height)

		const cell = Math.min(width / COLS, height / ROWS)
		const boardWidth = cell * COLS
		const boardHeight = cell * ROWS
		const left = (width - boardWidth) / 2
		const top = (height - boardHeight) / 2

		ctx.fillStyle = COLORS.field
		ctx.fillRect(left, top, boardWidth, boardHeight)

		ctx.strokeStyle = COLORS.grid
		ctx.lineWidth = 0.5
		for (let c = 0; c <= COLS; c++) {
			const x = left + c * cell
			ctx.beginPath()
			ctx.moveTo(x, top)
			ctx.lineTo(x, top + boardHeight)
			ctx.stroke()
		}
		for (let r = 0; r <= ROWS; r++) {
			const y = top + r * cell
			ctx.beginPath()
			ctx.moveTo(left, y)
			ctx.lineTo(left + boardWidth, y)
			ctx.stroke()
		}

		for (let r = 0; r < ROWS; r++) {
			const row = board[r]
			if (!row) continue
			for (let c = 0; c < COLS; c++) {
				const value = row[c] ?? 0
				const piece = TETROMINOES[value - 1]
				if (value !== 0 && piece) {
					drawBlock(piece.color, left + c * cell, top + r * cell, cell)
				}
			}
		}

		const falling = TETROMINOES[pieceType]
		if (!isClearing() && falling) {
			for (const [x, y] of pieceCells()) {
				if (y >= 0) {
					drawBlock(falling.color, left + x * cell, top + y * cell, cell)
				}
			}
		}

		for (const row of clearingRows) {
			ctx.fillStyle = COLORS.flash
			ctx.fillRect(left, top + row * cell, boardWidth, cell)
		}
	}

	const refresh = () => {
		draw()
		ui.update([String(level()), String(lines)])
	}

	const move = (dx: number) => {
		if (!canPlay()) return
		if (!collides(pieceType, pieceRotation, pieceX + dx, pieceY)) {
			pieceX += dx
		}
		refresh()
	}

	const rotate = () => {
		if (!canPlay()) return
		const next = (pieceRotation + 1) % 4
		for (const kick of KICKS) {
			if (!collides(pieceType, next, pieceX + kick, pieceY)) {
				pieceRotation = next
				pieceX += kick
				break
			}
		}
		refresh()
	}

	const softDrop = () => {
		if (!canPlay()) return
		if (!collides(pieceType, pieceRotation, pieceX, pieceY + 1)) {
			pieceY += 1
			ui.score.value += 1
		}
		refresh()
	}

	const hardDrop = () => {
		if (!canPlay()) return
		const landing = landingY()
		ui.score.value += (landing - pieceY) * 2
		pieceY = landing
		lock()
	}

	const tick = () => {
		if (!canPlay()) return
		if (collides(pieceType, pieceRotation, pieceX, pieceY + 1)) {
			lock()
		} else {
			pieceY += 1
			draw()
		}
	}

	const spawn = () => {
		const type = Math.floor(Math.random() * TETROMINOES.length)
		const piece = TETROMINOES[type]
		pieceType = type
		pieceCount += 1
		pieceRotation = 0
		pieceX = Math.floor((COLS - (piece?.box ?? 0)) / 2)
		pieceY = 0
		if (collides(pieceType, pieceRotation, pieceX, pieceY)) ui.endRound()
	}

	/** Writes the piece into the board and lights completed rows for the flash. */
	const lock = () => {
		const next = board.map((row) => [...row])
		for (const [x, y] of pieceCells()) {
			if (y >= 0 && y < ROWS && x >= 0 && x < COLS) {
				const row = next[y]
				if (row) row[x] = pieceType + 1
			}
		}
		board = next

		const completed: number[] = []
		for (let r = 0; r < ROWS; r++) {
			const row = next[r]
			if (row?.every((value) => value !== 0)) completed.push(r)
		}

		if (!completed.length) {
			tickHaptic()
			spawn()
		} else {
			rewardHaptic()
			clearingRows = completed
			clearTimer = window.setTimeout(finishClear, CLEAR_FLASH_MS)
		}
		refresh()
	}

	/** Takes the lit rows out, drops the stack and brings in the next piece. */
	function finishClear() {
		clearTimer = null
		const cleared = clearingRows
		if (!cleared.length) return

		const kept = board.filter((_, index) => !cleared.includes(index))
		lines += cleared.length
		ui.score.value += (LINE_SCORES[cleared.length] ?? 0) * level()
		clearingRows = []

		const top = ROWS - kept.length
		board = Array.from({ length: ROWS }, (_, r) =>
			r < top ? emptyRow() : [...(kept[r - top] ?? emptyRow())],
		)
		spawn()
		refresh()
	}

	const start = () => {
		if (ui.round.isStarted) return
		ui.round.start()
		refresh()
	}

	function restart() {
		board = emptyBoard()
		lines = 0
		pieceCount = 0
		clearingRows = []
		if (clearTimer !== null) {
			window.clearTimeout(clearTimer)
			clearTimer = null
		}
		ui.score.reset()
		ui.round.reset()
		spawn()
		refresh()
	}

	ui = new GameUi(root, {
		slug: 'blocks',
		showPause: true,
		startText: 'Tap to rotate, swipe to move, swipe down to drop',
		onStartPrompt: () => {
			ui.round.start()
			rotate()
			ui.update([String(level()), String(lines)])
		},
		onRestart: () => restart(),
	})

	const onKeyDown = (event: KeyboardEvent) => {
		const key = event.key.toLowerCase()

		if (key === 'p') {
			event.preventDefault()
			if (ui.round.isPaused) ui.resume()
			else ui.pause()
			return
		}

		if (key === 'r') {
			event.preventDefault()
			restart()
			ui.focus()
			return
		}

		let action: (() => void) | null = null
		if (key === 'arrowleft' || key === 'a') action = () => move(-1)
		else if (key === 'arrowright' || key === 'd') action = () => move(1)
		else if (key === 'arrowup' || key === 'w' || key === 'x') {
			action = () => rotate()
		} else if (key === 'arrowdown' || key === 's') {
			action = () => softDrop()
		} else if (key === ' ' || event.code === 'Space') {
			action = () => hardDrop()
		}

		if (!action) return
		event.preventDefault()
		start()
		action()
	}

	const onPointerDown = (event: PointerEvent) => {
		if (event.button !== 0) return
		if ((event.target as HTMLElement | null)?.closest('button')) return

		// The board rescales with the panels, so the step is read per gesture.
		const step = Math.min(canvas.clientWidth / COLS, canvas.clientHeight / ROWS)
		if (!step) return

		gesture = {
			pointerId: event.pointerId,
			step,
			piece: pieceCount,
			lastX: event.clientX,
			lastY: event.clientY,
			totalX: 0,
			totalY: 0,
			dragX: 0,
			dragY: 0,
			vertical: null,
		}
		ui.frame.setPointerCapture(event.pointerId)
		start()
	}

	const onPointerMove = (event: PointerEvent) => {
		const current = gesture
		if (!current || event.pointerId !== current.pointerId) return

		const amountX = event.clientX - current.lastX
		const amountY = event.clientY - current.lastY
		current.lastX = event.clientX
		current.lastY = event.clientY
		current.totalX += amountX
		current.totalY += amountY

		// The piece the gesture started on may land under the finger; the rest of
		// the swipe belongs to it, not to the piece that took its place.
		if (pieceCount !== current.piece) return

		// A cross-board swipe carries downward drift, so the gesture commits to
		// the axis it started along and ignores the other one.
		if (
			current.vertical === null &&
			Math.hypot(current.totalX, current.totalY) >=
				current.step * AXIS_LOCK_CELLS
		) {
			current.vertical = Math.abs(current.totalY) > Math.abs(current.totalX)
			current.dragX = 0
			current.dragY = 0
		}

		if (current.vertical === true) {
			// Upward travel is dropped rather than banked, matching the app.
			current.dragY = Math.max(0, current.dragY + amountY)
			while (current.dragY >= current.step) {
				softDrop()
				current.dragY -= current.step
			}
		} else if (current.vertical === false) {
			current.dragX += amountX
			while (Math.abs(current.dragX) >= current.step) {
				const direction = current.dragX > 0 ? 1 : -1
				move(direction)
				current.dragX -= direction * current.step
			}
		}
	}

	const onPointerUp = (event: PointerEvent) => {
		const current = gesture
		if (!current || event.pointerId !== current.pointerId) return
		gesture = null
		if (ui.frame.hasPointerCapture(event.pointerId)) {
			ui.frame.releasePointerCapture(event.pointerId)
		}

		const distance = Math.hypot(current.totalX, current.totalY)
		// A still finger is the app's tap: start the round and turn the piece.
		if (current.vertical === null && distance < TAP_SLOP) {
			start()
			rotate()
			return
		}

		const ownPiece = pieceCount === current.piece
		if (
			ownPiece &&
			current.vertical === true &&
			current.totalY > current.step * HARD_DROP_CELLS
		) {
			hardDrop()
		}
	}

	const onPointerCancel = (event: PointerEvent) => {
		if (gesture && event.pointerId === gesture.pointerId) gesture = null
	}

	ui.frame.addEventListener('keydown', onKeyDown)
	ui.frame.addEventListener('pointerdown', onPointerDown)
	ui.frame.addEventListener('pointermove', onPointerMove)
	ui.frame.addEventListener('pointerup', onPointerUp)
	ui.frame.addEventListener('pointercancel', onPointerCancel)

	const resizeObserver = new ResizeObserver(() => {
		resizeCanvas()
		draw()
	})
	resizeObserver.observe(canvas)

	const frame = (now: number) => {
		frameHandle = window.requestAnimationFrame(frame)
		if (!nextTickAt) nextTickAt = now + tickDelay()
		if (now < nextTickAt) return
		tick()
		nextTickAt = now + tickDelay()
	}

	resizeCanvas()
	restart()
	frameHandle = window.requestAnimationFrame(frame)

	return () => {
		window.cancelAnimationFrame(frameHandle)
		if (clearTimer !== null) window.clearTimeout(clearTimer)
		resizeObserver.disconnect()
		ui.frame.removeEventListener('keydown', onKeyDown)
		ui.frame.removeEventListener('pointerdown', onPointerDown)
		ui.frame.removeEventListener('pointermove', onPointerMove)
		ui.frame.removeEventListener('pointerup', onPointerUp)
		ui.frame.removeEventListener('pointercancel', onPointerCancel)
		ui.destroy()
		delete root.dataset.blocksReady
	}
}
