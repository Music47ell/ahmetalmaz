/**
 * Browser port of FlappyGame.kt from Morphe Manager.
 *
 * Upstream:
 * https://github.com/MorpheApp/morphe-manager/blob/main/app/src/main/java/app/morphe/manager/ui/screen/games/FlappyGame.kt
 *
 * Original game and Kotlin source © 2026 Morphe, licensed GPL-3.0. This port is
 * an unofficial adaptation and is distributed under the same licence.
 *
 * Mirrors the Android state machine: a bird falling under gravity, pipes spawned
 * at a fixed spacing, the forgiving hit radius, the GameScore commit rules, and
 * the same palette and geometry.
 */

import { tickHaptic } from '../shared/haptics'
import { GameUi } from '../shared/ui'

// Bird is fixed at 22% from the left; Y coordinates are fractions of canvas height.
// X coordinates (pipes, BIRD_X) are fractions of canvas width.
const BIRD_X = 0.22
const BIRD_RADIUS = 0.05 // fraction of canvas height
const PIPE_WIDTH = 0.15 // fraction of canvas width
const PIPE_GAP = 0.3 // gap height as fraction of canvas height
const PIPE_SPEED = 0.32 // canvas-widths per second
const PIPE_SPACING = 0.64 // distance between consecutive pipe left edges
const GRAVITY = 2.0 // height-fraction per second squared
const TAP_IMPULSE = -0.65 // height-fraction per second, upward
// Collision radius is smaller than the visual radius to be forgiving.
const HIT_SHRINK = 0.75

const COLORS = {
	sky: '#70c5ce',
	ground: '#ded895',
	pipe: '#73c02a',
	pipeCap: '#5a9820',
	bird: '#fdd835',
	eye: '#ffffff',
	pupil: '#212121',
	beak: '#ff8f00',
} as const

interface FlappyPipe {
	x: number // left edge, fraction of canvas width
	gapCenter: number // gap center, fraction of canvas height
	passed: boolean
}

export const mountFlappy = (root: HTMLElement): (() => void) => {
	const canvas = root.querySelector<HTMLCanvasElement>('[data-flappy-canvas]')
	if (!canvas) return () => {}
	const ctx = canvas.getContext('2d')
	if (!ctx) return () => {}
	if (root.dataset.flappyReady === 'true') return () => {}
	root.dataset.flappyReady = 'true'

	let birdY = 0.45
	let velocity = 0
	let pipes: FlappyPipe[] = []
	let lastTickMs = 0
	let frameHandle = 0

	const ui = new GameUi(root, {
		slug: 'flappy',
		showPause: true,
		startText: 'Tap to fly',
		onStartPrompt: () => tap(),
		onRestart: () => restart(),
		onResume: () => {
			lastTickMs = 0
		},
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
		ctx.fillStyle = COLORS.sky
		ctx.fillRect(0, 0, width, height)

		const capH = height * 0.035
		const capExtra = width * 0.022

		// Ground strip.
		ctx.fillStyle = COLORS.ground
		ctx.fillRect(0, height * 0.94, width, height * 0.06)

		// Pipes.
		for (const pipe of pipes) {
			const left = pipe.x * width
			const pipeWidth = PIPE_WIDTH * width
			const gapTop = (pipe.gapCenter - PIPE_GAP / 2) * height
			const gapBottom = (pipe.gapCenter + PIPE_GAP / 2) * height

			// Top pipe body + cap.
			if (gapTop > 0) {
				ctx.fillStyle = COLORS.pipe
				ctx.fillRect(left, 0, pipeWidth, gapTop)
				ctx.fillStyle = COLORS.pipeCap
				ctx.fillRect(
					left - capExtra,
					gapTop - capH,
					pipeWidth + capExtra * 2,
					capH,
				)
			}

			// Bottom pipe body + cap.
			if (gapBottom < height) {
				ctx.fillStyle = COLORS.pipe
				ctx.fillRect(left, gapBottom, pipeWidth, height - gapBottom)
				ctx.fillStyle = COLORS.pipeCap
				ctx.fillRect(left - capExtra, gapBottom, pipeWidth + capExtra * 2, capH)
			}
		}

		// Bird.
		const bx = BIRD_X * width
		const by = birdY * height
		const br = BIRD_RADIUS * height
		const angle = Math.min(Math.max(velocity * 50, -25), 90)

		ctx.save()
		ctx.translate(bx, by)
		ctx.rotate((angle * Math.PI) / 180)

		ctx.fillStyle = COLORS.bird
		ctx.beginPath()
		ctx.arc(0, 0, br, 0, Math.PI * 2)
		ctx.fill()

		// Eye (white + pupil).
		ctx.fillStyle = COLORS.eye
		ctx.beginPath()
		ctx.arc(br * 0.3, -br * 0.15, br * 0.38, 0, Math.PI * 2)
		ctx.fill()

		ctx.fillStyle = COLORS.pupil
		ctx.beginPath()
		ctx.arc(br * 0.38, -br * 0.15, br * 0.2, 0, Math.PI * 2)
		ctx.fill()

		// Beak (right-pointing triangle).
		ctx.fillStyle = COLORS.beak
		ctx.beginPath()
		ctx.moveTo(br * 0.85, -br * 0.18)
		ctx.lineTo(br * 1.55, 0)
		ctx.lineTo(br * 0.85, br * 0.18)
		ctx.closePath()
		ctx.fill()

		ctx.restore()
	}

	/** FlappyGameState.tap: start the round and give the bird its first impulse. */
	function tap() {
		if (ui.round.isGameOver || ui.round.isPaused) return
		if (!ui.round.isStarted) ui.round.start()
		velocity = TAP_IMPULSE
		ui.update()
	}

	function restart() {
		birdY = 0.45
		velocity = 0
		pipes = []
		// GameScore.reset commits the round being thrown away, then zeroes it.
		ui.score.reset()
		ui.round.reset()
		lastTickMs = 0
		ui.update()
		draw()
	}

	/** FlappyGameState.tick: gravity, pipe spawning, scoring and collisions. */
	const tick = (now: number) => {
		if (!ui.round.isStarted || ui.round.isGameOver || ui.round.isPaused) return
		const dt =
			lastTickMs === 0
				? 0.016
				: Math.min(Math.max(now - lastTickMs, 1), 50) / 1000
		lastTickMs = now

		velocity += GRAVITY * dt
		birdY += velocity * dt

		// Ground and ceiling.
		if (birdY - BIRD_RADIUS < 0 || birdY + BIRD_RADIUS > 1) {
			ui.endRound()
			return
		}

		// Spawn once the previous pipe has moved far enough - keeps spacing
		// consistent at any frame rate.
		const lastPipe = pipes.at(-1)
		if (!lastPipe || lastPipe.x <= 1.05 - PIPE_SPACING) {
			// Gap center constrained to 0.26..0.64 so pipes are always passable.
			pipes.push({
				x: 1.05,
				gapCenter: Math.random() * 0.38 + 0.26,
				passed: false,
			})
		}

		const hitRadius = BIRD_RADIUS * HIT_SHRINK
		let hit = false
		let scored = false
		const nextPipes: FlappyPipe[] = []

		for (const pipe of pipes) {
			const nx = pipe.x - PIPE_SPEED * dt
			if (nx + PIPE_WIDTH < 0) continue

			const passed = pipe.passed || nx + PIPE_WIDTH < BIRD_X
			if (!pipe.passed && passed) {
				ui.score.value += 1
				tickHaptic()
				scored = true
			}

			if (BIRD_X + hitRadius > nx && BIRD_X - hitRadius < nx + PIPE_WIDTH) {
				const gapTop = pipe.gapCenter - PIPE_GAP / 2
				const gapBottom = pipe.gapCenter + PIPE_GAP / 2
				if (birdY - hitRadius < gapTop || birdY + hitRadius > gapBottom) {
					hit = true
				}
			}

			nextPipes.push({ x: nx, gapCenter: pipe.gapCenter, passed })
		}

		pipes = nextPipes

		if (hit) {
			ui.endRound()
			return
		}

		if (scored) ui.update()
	}

	/** The upstream loop runs every frame; tick() no-ops while paused or over. */
	const frame = (now: number) => {
		frameHandle = window.requestAnimationFrame(frame)
		tick(now)
		draw()
	}

	const onKeyDown = (event: KeyboardEvent) => {
		const key = event.key.toLowerCase()

		if (key === ' ' || key === 'arrowup' || key === 'w') {
			event.preventDefault()
			tap()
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
		const target = event.target
		if (target instanceof Element && target.closest('button')) return
		tap()
	}

	ui.frame.addEventListener('keydown', onKeyDown)
	ui.frame.addEventListener('pointerdown', onPointerDown)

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
		ui.destroy()
		delete root.dataset.flappyReady
	}
}
