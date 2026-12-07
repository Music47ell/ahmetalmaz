/**
 * Browser port of SnakeGame.kt from Morphe Manager.
 *
 * Upstream:
 * https://github.com/MorpheApp/morphe-manager/blob/main/app/src/main/java/app/morphe/manager/ui/screen/games/SnakeGame.kt
 *
 * Original game and Kotlin source © 2026 Morphe, licensed GPL-3.0. This port is
 * an unofficial adaptation and is distributed under the same licence.
 *
 * Mirrors the Android state machine: one pending direction compared against the
 * applied one, a round that starts on the first move, the coroutine-style tick
 * that keeps running while the round is not playing, the score rules of
 * GameScore, and the same palette and geometry.
 */

import { tickHaptic } from '../shared/haptics'
import { GameUi } from '../shared/ui'

type Direction = 'up' | 'down' | 'left' | 'right'

interface Point {
	x: number
	y: number
}

const GRID = 20
const CELL_PAD_RATIO = 0.1
const CELL_CORNER_RATIO = 0.3
const BASE_TICK_MS = 180
const MIN_TICK_MS = 80
const TICK_STEP_MS = 5
const SWIPE_THRESHOLD = 30

const INITIAL_SNAKE: readonly Point[] = [
	{ x: 10, y: 10 },
	{ x: 9, y: 10 },
	{ x: 8, y: 10 },
]
const INITIAL_FOOD: Readonly<Point> = { x: 15, y: 10 }

const OPPOSITE: Record<Direction, Direction> = {
	up: 'down',
	down: 'up',
	left: 'right',
	right: 'left',
}

const VECTORS: Record<Direction, Point> = {
	up: { x: 0, y: -1 },
	down: { x: 0, y: 1 },
	left: { x: -1, y: 0 },
	right: { x: 1, y: 0 },
}

// Exact palette of SnakeGame.kt.
const COLORS = {
	background: '#0b1a2e',
	grid: 'rgba(255, 255, 255, 0.055)',
	head: '#00afae',
	body: '#1e5aa8',
	food: '#5ce8e7',
} as const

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

const tickDelay = (score: number): number =>
	Math.max(MIN_TICK_MS, BASE_TICK_MS - score * TICK_STEP_MS)

const pointKey = ({ x, y }: Point): string => `${x},${y}`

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

export const mountSnake = (root: HTMLElement): (() => void) => {
	const canvas = root.querySelector<HTMLCanvasElement>('[data-snake-canvas]')
	if (!canvas) return () => {}
	const ctx = canvas.getContext('2d')
	if (!ctx) return () => {}
	if (root.dataset.snakeReady === 'true') return () => {}
	root.dataset.snakeReady = 'true'

	let snake: Point[] = []
	let food: Point = { ...INITIAL_FOOD }
	let direction: Direction = 'right'
	let pendingDirection: Direction = 'right'
	let tickMs = tickDelay(0)
	let nextTickAt = 0
	let swipeStart: Point | null = null
	let frameHandle = 0

	const ui = new GameUi(root, {
		slug: 'snake',
		showPause: true,
		startText: 'Swipe to start',
		onStartPrompt: () => start(),
		onRestart: () => restart(),
	})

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

	const draw = () => {
		const width = canvas.clientWidth
		const height = canvas.clientHeight
		if (!width || !height) return

		ctx.clearRect(0, 0, width, height)
		ctx.fillStyle = COLORS.background
		ctx.fillRect(0, 0, width, height)

		const cellW = width / GRID
		const cellH = height / GRID
		const pad = cellW * CELL_PAD_RATIO
		const corner = cellW * CELL_CORNER_RATIO

		ctx.strokeStyle = COLORS.grid
		ctx.lineWidth = 0.5
		for (let i = 0; i <= GRID; i++) {
			ctx.beginPath()
			ctx.moveTo(i * cellW, 0)
			ctx.lineTo(i * cellW, height)
			ctx.stroke()

			ctx.beginPath()
			ctx.moveTo(0, i * cellH)
			ctx.lineTo(width, i * cellH)
			ctx.stroke()
		}

		ctx.fillStyle = COLORS.food
		ctx.beginPath()
		ctx.arc(
			food.x * cellW + cellW / 2,
			food.y * cellH + cellH / 2,
			Math.max(1, cellW / 2 - pad),
			0,
			Math.PI * 2,
		)
		ctx.fill()

		snake.forEach((segment, index) => {
			ctx.fillStyle = index === 0 ? COLORS.head : COLORS.body
			roundedRect(
				ctx,
				segment.x * cellW + pad,
				segment.y * cellH + pad,
				cellW - pad * 2,
				cellH - pad * 2,
				corner,
			)
			ctx.fill()
		})
	}

	const spawnFood = () => {
		const occupied = new Set(snake.map(pointKey))
		const empty: Point[] = []
		for (let y = 0; y < GRID; y++) {
			for (let x = 0; x < GRID; x++) {
				if (!occupied.has(`${x},${y}`)) empty.push({ x, y })
			}
		}
		if (!empty.length) return
		const next = empty[Math.floor(Math.random() * empty.length)]
		if (next) food = next
	}

	const restart = () => {
		snake = INITIAL_SNAKE.map((segment) => ({ ...segment }))
		food = { ...INITIAL_FOOD }
		direction = 'right'
		pendingDirection = 'right'
		// GameScore.reset: commit the round being thrown away, then zero it.
		ui.score.reset()
		ui.round.reset()
		tickMs = tickDelay(0)
		ui.update()
		draw()
		ui.announce('Ready. Swipe or press an arrow key to start.')
	}

	const start = () => {
		if (ui.round.isStarted) return
		ui.round.start()
		ui.update()
		ui.announce('Game started. Use the arrow keys or swipe to steer.')
	}

	/** SnakeGameState.swipe: one pending direction, compared to the applied one. */
	const swipe = (nextDirection: Direction) => {
		if (nextDirection !== OPPOSITE[direction]) pendingDirection = nextDirection
		if (!ui.round.isStarted) ui.round.start()
		ui.focus()
		ui.update()
	}

	const tick = () => {
		if (!ui.round.isPlaying) return

		direction = pendingDirection

		const head = snake[0]
		if (!head) return

		const vector = VECTORS[direction]
		const nextHead: Point = { x: head.x + vector.x, y: head.y + vector.y }

		const hitWall =
			nextHead.x < 0 ||
			nextHead.x >= GRID ||
			nextHead.y < 0 ||
			nextHead.y >= GRID
		const hitSelf = snake.some(
			(segment) => segment.x === nextHead.x && segment.y === nextHead.y,
		)

		if (hitWall || hitSelf) {
			ui.endRound()
			draw()
			return
		}

		const ateFood = nextHead.x === food.x && nextHead.y === food.y
		snake = ateFood ? [nextHead, ...snake] : [nextHead, ...snake.slice(0, -1)]

		if (ateFood) {
			ui.score.value += 1
			tickMs = tickDelay(ui.score.value)
			tickHaptic()
			spawnFood()
			ui.update()
		}

		draw()
	}

	/** The upstream loop is `delay(tickMs); tick()` and never stops. */
	const frame = (now: number) => {
		frameHandle = window.requestAnimationFrame(frame)
		if (!nextTickAt) nextTickAt = now + tickMs
		if (now < nextTickAt) return
		tick()
		nextTickAt = now + tickMs
	}

	const onDirectionalInput = (event: Event) => {
		const button = (event.target as HTMLElement | null)?.closest<HTMLElement>(
			'[data-snake-dir]',
		)
		if (!button) return
		const value = button.dataset.snakeDir
		if (
			value === 'up' ||
			value === 'down' ||
			value === 'left' ||
			value === 'right'
		)
			swipe(value)
	}

	const onKeyDown = (event: KeyboardEvent) => {
		const key = event.key.toLowerCase()
		const nextDirection = KEY_DIRECTIONS[key]

		if (nextDirection) {
			event.preventDefault()
			swipe(nextDirection)
			return
		}

		if (key === ' ' || key === 'p') {
			event.preventDefault()
			if (ui.round.isPaused) ui.resume()
			else ui.pause()
			return
		}

		if (key === 'r') {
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
			swipe(deltaX > 0 ? 'right' : 'left')
		} else {
			swipe(deltaY > 0 ? 'down' : 'up')
		}
	}

	const onPointerCancel = () => {
		swipeStart = null
	}

	ui.frame.addEventListener('keydown', onKeyDown)
	ui.frame.addEventListener('pointerdown', onPointerDown)
	ui.frame.addEventListener('pointerup', onPointerUp)
	ui.frame.addEventListener('pointercancel', onPointerCancel)
	root.addEventListener('pointerdown', onDirectionalInput)
	root.addEventListener('click', onDirectionalInput)

	const resizeObserver = new ResizeObserver(() => {
		resizeCanvas()
		draw()
	})
	resizeObserver.observe(canvas)

	resizeCanvas()
	restart()
	frameHandle = window.requestAnimationFrame(frame)

	return () => {
		window.cancelAnimationFrame(frameHandle)
		resizeObserver.disconnect()
		ui.frame.removeEventListener('keydown', onKeyDown)
		ui.frame.removeEventListener('pointerdown', onPointerDown)
		ui.frame.removeEventListener('pointerup', onPointerUp)
		ui.frame.removeEventListener('pointercancel', onPointerCancel)
		root.removeEventListener('pointerdown', onDirectionalInput)
		root.removeEventListener('click', onDirectionalInput)
		ui.destroy()
		delete root.dataset.snakeReady
	}
}
