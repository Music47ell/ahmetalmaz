/**
 * Browser port of DinoGame.kt from Morphe Manager.
 *
 * Upstream:
 * https://github.com/MorpheApp/morphe-manager/blob/main/app/src/main/java/app/morphe/manager/ui/screen/games/DinoGame.kt
 *
 * Original game and Kotlin source © 2026 Morphe, licensed GPL-3.0. This port is
 * an unofficial adaptation and is distributed under the same licence.
 *
 * Mirrors the Android state machine: one jump offset driven by gravity, cacti
 * that end the run, decorative clouds and seagulls, distance-based scoring with
 * a buzz every 100 points, and the same palette and geometry.
 */

import { rewardHaptic } from '../shared/haptics'
import { GameUi } from '../shared/ui'

// All positional constants are fractions of the canvas, as upstream.
const DINO_X = 0.12 // left edge of the dino
const DINO_W = 0.07 // width as a fraction of canvas width
const DINO_H = 0.13 // height as a fraction of canvas height
const GROUND_Y = 0.78 // y where the ground surface starts
const CACTUS_W = 0.06 // cactus width as a fraction of canvas width
const BASE_SPEED = 0.35 // canvas-widths per second at the start
const MAX_SPEED = 0.8 // upper speed cap
const GRAVITY = 2.8 // canvas-heights per second squared
const JUMP_VEL = 1.05 // upward velocity on tap (canvas-height per second)
const MILESTONE = 100 // score between the buzzes that mark the run

const COLORS = {
	background: '#f5f0e8',
	ground: '#eada90',
	groundLine: '#c8b060',
	cactus: '#3e7d40',
	body: '#424242',
	eye: '#212121',
	skyTop: '#5da0cf',
	skyHorizon: '#b4d6ec',
	cloud: '#ffffff',
	gull: '#4a7a99',
} as const

interface Obstacle {
	x: number // left edge, fraction of canvas width
	height: number // fraction of canvas height, 0.10..0.15
}

interface Seagull {
	x: number // left edge, fraction of canvas width
	y: number // centre y, fraction of canvas height
	wingPhase: number // 0..1, drives the wing animation
}

interface Cloud {
	x: number // centre x, fraction of canvas width
	y: number // centre y, fraction of canvas height
	scale: number // size multiplier
}

const circle = (
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	radius: number,
) => {
	ctx.beginPath()
	ctx.arc(x, y, radius, 0, Math.PI * 2)
	ctx.fill()
}

export const mountDino = (root: HTMLElement): (() => void) => {
	const canvas = root.querySelector<HTMLCanvasElement>('[data-dino-canvas]')
	if (!canvas) return () => {}
	const ctx = canvas.getContext('2d')
	if (!ctx) return () => {}
	if (root.dataset.dinoReady === 'true') return () => {}
	root.dataset.dinoReady = 'true'

	let dinoJump = 0 // upward offset from the ground, fraction of height
	let velocity = 0
	let obstacles: Obstacle[] = []
	let legPhase = 0
	let seagulls: Seagull[] = []
	let clouds: Cloud[] = []

	let lastTickMs = 0
	let lastObstacleMs = 0
	let distanceTraveled = 0
	let elapsedSec = 0
	let lastSeagullMs = 0
	let lastCloudMs = 0
	let frameHandle = 0

	let ui: GameUi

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

		const gy = GROUND_Y * height
		ctx.clearRect(0, 0, width, height)

		// Sky gradient down to the ground.
		const sky = ctx.createLinearGradient(0, 0, 0, gy)
		sky.addColorStop(0, COLORS.skyTop)
		sky.addColorStop(1, COLORS.skyHorizon)
		ctx.fillStyle = sky
		ctx.fillRect(0, 0, width, gy)

		// Ground and its line.
		ctx.fillStyle = COLORS.ground
		ctx.fillRect(0, gy, width, height - gy)
		ctx.strokeStyle = COLORS.groundLine
		ctx.lineWidth = 2
		ctx.beginPath()
		ctx.moveTo(0, gy)
		ctx.lineTo(width, gy)
		ctx.stroke()

		// Clouds.
		ctx.fillStyle = COLORS.cloud
		for (const cloud of clouds) {
			const cx = cloud.x * width
			const cy = cloud.y * height
			const r = cloud.scale * width * 0.055
			circle(ctx, cx, cy, r)
			circle(ctx, cx - r * 0.85, cy + r * 0.15, r * 0.72)
			circle(ctx, cx + r * 0.85, cy + r * 0.15, r * 0.72)
			circle(ctx, cx - r * 0.42, cy - r * 0.22, r * 0.6)
			circle(ctx, cx + r * 0.55, cy - r * 0.18, r * 0.55)
		}

		// Seagulls: V-shaped birds with animated wings.
		ctx.strokeStyle = COLORS.gull
		ctx.lineWidth = height * 0.006
		for (const gull of seagulls) {
			const gx = gull.x * width
			const sy = gull.y * height
			const span = width * 0.028
			const p = gull.wingPhase
			const dip = p < 0.5 ? p * 2 : 2 - p * 2 // 0 -> 1 -> 0 per cycle
			const tipY = sy - span * 0.55 * dip
			ctx.beginPath()
			ctx.moveTo(gx - span, tipY)
			ctx.lineTo(gx, sy)
			ctx.lineTo(gx + span, tipY)
			ctx.stroke()
		}

		// Obstacles (cacti).
		ctx.fillStyle = COLORS.cactus
		for (const obstacle of obstacles) {
			const ox = obstacle.x * width
			const ow = CACTUS_W * width
			const oh = obstacle.height * height
			// Trunk
			ctx.fillRect(ox + ow * 0.35, gy - oh, ow * 0.3, oh)
			// Left arm
			ctx.fillRect(ox, gy - oh * 0.62, ow * 0.37, oh * 0.18)
			// Right arm
			ctx.fillRect(ox + ow * 0.63, gy - oh * 0.52, ow * 0.37, oh * 0.18)
		}

		// Dino.
		const dx = DINO_X * width
		const dy = (GROUND_Y - DINO_H) * height - dinoJump * height
		const dw = DINO_W * width
		const dh = DINO_H * height
		const dinoBottom = dy + dh

		ctx.fillStyle = COLORS.body
		// Tail
		ctx.fillRect(dx, dy + dh * 0.33, dw * 0.16, dh * 0.18)
		ctx.fillRect(dx, dy + dh * 0.49, dw * 0.1, dh * 0.14)
		// Body
		ctx.fillRect(dx + dw * 0.05, dy + dh * 0.44, dw * 0.68, dh * 0.35)
		// Neck
		ctx.fillRect(dx + dw * 0.38, dy + dh * 0.26, dw * 0.2, dh * 0.22)
		// Head
		ctx.fillRect(dx + dw * 0.34, dy, dw * 0.66, dh * 0.3)
		// Upper jaw
		ctx.fillRect(dx + dw * 0.6, dy + dh * 0.28, dw * 0.4, dh * 0.11)
		// Lower jaw
		ctx.fillRect(dx + dw * 0.65, dy + dh * 0.37, dw * 0.27, dh * 0.09)
		// Eye sclera, punched out in the field colour
		ctx.fillStyle = COLORS.background
		circle(ctx, dx + dw * 0.81, dy + dh * 0.1, dw * 0.105)
		// Eye pupil
		ctx.fillStyle = COLORS.eye
		circle(ctx, dx + dw * 0.83, dy + dh * 0.11, dw * 0.065)
		// Tiny T. rex arm
		ctx.fillStyle = COLORS.body
		ctx.fillRect(dx + dw * 0.51, dy + dh * 0.57, dw * 0.15, dh * 0.1)
		ctx.fillRect(dx + dw * 0.6, dy + dh * 0.65, dw * 0.12, dh * 0.07)

		// Legs: thick rectangles with forward-extending feet.
		const legW = dw * 0.19
		const legH = dh * 0.27
		const footW = dw * 0.27
		const footH = dh * 0.1
		const backLegX = dx + dw * 0.12
		const frontLegX = dx + dw * 0.34
		if (dinoJump > 0) {
			ctx.fillRect(backLegX, dinoBottom - legH, legW, legH - footH)
			ctx.fillRect(backLegX, dinoBottom - footH, footW, footH)
			ctx.fillRect(
				frontLegX,
				dinoBottom - legH * 0.82,
				legW,
				legH * 0.82 - footH,
			)
			ctx.fillRect(frontLegX, dinoBottom - footH, footW, footH)
		} else {
			const backRaise = legPhase === 1 ? dh * 0.12 : 0
			const frontRaise = legPhase === 0 ? dh * 0.12 : 0
			ctx.fillRect(backLegX, dinoBottom - legH - backRaise, legW, legH - footH)
			ctx.fillRect(backLegX, dinoBottom - footH - backRaise, footW, footH)
			ctx.fillRect(
				frontLegX,
				dinoBottom - legH - frontRaise,
				legW,
				legH - footH,
			)
			ctx.fillRect(frontLegX, dinoBottom - footH - frontRaise, footW, footH)
		}
	}

	const tick = (nowMs: number) => {
		if (!ui.round.isStarted || ui.round.isGameOver || ui.round.isPaused) return
		const dt =
			lastTickMs === 0
				? 0.016
				: Math.min(Math.max(nowMs - lastTickMs, 1), 50) / 1000
		lastTickMs = nowMs
		elapsedSec += dt

		const speed = Math.min(BASE_SPEED + elapsedSec * 0.03, MAX_SPEED)
		distanceTraveled += speed * dt
		const previous = ui.score.value
		ui.score.value = Math.floor(distanceTraveled * 100)
		if (
			Math.floor(ui.score.value / MILESTONE) > Math.floor(previous / MILESTONE)
		) {
			rewardHaptic()
		}
		if (ui.score.value !== previous) ui.update()

		// Leg animation when on the ground.
		if (dinoJump === 0) legPhase = Math.floor((nowMs / 150) % 2)

		// Jump physics: velocity is upward (positive), gravity reduces it.
		if (dinoJump > 0 || velocity > 0) {
			velocity -= GRAVITY * dt
			dinoJump = Math.max(0, dinoJump + velocity * dt)
			if (dinoJump === 0) velocity = 0
		}

		// Spawn obstacles at decreasing intervals as the run progresses.
		if (lastObstacleMs === 0) lastObstacleMs = nowMs
		const spawnGap = Math.max(1400, Math.trunc(2800 - elapsedSec * 30))
		if (nowMs - lastObstacleMs >= spawnGap) {
			obstacles = [
				...obstacles,
				{ x: 1.02, height: Math.random() * 0.05 + 0.1 },
			]
			lastObstacleMs = nowMs
		}

		// Move obstacles and check collision, all in canvas-fraction space.
		const dinoLeft = DINO_X + DINO_W * 0.1
		const dinoRight = DINO_X + DINO_W * 0.9
		const dinoBottom = GROUND_Y - dinoJump - DINO_H * 0.1
		let hit = false
		const moved: Obstacle[] = []
		for (const obstacle of obstacles) {
			const nx = obstacle.x - speed * dt
			if (nx + CACTUS_W <= 0) continue
			if (
				dinoRight > nx &&
				dinoLeft < nx + CACTUS_W &&
				dinoBottom > GROUND_Y - obstacle.height
			) {
				hit = true
			}
			moved.push({ x: nx, height: obstacle.height })
		}
		obstacles = moved

		// Clouds: slow decorative background elements.
		if (lastCloudMs === 0) lastCloudMs = nowMs
		const movedClouds: Cloud[] = []
		for (const cloud of clouds) {
			const nx = cloud.x - speed * 0.15 * dt
			if (nx + cloud.scale * 0.22 < 0) continue
			movedClouds.push({ x: nx, y: cloud.y, scale: cloud.scale })
		}
		clouds = movedClouds
		if (nowMs - lastCloudMs >= 7000) {
			clouds = [
				...clouds,
				{
					x: 1.08,
					y: Math.random() * 0.2 + 0.04,
					scale: Math.random() * 0.45 + 0.65,
				},
			]
			lastCloudMs = nowMs
		}

		// Seagulls: occasional birds flying past in the sky.
		const movedGulls: Seagull[] = []
		for (const gull of seagulls) {
			const nx = gull.x - speed * 0.65 * dt
			if (nx < -0.12) continue
			movedGulls.push({
				x: nx,
				y: gull.y,
				wingPhase: (gull.wingPhase + dt * 2.5) % 1,
			})
		}
		seagulls = movedGulls
		if (lastSeagullMs === 0) lastSeagullMs = nowMs
		const seagullGap = Math.max(2500, Math.trunc(5000 - elapsedSec * 20))
		if (nowMs - lastSeagullMs >= seagullGap) {
			seagulls = [
				...seagulls,
				{
					x: 1.05,
					y: Math.random() * 0.28 + 0.04,
					wingPhase: 0,
				},
			]
			lastSeagullMs = nowMs
		}

		draw()
		if (hit) ui.endRound()
	}

	const restart = () => {
		dinoJump = 0
		velocity = 0
		obstacles = []
		ui.score.reset()
		ui.round.reset()
		lastTickMs = 0
		lastObstacleMs = 0
		distanceTraveled = 0
		elapsedSec = 0
		legPhase = 0
		seagulls = []
		clouds = [
			{
				x: 0.25,
				y: Math.random() * 0.16 + 0.04,
				scale: Math.random() * 0.4 + 0.7,
			},
			{
				x: 0.68,
				y: Math.random() * 0.16 + 0.04,
				scale: Math.random() * 0.4 + 0.7,
			},
		]
		lastSeagullMs = 0
		lastCloudMs = 0
		ui.update()
		draw()
	}

	/** DinoGameState.tap: start the run and jump if the dino is on the ground. */
	const tap = () => {
		if (ui.round.isGameOver || ui.round.isPaused) return
		if (!ui.round.isStarted) {
			ui.round.start()
			ui.update()
		}
		if (dinoJump === 0) velocity = JUMP_VEL
	}

	ui = new GameUi(root, {
		slug: 'dino',
		showPause: true,
		startText: 'Tap to run',
		onStartPrompt: () => tap(),
		onRestart: () => restart(),
		onResume: () => {
			lastTickMs = 0
		},
	})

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
		const target = event.target as HTMLElement | null
		if (target?.closest('button')) return
		tap()
	}

	const frame = (now: number) => {
		frameHandle = window.requestAnimationFrame(frame)
		tick(now)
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
		delete root.dataset.dinoReady
	}
}
