// Copyright 2014 The Chromium Authors
// Use of this source code is governed by a BSD-style license that can be
// found in the Chromium LICENSE file.
//
// Browser port of the T-Rex Runner from Chromium's offline network error page.
// Upstream:
// https://github.com/chromium/chromium/tree/main/components/neterror/resources/dino_game
//
// The game uses Chromium's 2x sprite sheet and sounds from the same directory.
// It is an unofficial web adaptation; the original is licensed BSD 3-Clause.

const WORLD_WIDTH = 600
const WORLD_HEIGHT = 150
const FPS = 60
const MS_PER_FRAME = 1000 / FPS
const BOTTOM_PAD = 10
const DINO_WIDTH = 44
const DINO_HEIGHT = 47
const DUCK_WIDTH = 59
const DINO_GROUND = WORLD_HEIGHT - DINO_HEIGHT - BOTTOM_PAD
const DINO_START_X = 50
const SPEED_START = 6
const MAX_SPEED = 13
const ACCELERATION = 0.001
const CLEAR_TIME = 3000
const GAP_COEFFICIENT = 0.6
const MAX_GAP_COEFFICIENT = 1.5
const MAX_OBSTACLE_LENGTH = 3
const MAX_OBSTACLE_DUPLICATION = 2
const INVERT_DISTANCE = 700
const INVERT_FADE_DURATION = 12000
const SCORE_COEFFICIENT = 0.025
const SPRITE_SCALE = 2

const SPRITE = {
	tRex: { x: 1678, y: 2 },
	text: { x: 1294, y: 2 },
	restart: { x: 2, y: 130 },
	cactusSmall: { x: 446, y: 2 },
	cactusLarge: { x: 652, y: 2 },
	pterodactyl: { x: 260, y: 2 },
	cloud: { x: 166, y: 2 },
	horizon: { x: 2, y: 104 },
	moon: { x: 954, y: 2 },
	star: { x: 1276, y: 2 },
} as const

const SPRITE_URL = '/games/chrome-dino/offline-sprite-2x.png'
const SOUNDS = {
	press: '/games/chrome-dino/button-press.mp3',
	hit: '/games/chrome-dino/hit.mp3',
	score: '/games/chrome-dino/score-reached.mp3',
} as const

type Phase = 'waiting' | 'running' | 'crashed'
type DinoStatus = 'waiting' | 'running' | 'jumping' | 'ducking' | 'crashed'

interface Box {
	x: number
	y: number
	width: number
	height: number
}

interface ObstacleType {
	kind: 'cactusSmall' | 'cactusLarge' | 'pterodactyl'
	width: number
	height: number
	yPos: number | number[]
	multipleSpeed: number
	minGap: number
	minSpeed: number
	speedOffset?: number
	numFrames?: number
	frameRate?: number
	collisionBoxes: Box[]
}

interface Obstacle {
	type: ObstacleType
	size: number
	x: number
	y: number
	width: number
	gap: number
	speedOffset: number
	collisionBoxes: Box[]
	frame: number
	timer: number
	remove: boolean
	followingCreated: boolean
}

interface Cloud {
	x: number
	y: number
	gap: number
}

interface HorizonLine {
	x: number
	source: number
}

interface Dino {
	x: number
	y: number
	status: DinoStatus
	frame: number
	animTimer: number
	msPerFrame: number
	jumping: boolean
	jumpVelocity: number
	reachedMinHeight: boolean
	speedDrop: boolean
	ducking: boolean
	jumpCount: number
	blinkTimer: number
	blinkOn: boolean
}

const OBSTACLE_TYPES: ObstacleType[] = [
	{
		kind: 'cactusSmall',
		width: 17,
		height: 35,
		yPos: 105,
		multipleSpeed: 4,
		minGap: 120,
		minSpeed: 0,
		collisionBoxes: [
			{ x: 0, y: 7, width: 5, height: 27 },
			{ x: 4, y: 0, width: 6, height: 34 },
			{ x: 10, y: 4, width: 7, height: 14 },
		],
	},
	{
		kind: 'cactusLarge',
		width: 25,
		height: 50,
		yPos: 90,
		multipleSpeed: 7,
		minGap: 120,
		minSpeed: 0,
		collisionBoxes: [
			{ x: 0, y: 12, width: 7, height: 38 },
			{ x: 8, y: 0, width: 7, height: 49 },
			{ x: 13, y: 10, width: 10, height: 38 },
		],
	},
	{
		kind: 'pterodactyl',
		width: 46,
		height: 40,
		yPos: [100, 75, 50],
		multipleSpeed: 999,
		minSpeed: 8.5,
		minGap: 150,
		speedOffset: 0.8,
		numFrames: 2,
		frameRate: 1000 / 6,
		collisionBoxes: [
			{ x: 15, y: 15, width: 16, height: 5 },
			{ x: 18, y: 21, width: 24, height: 6 },
			{ x: 2, y: 14, width: 4, height: 3 },
			{ x: 6, y: 10, width: 4, height: 7 },
			{ x: 10, y: 8, width: 6, height: 9 },
		],
	},
]

const RUNNING_BOXES: Box[] = [
	{ x: 22, y: 0, width: 17, height: 16 },
	{ x: 1, y: 18, width: 30, height: 9 },
	{ x: 10, y: 35, width: 14, height: 8 },
	{ x: 1, y: 24, width: 29, height: 5 },
	{ x: 5, y: 30, width: 21, height: 4 },
	{ x: 9, y: 34, width: 15, height: 4 },
]
const DUCKING_BOXES: Box[] = [{ x: 1, y: 18, width: 55, height: 25 }]

const DINO_FRAMES: Record<DinoStatus, { frames: number[]; ms: number }> = {
	waiting: { frames: [0, 44], ms: 1000 / 3 },
	running: { frames: [88, 132], ms: 1000 / 12 },
	jumping: { frames: [0], ms: 1000 / 60 },
	ducking: { frames: [264, 323], ms: 1000 / 8 },
	crashed: { frames: [220], ms: 1000 / 60 },
}

const RANDOM_CLOUD_GAP_MIN = 100
const RANDOM_CLOUD_GAP_MAX = 400
const CLOUD_HEIGHT = 14
const CLOUD_WIDTH = 46
const CLOUD_MIN_SKY = 30
const CLOUD_MAX_SKY = 71
const MAX_CLOUDS = 6
const CLOUD_FREQUENCY = 0.5
const BG_CLOUD_SPEED = 0.2

const MOON_PHASES = [140, 120, 100, 60, 40, 20, 0]
const NIGHT_FADE_SPEED = 0.035
const MOON_WIDTH = 20
const MOON_HEIGHT = 40
const MOON_SPEED = 0.25
const STAR_COUNT = 2
const STAR_SIZE = 9
const STAR_SPEED = 0.3
const STAR_MAX_Y = 70

const HIGH_SCORE_KEY = 'games:chrome-dino:best'

interface Night {
	phase: number
	opacity: number
	x: number
	y: number
	stars: { x: number; y: number; sourceY: number }[]
	drawStars: boolean
}

const clamp = (value: number, min: number, max: number): number =>
	Math.max(min, Math.min(max, value))

const randomInt = (min: number, max: number): number =>
	min + Math.floor(Math.random() * (max - min + 1))

const readHighScore = (): number => {
	try {
		const value = Number.parseInt(
			window.localStorage.getItem(HIGH_SCORE_KEY) ?? '',
			10,
		)
		return Number.isFinite(value) && value > 0 ? value : 0
	} catch {
		return 0
	}
}

const writeHighScore = (value: number) => {
	try {
		window.localStorage.setItem(HIGH_SCORE_KEY, String(value))
	} catch {
		// Private mode or storage disabled: keep the score in memory only.
	}
}

const boxesOverlap = (a: Box, b: Box): boolean =>
	a.x < b.x + b.width &&
	a.x + a.width > b.x &&
	a.y < b.y + b.height &&
	a.y + a.height > b.y

export const mountChromeDino = (root: HTMLElement): (() => void) => {
	const stage = root.querySelector<HTMLElement>('[data-chrome-dino-stage]')
	const canvas = root.querySelector<HTMLCanvasElement>(
		'[data-chrome-dino-canvas]',
	)
	const jumpButton = root.querySelector<HTMLButtonElement>(
		'[data-chrome-dino-jump]',
	)
	const duckButton = root.querySelector<HTMLButtonElement>(
		'[data-chrome-dino-duck]',
	)
	const restartButton = root.querySelector<HTMLButtonElement>(
		'[data-chrome-dino-restart]',
	)
	const statusOutput = root.querySelector<HTMLElement>(
		'[data-chrome-dino-status]',
	)
	if (!stage || !canvas) return () => {}
	const ctx = canvas.getContext('2d')
	if (!ctx) return () => {}
	if (root.dataset.chromeDinoReady === 'true') return () => {}
	root.dataset.chromeDinoReady = 'true'

	const panel = root.closest<HTMLElement>('[data-game-panel]')
	const image = new Image()
	image.src = SPRITE_URL
	let imageReady = false
	let paused = true
	let disposed = false
	let raf = 0
	let lastTime = 0
	let phase: Phase = 'waiting'
	let intro = false
	let xInitial = 0
	let distance = 0
	let speed = SPEED_START
	let runningTime = 0
	let score = 0
	let highScore = readHighScore()
	let obstacles: Obstacle[] = []
	let clouds: Cloud[] = []
	let lines: HorizonLine[] = []
	let dino: Dino = makeDino(0, 'waiting')
	let night: Night = makeNight()
	let nightOn = false
	let nightTimer = 0
	let nightTrigger = false
	let gameOverTimer = 0
	let gameOverFrame = 0
	let crashedAt = 0
	let lastPlayedScore = -1
	let duckHeld = false
	let lineHistory: string[] = []

	const sounds = {
		press: new Audio(SOUNDS.press),
		hit: new Audio(SOUNDS.hit),
		score: new Audio(SOUNDS.score),
	}
	for (const sound of Object.values(sounds)) sound.preload = 'auto'

	const playSound = (sound: HTMLAudioElement) => {
		try {
			sound.currentTime = 0
			const promise = sound.play()
			if (promise) promise.catch(() => {})
		} catch {
			// Sound is an enhancement; the game runs without it.
		}
	}

	const vibrate = (duration: number) => {
		if (typeof navigator.vibrate !== 'function') return
		const activation = (
			navigator as Navigator & {
				userActivation?: { hasBeenActive: boolean }
			}
		).userActivation
		if (activation && !activation.hasBeenActive) return
		try {
			navigator.vibrate(duration)
		} catch {
			// Vibration is an enhancement.
		}
	}

	const announce = (message: string) => {
		if (statusOutput) statusOutput.textContent = message
	}

	const isPanelVisible = () => !panel?.hidden

	const startSpeed = (): number => {
		const width = canvas.clientWidth
		if (width && width < WORLD_WIDTH) {
			return Math.min(SPEED_START, (SPEED_START * width * 1.2) / WORLD_WIDTH)
		}
		return SPEED_START
	}

	function makeDino(x: number, status: DinoStatus): Dino {
		const frames = DINO_FRAMES[status]
		return {
			x,
			y: DINO_GROUND,
			status,
			frame: frames.frames[0] ?? 0,
			animTimer: 0,
			msPerFrame: frames.ms,
			jumping: false,
			jumpVelocity: 0,
			reachedMinHeight: false,
			speedDrop: false,
			ducking: false,
			jumpCount: 0,
			blinkTimer: 0,
			blinkOn: false,
		}
	}

	function makeNight(): Night {
		const stars = Array.from({ length: STAR_COUNT }, (_, index) => ({
			x: randomInt(
				(WORLD_WIDTH / STAR_COUNT) * index,
				(WORLD_WIDTH / STAR_COUNT) * (index + 1),
			),
			y: randomInt(0, STAR_MAX_Y),
			sourceY: SPRITE.star.y + STAR_SIZE * SPRITE_SCALE * index,
		}))
		return {
			phase: 0,
			opacity: 0,
			x: 0,
			y: 30,
			stars,
			drawStars: false,
		}
	}

	const setDinoStatus = (status: DinoStatus) => {
		const frames = DINO_FRAMES[status]
		dino.status = status
		dino.frame = frames.frames[0] ?? 0
		dino.animTimer = 0
		dino.msPerFrame = frames.ms
	}

	const drawSprite = (
		position: { x: number; y: number },
		sourceX: number,
		sourceY: number,
		sourceWidth: number,
		sourceHeight: number,
		targetX: number,
		targetY: number,
		targetWidth: number,
		targetHeight: number,
	) => {
		ctx.drawImage(
			image,
			position.x + sourceX * SPRITE_SCALE,
			position.y + sourceY * SPRITE_SCALE,
			sourceWidth * SPRITE_SCALE,
			sourceHeight * SPRITE_SCALE,
			targetX,
			targetY,
			targetWidth,
			targetHeight,
		)
	}

	const resize = () => {
		const width = canvas.clientWidth
		const height = canvas.clientHeight
		if (!width || !height) return
		const dpr = Math.min(window.devicePixelRatio || 1, 2)
		const pixelWidth = Math.round(width * dpr)
		const pixelHeight = Math.round(height * dpr)
		if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
			canvas.width = pixelWidth
			canvas.height = pixelHeight
		}
		ctx.setTransform(
			canvas.width / WORLD_WIDTH,
			0,
			0,
			canvas.height / WORLD_HEIGHT,
			0,
			0,
		)
		ctx.imageSmoothingEnabled = false
	}

	const resetLines = (source: number) => {
		lines = [
			{ x: 0, source },
			{ x: WORLD_WIDTH, source },
		]
	}

	const resetNight = () => {
		night = makeNight()
		nightOn = false
		nightTimer = 0
		nightTrigger = false
		canvas.style.filter = ''
	}

	const addCloud = () => {
		clouds.push({
			x: WORLD_WIDTH,
			y: randomInt(CLOUD_MIN_SKY, CLOUD_MAX_SKY),
			gap: randomInt(RANDOM_CLOUD_GAP_MIN, RANDOM_CLOUD_GAP_MAX),
		})
	}

	const resetClouds = () => {
		clouds = []
		addCloud()
	}

	const makeObstacle = (type: ObstacleType): Obstacle => {
		let size = randomInt(1, MAX_OBSTACLE_LENGTH)
		if (size > 1 && type.multipleSpeed > speed) size = 1
		const yPos = Array.isArray(type.yPos)
			? (type.yPos[randomInt(0, type.yPos.length - 1)] ?? type.yPos[0] ?? 0)
			: type.yPos
		const width = type.width * size
		const minGap = Math.round(width * speed + type.minGap * GAP_COEFFICIENT)
		const maxGap = Math.round(minGap * MAX_GAP_COEFFICIENT)
		const gap = randomInt(minGap, maxGap)
		const collisionBoxes = type.collisionBoxes.map((box) => ({ ...box }))
		if (size > 1 && collisionBoxes.length >= 3) {
			const first = collisionBoxes[0]
			const middle = collisionBoxes[1]
			const last = collisionBoxes[2]
			if (first && middle && last) {
				middle.width = width - first.width - last.width
				last.x = width - last.width
			}
		}
		return {
			type,
			size,
			x: WORLD_WIDTH + type.width,
			y: yPos,
			width,
			gap,
			speedOffset: type.speedOffset
				? Math.random() > 0.5
					? type.speedOffset
					: -type.speedOffset
				: 0,
			collisionBoxes,
			frame: 0,
			timer: 0,
			remove: false,
			followingCreated: false,
		}
	}

	const addObstacle = () => {
		for (let attempt = 0; attempt < 12; attempt++) {
			const type = OBSTACLE_TYPES[randomInt(0, OBSTACLE_TYPES.length - 1)]
			if (!type) return
			if (speed < type.minSpeed) continue
			if (
				lineHistory.length >= MAX_OBSTACLE_DUPLICATION &&
				lineHistory[0] === type.kind &&
				lineHistory[1] === type.kind
			) {
				continue
			}
			lineHistory.unshift(type.kind)
			lineHistory = lineHistory.slice(0, MAX_OBSTACLE_DUPLICATION)
			obstacles.push(makeObstacle(type))
			return
		}
	}

	const saveHighScore = () => {
		if (score > highScore) {
			highScore = score
			writeHighScore(highScore)
		}
	}

	const reset = (startRunning: boolean) => {
		saveHighScore()
		distance = 0
		speed = startSpeed()
		runningTime = 0
		score = 0
		obstacles = []
		lineHistory = []
		intro = false
		gameOverTimer = 0
		gameOverFrame = 0
		duckHeld = false
		lastPlayedScore = -1
		resetLines(SPRITE.horizon.x)
		resetNight()
		resetClouds()
		dino = makeDino(xInitial, 'running')
		phase = startRunning ? 'running' : 'waiting'
		if (!startRunning) {
			dino = makeDino(0, 'waiting')
			xInitial = 0
		}
		playSound(sounds.press)
		announce(startRunning ? 'Game started.' : 'Press Space or Up to start.')
		lastTime = 0
		draw()
	}

	const crash = () => {
		if (phase === 'crashed') return
		phase = 'crashed'
		crashedAt = performance.now()
		saveHighScore()
		setDinoStatus('crashed')
		dino.jumping = false
		dino.speedDrop = false
		gameOverTimer = 0
		gameOverFrame = 0
		playSound(sounds.hit)
		vibrate(200)
		announce(
			`Game over. Score ${score}. High score ${highScore}. Press Enter or tap to restart.`,
		)
		draw()
	}

	const setDuck = (ducking: boolean) => {
		if (ducking) {
			if (dino.status === 'ducking' || dino.status === 'crashed') return
			if (dino.jumping) {
				dino.speedDrop = true
				dino.jumpVelocity = 1
				return
			}
			dino.ducking = true
			setDinoStatus('ducking')
			return
		}
		dino.speedDrop = false
		if (dino.status === 'ducking') {
			dino.ducking = false
			setDinoStatus('running')
		}
	}

	const jump = () => {
		if (phase === 'crashed') return
		stage.focus({ preventScroll: true })
		if (phase === 'waiting') {
			phase = 'running'
			intro = true
			runningTime = 0
			distance = 0
			speed = startSpeed()
			score = 0
			obstacles = []
			lineHistory = []
			resetLines(SPRITE.horizon.x)
			resetNight()
			dino = makeDino(0, 'jumping')
			dino.jumping = true
			dino.jumpVelocity = -10 - speed / 10
			lastTime = 0
			playSound(sounds.press)
			announce('Game started.')
			schedule()
			return
		}
		if (dino.jumping || dino.ducking) return
		playSound(sounds.press)
		setDinoStatus('jumping')
		dino.jumping = true
		dino.jumpVelocity = -10 - speed / 10
		dino.reachedMinHeight = false
		dino.speedDrop = false
	}

	const endJump = () => {
		if (dino.reachedMinHeight && dino.jumpVelocity < -5) {
			dino.jumpVelocity = -5
		}
	}

	const updateJump = (dt: number) => {
		const framesElapsed = dt / MS_PER_FRAME
		if (dino.speedDrop) {
			dino.y += Math.round(dino.jumpVelocity * 3 * framesElapsed)
		} else {
			dino.y += Math.round(dino.jumpVelocity * framesElapsed)
		}
		dino.jumpVelocity += 0.6 * framesElapsed

		const minHeight = DINO_GROUND - 30
		if (dino.y < minHeight || dino.speedDrop) dino.reachedMinHeight = true
		if (dino.y < 30 || dino.speedDrop) endJump()

		if (dino.y > DINO_GROUND) {
			dino.y = DINO_GROUND
			dino.jumping = false
			dino.speedDrop = false
			dino.jumpVelocity = 0
			dino.jumpCount++
			setDinoStatus('running')
			if (duckHeld) setDuck(true)
		}
	}

	const updateDinoAnimation = (dt: number) => {
		if (dino.status === 'waiting') {
			dino.blinkTimer += dt
			if (!dino.blinkOn && dino.blinkTimer > 2200 + Math.random() * 5000) {
				dino.blinkOn = true
				dino.blinkTimer = 0
			} else if (dino.blinkOn && dino.blinkTimer > 160) {
				dino.blinkOn = false
				dino.blinkTimer = 0
			}
			return
		}
		dino.animTimer += dt
		const info = DINO_FRAMES[dino.status]
		if (dino.animTimer >= info.ms && info.frames.length > 1) {
			dino.animTimer = 0
			const index = info.frames.indexOf(dino.frame)
			dino.frame = info.frames[(index + 1) % info.frames.length] ?? dino.frame
		}
	}

	const updateLines = (dt: number) => {
		const increment = Math.floor(((speed * FPS) / 1000) * dt)
		const first = lines[0]
		const second = lines[1]
		if (!first || !second) return
		const pos = first.x <= 0 ? 0 : 1
		const line1 = lines[pos]
		const line2 = lines[pos === 0 ? 1 : 0]
		if (!line1 || !line2) return
		line1.x -= increment
		line2.x = line1.x + WORLD_WIDTH
		if (line1.x <= -WORLD_WIDTH) {
			line1.x += WORLD_WIDTH * 2
			line2.x = line1.x - WORLD_WIDTH
			line1.source =
				Math.random() > 0.5 ? SPRITE.horizon.x + 1202 : SPRITE.horizon.x
		}
	}

	const updateClouds = (dt: number) => {
		const elSpeed = (BG_CLOUD_SPEED / 1000) * dt * speed
		for (const cloud of clouds) cloud.x -= Math.ceil(elSpeed)
		clouds = clouds.filter((cloud) => cloud.x + CLOUD_WIDTH > 0)
		const last = clouds[clouds.length - 1]
		if (
			last &&
			clouds.length < MAX_CLOUDS &&
			WORLD_WIDTH - last.x > last.gap &&
			CLOUD_FREQUENCY > Math.random()
		) {
			addCloud()
		}
	}

	const updateObstacles = (dt: number) => {
		for (const obstacle of obstacles) {
			const obstacleSpeed = speed + obstacle.speedOffset
			obstacle.x -= Math.floor(((obstacleSpeed * FPS) / 1000) * dt)
			if (obstacle.type.numFrames && obstacle.type.frameRate) {
				obstacle.timer += dt
				if (obstacle.timer >= obstacle.type.frameRate) {
					obstacle.timer = 0
					obstacle.frame =
						obstacle.frame === obstacle.type.numFrames - 1
							? 0
							: obstacle.frame + 1
				}
			}
			if (obstacle.x + obstacle.width <= 0) obstacle.remove = true
		}
		obstacles = obstacles.filter((obstacle) => !obstacle.remove)

		if (obstacles.length > 0) {
			const last = obstacles[obstacles.length - 1]
			if (
				last &&
				!last.followingCreated &&
				last.x + last.width > 0 &&
				last.x + last.width + last.gap < WORLD_WIDTH
			) {
				addObstacle()
				last.followingCreated = true
			}
		} else {
			addObstacle()
		}
	}

	const collision = (): boolean => {
		const obstacle = obstacles[0]
		if (!obstacle) return false
		const dinoBox: Box = {
			x: dino.x + 1,
			y: dino.y + 1,
			width: DINO_WIDTH - 2,
			height: DINO_HEIGHT - 2,
		}
		const obstacleBox: Box = {
			x: obstacle.x + 1,
			y: obstacle.y + 1,
			width: obstacle.type.width * obstacle.size - 2,
			height: obstacle.type.height - 2,
		}
		if (!boxesOverlap(dinoBox, obstacleBox)) return false

		const dinoBoxes = dino.ducking ? DUCKING_BOXES : RUNNING_BOXES
		for (const source of dinoBoxes) {
			const adjustedDino: Box = {
				x: dinoBox.x + source.x,
				y: dinoBox.y + source.y,
				width: source.width,
				height: source.height,
			}
			for (const target of obstacle.collisionBoxes) {
				const adjustedObstacle: Box = {
					x: obstacleBox.x + target.x,
					y: obstacleBox.y + target.y,
					width: target.width,
					height: target.height,
				}
				if (boxesOverlap(adjustedDino, adjustedObstacle)) return true
			}
		}
		return false
	}

	const updateNight = (dt: number) => {
		if (nightTimer > INVERT_FADE_DURATION) {
			nightTimer = 0
			nightTrigger = false
			nightOn = false
			canvas.style.filter = ''
		} else if (nightTimer) {
			nightTimer += dt
		} else if (score > 0) {
			nightTrigger = score % INVERT_DISTANCE === 0
			if (nightTrigger) {
				nightTimer += dt
				nightOn = true
				canvas.style.filter = 'invert(1)'
			}
		}

		const activated = nightOn
		if (activated && night.opacity === 0) {
			night.phase = (night.phase + 1) % MOON_PHASES.length
		}
		if (activated && (night.opacity < 1 || night.opacity === 0)) {
			night.opacity += NIGHT_FADE_SPEED
		} else if (night.opacity > 0) {
			night.opacity -= NIGHT_FADE_SPEED
		}
		if (night.opacity > 0) {
			night.x = night.x < -MOON_WIDTH ? WORLD_WIDTH : night.x - MOON_SPEED
			for (const star of night.stars) {
				star.x = star.x < -MOON_WIDTH ? WORLD_WIDTH : star.x - STAR_SPEED
			}
		} else {
			night.opacity = 0
			night.stars = makeNight().stars
		}
		night.drawStars = true
	}

	const update = (dt: number) => {
		if (phase === 'waiting') {
			updateDinoAnimation(dt)
			return
		}
		if (phase === 'crashed') {
			gameOverTimer += dt
			if (gameOverFrame === 0 && gameOverTimer > 875) {
				gameOverFrame = 1
				gameOverTimer = 0
			} else if (gameOverFrame > 0 && gameOverTimer > 109) {
				gameOverTimer = 0
				gameOverFrame = gameOverFrame >= 7 ? 1 : gameOverFrame + 1
			}
			return
		}

		updateDinoAnimation(dt)
		if (dino.jumping) updateJump(dt)
		if (intro) {
			dino.x = Math.min(
				DINO_START_X,
				dino.x + Math.round((DINO_START_X / 1500) * dt),
			)
			if (dino.x >= DINO_START_X) {
				intro = false
				xInitial = DINO_START_X
			}
		}

		updateLines(dt)
		updateClouds(dt)
		runningTime += dt
		const hasObstacles = runningTime > CLEAR_TIME
		if (hasObstacles) updateObstacles(dt)

		if (hasObstacles && collision()) {
			crash()
			return
		}

		distance += (speed * dt) / MS_PER_FRAME
		const nextScore = Math.round(distance * SCORE_COEFFICIENT)
		if (nextScore !== score) {
			score = nextScore
			if (score % 100 === 0 && score !== lastPlayedScore) {
				lastPlayedScore = score
				playSound(sounds.score)
			}
		}
		speed = Math.min(MAX_SPEED, speed + ACCELERATION)
		updateNight(dt)
	}

	const drawDino = () => {
		const ducking = dino.ducking && dino.status !== 'crashed'
		const frame =
			dino.status === 'waiting' ? (dino.blinkOn ? 44 : 0) : dino.frame
		const sourceWidth = ducking ? DUCK_WIDTH : DINO_WIDTH
		drawSprite(
			SPRITE.tRex,
			frame,
			0,
			sourceWidth,
			DINO_HEIGHT,
			dino.x,
			dino.y,
			ducking ? DUCK_WIDTH : DINO_WIDTH,
			DINO_HEIGHT,
		)
	}

	const drawLines = () => {
		for (const line of lines) {
			ctx.drawImage(
				image,
				line.source,
				SPRITE.horizon.y,
				WORLD_WIDTH * SPRITE_SCALE,
				12 * SPRITE_SCALE,
				line.x,
				127,
				WORLD_WIDTH,
				12,
			)
		}
	}

	const drawClouds = () => {
		for (const cloud of clouds) {
			drawSprite(
				SPRITE.cloud,
				0,
				0,
				CLOUD_WIDTH,
				CLOUD_HEIGHT,
				cloud.x,
				cloud.y,
				CLOUD_WIDTH,
				CLOUD_HEIGHT,
			)
		}
	}

	const drawObstacles = () => {
		for (const obstacle of obstacles) {
			const position = SPRITE[obstacle.type.kind]
			const sourceWidth = obstacle.type.width * SPRITE_SCALE
			const sourceHeight = obstacle.type.height * SPRITE_SCALE
			const sourceX =
				sourceWidth * obstacle.size * (0.5 * (obstacle.size - 1)) +
				position.x +
				obstacle.frame * sourceWidth
			ctx.drawImage(
				image,
				sourceX,
				position.y,
				sourceWidth * obstacle.size,
				sourceHeight,
				obstacle.x,
				obstacle.y,
				obstacle.type.width * obstacle.size,
				obstacle.type.height,
			)
		}
	}

	const drawNight = () => {
		if (night.opacity <= 0) return
		ctx.save()
		ctx.globalAlpha = clamp(night.opacity, 0, 1)
		for (const star of night.stars) {
			ctx.drawImage(
				image,
				SPRITE.star.x,
				star.sourceY,
				STAR_SIZE * SPRITE_SCALE,
				STAR_SIZE * SPRITE_SCALE,
				Math.round(star.x),
				star.y,
				STAR_SIZE,
				STAR_SIZE,
			)
		}
		const moonWidth = night.phase === 3 ? MOON_WIDTH * 2 : MOON_WIDTH
		ctx.drawImage(
			image,
			SPRITE.moon.x + (MOON_PHASES[night.phase] ?? 0) * SPRITE_SCALE,
			SPRITE.moon.y,
			moonWidth * SPRITE_SCALE,
			MOON_HEIGHT * SPRITE_SCALE,
			Math.round(night.x),
			night.y,
			moonWidth,
			MOON_HEIGHT,
		)
		ctx.restore()
	}

	const drawDigit = (digit: number, x: number, y: number) => {
		ctx.drawImage(
			image,
			SPRITE.text.x + digit * 10 * SPRITE_SCALE,
			SPRITE.text.y,
			10 * SPRITE_SCALE,
			13 * SPRITE_SCALE,
			x,
			y,
			10,
			13,
		)
	}

	const drawScore = () => {
		const units = Math.max(5, String(score).length)
		const scoreX = WORLD_WIDTH - 11 * (units + 1)
		const highX = scoreX - units * 20
		const scoreString = String(score).padStart(units, '0')
		const highString = `HI ${String(highScore).padStart(units, '0')}`

		ctx.save()
		ctx.globalAlpha = 0.8
		for (let i = 0; i < highString.length; i++) {
			const character = highString[i]
			if (!character || character === ' ') continue
			const digit =
				character === 'H' ? 10 : character === 'I' ? 11 : Number(character)
			if (Number.isFinite(digit)) drawDigit(digit, highX + i * 11, 5)
		}
		ctx.restore()
		for (let i = 0; i < scoreString.length; i++) {
			const character = scoreString[i]
			if (character) drawDigit(Number(character), scoreX + i * 11, 5)
		}
	}

	const drawGameOver = () => {
		const centerX = WORLD_WIDTH / 2
		ctx.drawImage(
			image,
			SPRITE.text.x,
			SPRITE.text.y + 13 * SPRITE_SCALE,
			191 * SPRITE_SCALE,
			11 * SPRITE_SCALE,
			Math.round(centerX - 191 / 2),
			Math.round((WORLD_HEIGHT - 25) / 3),
			191,
			11,
		)
		const restartFrame = gameOverFrame * 36
		ctx.drawImage(
			image,
			SPRITE.restart.x + restartFrame * SPRITE_SCALE,
			SPRITE.restart.y,
			36 * SPRITE_SCALE,
			32 * SPRITE_SCALE,
			Math.round(centerX - 16),
			WORLD_HEIGHT / 2,
			36,
			32,
		)
	}

	const draw = () => {
		root.dataset.chromeDinoPhase = phase
		root.dataset.chromeDinoScore = String(score)
		root.dataset.chromeDinoHigh = String(highScore)
		if (!imageReady) return
		ctx.clearRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT)
		ctx.fillStyle = '#f7f7f7'
		ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT)
		drawLines()
		drawClouds()
		drawNight()
		drawObstacles()
		drawDino()
		drawScore()
		if (phase === 'crashed') drawGameOver()
	}

	const schedule = () => {
		if (disposed || paused || raf || !imageReady) return
		raf = window.requestAnimationFrame(frame)
	}

	const frame = (now: number) => {
		raf = 0
		if (disposed || paused) return
		const dt = lastTime ? Math.min(now - lastTime, 50) : MS_PER_FRAME
		lastTime = now
		update(dt)
		draw()
		schedule()
	}

	const pause = () => {
		if (paused) return
		paused = true
		if (raf) window.cancelAnimationFrame(raf)
		raf = 0
		lastTime = 0
	}

	const resume = () => {
		if (!isPanelVisible()) return
		paused = false
		lastTime = 0
		schedule()
	}

	const restart = () => {
		if (phase === 'waiting') {
			reset(false)
			return
		}
		reset(true)
		schedule()
	}

	const onKeyDown = (event: KeyboardEvent) => {
		const key = event.key
		const lower = key.toLowerCase()
		if (key === ' ' || key === 'ArrowUp') {
			event.preventDefault()
			if (phase === 'crashed') {
				if (performance.now() - crashedAt > 1200) restart()
				return
			}
			jump()
			return
		}
		if (key === 'ArrowDown') {
			event.preventDefault()
			if (phase === 'running') {
				duckHeld = true
				setDuck(true)
			}
			return
		}
		if (key === 'Enter' || lower === 'r') {
			event.preventDefault()
			restart()
		}
	}

	const onKeyUp = (event: KeyboardEvent) => {
		if (event.key === ' ' || event.key === 'ArrowUp') {
			endJump()
		}
		if (event.key === 'ArrowDown') {
			duckHeld = false
			dino.speedDrop = false
			if (dino.status === 'ducking') setDuck(false)
		}
	}

	const onPointerDown = (event: PointerEvent) => {
		event.preventDefault()
		stage.focus({ preventScroll: true })
		if (phase === 'crashed') {
			restart()
			return
		}
		jump()
	}

	const onJumpButton = (event: PointerEvent) => {
		event.preventDefault()
		stage.focus({ preventScroll: true })
		if (phase === 'crashed') {
			restart()
			return
		}
		jump()
	}

	const onDuckButtonDown = (event: PointerEvent) => {
		event.preventDefault()
		if (phase !== 'running') return
		duckHeld = true
		setDuck(true)
	}

	const onDuckButtonUp = (event: PointerEvent) => {
		event.preventDefault()
		duckHeld = false
		dino.speedDrop = false
		if (dino.status === 'ducking') setDuck(false)
	}

	const onRestartClick = () => {
		restart()
		stage.focus({ preventScroll: true })
	}

	const onVisibilityChange = () => {
		if (document.hidden) {
			saveHighScore()
			pause()
		} else {
			resume()
		}
	}

	const onPageHide = () => {
		saveHighScore()
		pause()
	}

	const onDeactivate = () => {
		saveHighScore()
		pause()
	}

	const onActivate = () => {
		resume()
	}

	const resizeObserver = new ResizeObserver(() => {
		resize()
		draw()
	})
	resizeObserver.observe(canvas)

	image.addEventListener('load', () => {
		imageReady = true
		resize()
		if (isPanelVisible()) {
			paused = false
			schedule()
		}
		draw()
	})
	image.addEventListener('error', () => {
		announce('The Chrome Dino sprite sheet could not be loaded.')
	})

	stage.addEventListener('keydown', onKeyDown)
	stage.addEventListener('keyup', onKeyUp)
	stage.addEventListener('pointerdown', onPointerDown)
	jumpButton?.addEventListener('pointerdown', onJumpButton)
	duckButton?.addEventListener('pointerdown', onDuckButtonDown)
	duckButton?.addEventListener('pointerup', onDuckButtonUp)
	duckButton?.addEventListener('pointercancel', onDuckButtonUp)
	duckButton?.addEventListener('pointerleave', onDuckButtonUp)
	restartButton?.addEventListener('click', onRestartClick)
	document.addEventListener('visibilitychange', onVisibilityChange)
	window.addEventListener('pagehide', onPageHide)
	root.addEventListener('game:deactivate', onDeactivate)
	root.addEventListener('game:activate', onActivate)

	resetLines(SPRITE.horizon.x)
	resetClouds()
	if (isPanelVisible()) paused = false
	if (image.complete) {
		imageReady = true
		resize()
		draw()
		schedule()
	}

	return () => {
		disposed = true
		if (raf) window.cancelAnimationFrame(raf)
		resizeObserver.disconnect()
		stage.removeEventListener('keydown', onKeyDown)
		stage.removeEventListener('keyup', onKeyUp)
		stage.removeEventListener('pointerdown', onPointerDown)
		jumpButton?.removeEventListener('pointerdown', onJumpButton)
		duckButton?.removeEventListener('pointerdown', onDuckButtonDown)
		duckButton?.removeEventListener('pointerup', onDuckButtonUp)
		duckButton?.removeEventListener('pointercancel', onDuckButtonUp)
		duckButton?.removeEventListener('pointerleave', onDuckButtonUp)
		restartButton?.removeEventListener('click', onRestartClick)
		document.removeEventListener('visibilitychange', onVisibilityChange)
		window.removeEventListener('pagehide', onPageHide)
		root.removeEventListener('game:deactivate', onDeactivate)
		root.removeEventListener('game:activate', onActivate)
		delete root.dataset.chromeDinoReady
	}
}
