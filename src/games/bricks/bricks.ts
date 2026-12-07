/**
 * Browser port of BricksGame.kt from Morphe Manager.
 *
 * Upstream:
 * https://github.com/MorpheApp/morphe-manager/blob/main/app/src/main/java/app/morphe/manager/ui/screen/games/BricksGame.kt
 *
 * Original game and Kotlin source © 2026 Morphe, licensed GPL-3.0. This port is
 * an unofficial adaptation and is distributed under the same licence.
 *
 * Mirrors the Android state machine: a ball that sits on the paddle until the
 * player launches it, three lives, the flat brick grid, the paddle-angle bounce
 * and the score / wave rules of RoundGameState. Everything is a fraction of the
 * square board, as upstream.
 */

import { rewardHaptic, tickHaptic } from '../shared/haptics'
import { GameUi } from '../shared/ui'

const PADDLE_WIDTH = 0.22
const PADDLE_HEIGHT = 0.022
const PADDLE_Y = 0.93
const BALL_RADIUS = 0.016

const BRICK_ROWS = 5
const BRICK_COLS = 7
const BRICK_AREA_LEFT = 0.03
const BRICK_AREA_TOP = 0.1
const BRICK_ROW_HEIGHT = 0.05
const BRICK_GAP = 0.008

const BALL_SPEED_START = 0.62
const BALL_SPEED_PER_WAVE = 0.05
const BALL_SPEED_MAX = 1.05

// How far the bounce tilts when the ball lands on the very edge of the paddle.
const PADDLE_MAX_BOUNCE_RAD = 1.05

const BRICKS_LIVES = 3
const BRICK_POINTS = 10
const WAVE_BONUS = 50

const KEY_STEP = 0.04
const TAP_TRAVEL = 6

const COLORS = {
	background: '#101828',
	paddle: '#00afae',
	ball: '#f5f7fa',
} as const

// Warm at the top, cool at the bottom, so the rows read apart in monochrome.
const BRICK_COLORS = [
	'#ef5350',
	'#ffa726',
	'#fdd835',
	'#66bb6a',
	'#42a5f5',
] as const

const brickWidth = (): number => (1 - BRICK_AREA_LEFT * 2) / BRICK_COLS

const fullWave = (): boolean[] =>
	Array.from({ length: BRICK_ROWS * BRICK_COLS }, () => true)

const clamp = (value: number, min: number, max: number): number =>
	Math.max(min, Math.min(max, value))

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

export const mountBricks = (root: HTMLElement): (() => void) => {
	const canvas = root.querySelector<HTMLCanvasElement>('[data-bricks-canvas]')
	if (!canvas) return () => {}
	const ctx = canvas.getContext('2d')
	if (!ctx) return () => {}
	if (root.dataset.bricksReady === 'true') return () => {}
	root.dataset.bricksReady = 'true'

	let paddleX = 0.5
	let ballX = 0.5
	let ballY = PADDLE_Y - BALL_RADIUS
	let bricks = fullWave()
	let lives = BRICKS_LIVES
	let isLaunched = false
	let velocityX = 0
	let velocityY = 0
	let speed = BALL_SPEED_START
	let lastTickMs = 0

	let pointerId: number | null = null
	let pointerX = 0
	let pointerTravel = 0
	let frameHandle = 0

	let ui: GameUi

	const updateStats = () => ui.update([String(lives)])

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

		const columnWidth = brickWidth()
		for (let row = 0; row < BRICK_ROWS; row++) {
			for (let col = 0; col < BRICK_COLS; col++) {
				if (!bricks[row * BRICK_COLS + col]) continue
				const left =
					(BRICK_AREA_LEFT + col * columnWidth + BRICK_GAP / 2) * width
				const top =
					(BRICK_AREA_TOP + row * BRICK_ROW_HEIGHT + BRICK_GAP / 2) * height
				ctx.fillStyle = BRICK_COLORS[row] ?? BRICK_COLORS[0]
				roundedRect(
					ctx,
					left,
					top,
					(columnWidth - BRICK_GAP) * width,
					(BRICK_ROW_HEIGHT - BRICK_GAP) * height,
					width * 0.008,
				)
				ctx.fill()
			}
		}

		ctx.fillStyle = COLORS.paddle
		roundedRect(
			ctx,
			(paddleX - PADDLE_WIDTH / 2) * width,
			PADDLE_Y * height,
			PADDLE_WIDTH * width,
			PADDLE_HEIGHT * height,
			(PADDLE_HEIGHT * height) / 2,
		)
		ctx.fill()

		ctx.fillStyle = COLORS.ball
		ctx.beginPath()
		ctx.arc(ballX * width, ballY * height, BALL_RADIUS * width, 0, Math.PI * 2)
		ctx.fill()
	}

	const resetBall = () => {
		isLaunched = false
		paddleX = 0.5
		ballX = 0.5
		ballY = PADDLE_Y - BALL_RADIUS
		velocityX = 0
		velocityY = 0
	}

	const movePaddleBy = (delta: number) => {
		paddleX = clamp(paddleX + delta, PADDLE_WIDTH / 2, 1 - PADDLE_WIDTH / 2)
		if (!isLaunched) ballX = paddleX
	}

	const launch = () => {
		if (ui.round.isGameOver || isLaunched) return
		ui.round.start()
		isLaunched = true
		// Always upward, tilted just enough that the first brick is never straight overhead.
		velocityX = speed * 0.45
		velocityY = -speed * 0.89
		ui.update()
	}

	const nextWave = () => {
		ui.score.value += WAVE_BONUS
		rewardHaptic()
		speed = Math.min(speed + BALL_SPEED_PER_WAVE, BALL_SPEED_MAX)
		bricks = fullWave()
		resetBall()
		updateStats()
	}

	const loseLife = () => {
		lives -= 1
		if (lives <= 0) {
			updateStats()
			ui.endRound()
			return
		}
		resetBall()
		updateStats()
	}

	// Bricks are a flat grid, so the ball's own position tells which one it is inside.
	const hitBrick = (prevY: number) => {
		// Checked before the cast, which would fold a ball just outside the grid onto its first cell.
		const cellX = (ballX - BRICK_AREA_LEFT) / brickWidth()
		const cellY = (ballY - BRICK_AREA_TOP) / BRICK_ROW_HEIGHT
		if (cellX < 0 || cellY < 0) return
		const col = Math.floor(cellX)
		const row = Math.floor(cellY)
		if (col >= BRICK_COLS || row >= BRICK_ROWS) return
		const index = row * BRICK_COLS + col
		if (!bricks[index]) return

		const next = [...bricks]
		next[index] = false
		bricks = next
		ui.score.value += BRICK_POINTS

		// A ball already inside the brick's rows came in from the side,
		// so only then is the horizontal direction the one to flip.
		const rowTop = BRICK_AREA_TOP + row * BRICK_ROW_HEIGHT
		const enteredFromSide = prevY > rowTop && prevY < rowTop + BRICK_ROW_HEIGHT
		if (enteredFromSide) velocityX = -velocityX
		else velocityY = -velocityY

		if (bricks.every((brick) => !brick)) {
			nextWave()
		} else {
			tickHaptic()
			updateStats()
		}
	}

	const bouncePaddle = () => {
		if (velocityY <= 0) return
		const paddleTop = PADDLE_Y
		if (
			ballY + BALL_RADIUS < paddleTop ||
			ballY - BALL_RADIUS > paddleTop + PADDLE_HEIGHT
		)
			return
		const offset = (ballX - paddleX) / (PADDLE_WIDTH / 2)
		if (Math.abs(offset) > 1 + BALL_RADIUS / (PADDLE_WIDTH / 2)) return

		const angle = clamp(offset, -1, 1) * PADDLE_MAX_BOUNCE_RAD
		velocityX = speed * Math.sin(angle)
		velocityY = -speed * Math.cos(angle)
		ballY = paddleTop - BALL_RADIUS
	}

	const tick = (now: number) => {
		if (
			!ui.round.isStarted ||
			ui.round.isGameOver ||
			ui.round.isPaused ||
			!isLaunched
		)
			return
		const dt =
			lastTickMs === 0
				? 0.016
				: Math.min(Math.max(now - lastTickMs, 1), 50) / 1000
		lastTickMs = now

		const prevY = ballY
		ballX += velocityX * dt
		ballY += velocityY * dt

		if (ballX - BALL_RADIUS < 0) {
			ballX = BALL_RADIUS
			velocityX = Math.abs(velocityX)
		} else if (ballX + BALL_RADIUS > 1) {
			ballX = 1 - BALL_RADIUS
			velocityX = -Math.abs(velocityX)
		}
		if (ballY - BALL_RADIUS < 0) {
			ballY = BALL_RADIUS
			velocityY = Math.abs(velocityY)
		}

		hitBrick(prevY)
		bouncePaddle()

		if (ballY - BALL_RADIUS > 1) loseLife()
	}

	const restart = () => {
		bricks = fullWave()
		lives = BRICKS_LIVES
		speed = BALL_SPEED_START
		// GameScore.reset: commit the round being thrown away, then zero it.
		ui.score.reset()
		ui.round.reset()
		lastTickMs = 0
		resetBall()
		updateStats()
		draw()
	}

	ui = new GameUi(root, {
		slug: 'bricks',
		showPause: true,
		startText: 'Drag to aim, tap to launch',
		shouldShowStart: () => !isLaunched && !ui.round.isGameOver,
		onStartPrompt: () => launch(),
		onRestart: () => restart(),
		onResume: () => {
			lastTickMs = 0
		},
	})

	const onKeyDown = (event: KeyboardEvent) => {
		const key = event.key.toLowerCase()

		if (key === 'arrowleft' || key === 'a') {
			event.preventDefault()
			movePaddleBy(-KEY_STEP)
			return
		}

		if (key === 'arrowright' || key === 'd') {
			event.preventDefault()
			movePaddleBy(KEY_STEP)
			return
		}

		if (key === ' ' || key === 'arrowup') {
			event.preventDefault()
			launch()
			return
		}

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
		}
	}

	const onPointerDown = (event: PointerEvent) => {
		if (event.pointerType === 'mouse' && event.button !== 0) return
		pointerId = event.pointerId
		pointerX = event.clientX
		pointerTravel = 0
	}

	const onPointerMove = (event: PointerEvent) => {
		if (pointerId !== event.pointerId) return
		const rect = ui.frame.getBoundingClientRect()
		if (!rect.width) return
		const deltaX = event.clientX - pointerX
		pointerX = event.clientX
		pointerTravel += Math.abs(deltaX)
		movePaddleBy(deltaX / rect.width)
	}

	const onPointerUp = (event: PointerEvent) => {
		if (pointerId !== event.pointerId) return
		pointerId = null
		if (pointerTravel < TAP_TRAVEL && !isLaunched) launch()
	}

	const onPointerCancel = () => {
		pointerId = null
	}

	const frame = (now: number) => {
		frameHandle = window.requestAnimationFrame(frame)
		tick(now)
		draw()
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

	resizeCanvas()
	restart()
	frameHandle = window.requestAnimationFrame(frame)

	return () => {
		window.cancelAnimationFrame(frameHandle)
		resizeObserver.disconnect()
		ui.frame.removeEventListener('keydown', onKeyDown)
		ui.frame.removeEventListener('pointerdown', onPointerDown)
		ui.frame.removeEventListener('pointermove', onPointerMove)
		ui.frame.removeEventListener('pointerup', onPointerUp)
		ui.frame.removeEventListener('pointercancel', onPointerCancel)
		ui.destroy()
		delete root.dataset.bricksReady
	}
}
