import { gameOverHaptic } from './haptics'
import { GameRound } from './round'
import { GameScore } from './score'

export interface GameUiOptions {
	slug: string
	showPause: boolean
	startText: string | null
	/** Bricks uses this: the prompt comes back after a lost life. */
	shouldShowStart?: () => boolean
	/** The prompt was clicked: act like the game's tap/launch/start gesture. */
	onStartPrompt: () => void
	/** Reset the board, commit through GameScore.reset and call ui.update. */
	onRestart: () => void
	onPause?: () => void
	onResume?: () => void
	onDeactivate?: () => void
}

/**
 * Binds the shared HUD, overlay, pause/restart buttons and lifecycle to one
 * game root. Games own their board and loop; this owns the score, the record
 * rules and the stopped-round UI.
 */
export class GameUi {
	readonly round = new GameRound()
	readonly score: GameScore
	readonly root: HTMLElement
	readonly frame: HTMLElement
	readonly canvas: HTMLCanvasElement | null

	private readonly options: GameUiOptions
	private readonly overlay: HTMLElement
	private readonly startButton: HTMLButtonElement
	private readonly statePanel: HTMLElement
	private readonly title: HTMLElement
	private readonly details: HTMLElement
	private readonly scoreLine: HTMLElement
	private readonly recordLine: HTMLElement
	private readonly actionButton: HTMLButtonElement
	private readonly actionLabel: HTMLElement
	private readonly retryIcon: HTMLElement
	private readonly playIcon: HTMLElement
	private readonly scoreOutput: HTMLElement
	private readonly bestOutput: HTMLElement
	private readonly bestTile: HTMLElement
	private readonly pauseButton: HTMLButtonElement | null
	private readonly restartButton: HTMLButtonElement
	private readonly statusOutput: HTMLElement
	private readonly statValues: HTMLElement[]
	private stats: string[] = []

	private readonly onVisibilityChange = () => {
		if (document.hidden) this.commitAndPause()
	}
	private readonly onPageHide = () => this.commitAndPause()
	private readonly onDeactivate = () => {
		this.commitAndPause()
		this.options.onDeactivate?.()
	}
	private readonly onStartClick = () => {
		this.options.onStartPrompt()
		this.focus()
	}
	private readonly onPauseClick = () => this.pause()
	private readonly onRestartClick = () => {
		this.options.onRestart()
		this.focus()
	}
	private readonly onActionClick = () => {
		if (this.round.isGameOver) {
			this.options.onRestart()
			this.focus()
		} else if (this.round.isPaused) {
			this.resume()
		}
	}
	private readonly onFramePointerDown = () => this.focus()

	constructor(root: HTMLElement, options: GameUiOptions) {
		this.root = root
		this.options = options
		this.score = new GameScore(`games:${options.slug}:best`)

		const requireEl = <T extends HTMLElement>(selector: string): T => {
			const element = root.querySelector<T>(selector)
			if (!element) {
				throw new Error(`Game ${options.slug}: missing ${selector}`)
			}
			return element
		}

		this.frame = requireEl<HTMLElement>('[data-game-frame]')
		this.overlay = requireEl<HTMLElement>('[data-game-overlay]')
		this.startButton = requireEl<HTMLButtonElement>('[data-game-start]')
		this.statePanel = requireEl<HTMLElement>('[data-game-state]')
		this.title = requireEl<HTMLElement>('[data-game-title]')
		this.details = requireEl<HTMLElement>('[data-game-details]')
		this.scoreLine = requireEl<HTMLElement>('[data-game-score-line]')
		this.recordLine = requireEl<HTMLElement>('[data-game-record-line]')
		this.actionButton = requireEl<HTMLButtonElement>('[data-game-action]')
		this.actionLabel = requireEl<HTMLElement>('[data-game-action-label]')
		this.retryIcon = requireEl<HTMLElement>('[data-game-icon-retry]')
		this.playIcon = requireEl<HTMLElement>('[data-game-icon-play]')
		this.scoreOutput = requireEl<HTMLElement>('[data-game-score]')
		this.bestOutput = requireEl<HTMLElement>('[data-game-best]')
		this.bestTile = requireEl<HTMLElement>('[data-game-best-tile]')
		this.restartButton = requireEl<HTMLButtonElement>('[data-game-restart]')
		this.statusOutput = requireEl<HTMLElement>('[data-game-status]')
		this.pauseButton = options.showPause
			? requireEl<HTMLButtonElement>('[data-game-pause]')
			: root.querySelector<HTMLButtonElement>('[data-game-pause]')
		this.statValues = [
			...root.querySelectorAll<HTMLElement>('[data-game-stat-value]'),
		]
		this.canvas = root.querySelector<HTMLCanvasElement>('[data-game-canvas]')

		this.startButton.addEventListener('click', this.onStartClick)
		this.actionButton.addEventListener('click', this.onActionClick)
		this.pauseButton?.addEventListener('click', this.onPauseClick)
		this.restartButton.addEventListener('click', this.onRestartClick)
		this.frame.addEventListener('pointerdown', this.onFramePointerDown)
		document.addEventListener('visibilitychange', this.onVisibilityChange)
		window.addEventListener('pagehide', this.onPageHide)
		root.addEventListener('game:deactivate', this.onDeactivate)

		this.startButton.textContent = options.startText ?? ''
	}

	get isPlaying(): boolean {
		return this.round.isPlaying
	}

	focus() {
		this.frame.focus({ preventScroll: true })
	}

	announce(message: string) {
		this.statusOutput.textContent = message
	}

	/** Pauses a live round without committing, like the app's pause action. */
	pause() {
		if (!this.round.isStarted || this.round.isGameOver) return
		this.round.isPaused = true
		this.options.onPause?.()
		this.update()
		this.announce('Game paused.')
	}

	resume() {
		if (!this.round.isPaused) return
		this.round.isPaused = false
		this.options.onResume?.()
		this.update()
		this.focus()
		this.announce('Game resumed.')
	}

	/** Ends the round: commits the record and shows the game-over panel. */
	endRound() {
		this.score.commit()
		this.round.isGameOver = true
		gameOverHaptic()
		this.update()
		this.announce(
			this.score.isNewRecord
				? `Game over. New record: ${this.score.value} points.`
				: `Game over. Score: ${this.score.value} points. Best: ${this.score.high} points.`,
		)
	}

	/** The app's pauseActiveGame: save the round, then wait paused. */
	commitAndPause() {
		this.score.commit()
		if (this.round.isStarted && !this.round.isGameOver) {
			this.round.isPaused = true
			this.options.onPause?.()
		}
		this.update()
	}

	/**
	 * Refreshes score, best tile, stats, overlay and controls. Games pass their
	 * stat values when those change; the last values are kept across updates.
	 */
	update(stats?: string[]) {
		if (stats) this.stats = stats

		this.scoreOutput.textContent = String(this.score.value)
		this.bestOutput.textContent = String(this.score.best)
		this.bestTile.dataset.highlight = this.score.isNewRecord ? 'true' : 'false'

		for (const [index, element] of this.statValues.entries()) {
			element.textContent = this.stats[index] ?? ''
		}

		if (this.pauseButton) {
			this.pauseButton.disabled = !this.round.isPlaying
		}

		this.updateOverlay()
	}

	private updateOverlay() {
		if (this.round.isGameOver) {
			this.overlay.hidden = false
			this.startButton.hidden = true
			this.statePanel.hidden = false
			this.details.hidden = false
			this.title.textContent = 'Game Over'
			this.scoreLine.textContent = `Score ${this.score.value}`
			this.recordLine.textContent = this.score.isNewRecord
				? 'New record!'
				: `Best ${this.score.high}`
			this.recordLine.dataset.newRecord = this.score.isNewRecord
				? 'true'
				: 'false'
			this.actionButton.dataset.gameAction = 'restart'
			this.actionLabel.textContent = 'Try Again'
			this.retryIcon.classList.remove('hidden')
			this.playIcon.classList.add('hidden')
			return
		}

		if (this.round.isPaused) {
			this.overlay.hidden = false
			this.startButton.hidden = true
			this.statePanel.hidden = false
			this.details.hidden = true
			this.title.textContent = 'Paused'
			this.actionButton.dataset.gameAction = 'resume'
			this.actionLabel.textContent = 'Continue'
			this.retryIcon.classList.add('hidden')
			this.playIcon.classList.remove('hidden')
			return
		}

		const showStart =
			this.options.startText !== null &&
			(this.options.shouldShowStart?.() ?? !this.round.isStarted)

		if (showStart) {
			this.overlay.hidden = false
			this.startButton.hidden = false
			this.startButton.textContent = this.options.startText ?? ''
			this.statePanel.hidden = true
			return
		}

		this.statePanel.hidden = true
		this.overlay.hidden = true
	}

	destroy() {
		this.startButton.removeEventListener('click', this.onStartClick)
		this.actionButton.removeEventListener('click', this.onActionClick)
		this.pauseButton?.removeEventListener('click', this.onPauseClick)
		this.restartButton.removeEventListener('click', this.onRestartClick)
		this.frame.removeEventListener('pointerdown', this.onFramePointerDown)
		document.removeEventListener('visibilitychange', this.onVisibilityChange)
		window.removeEventListener('pagehide', this.onPageHide)
		this.root.removeEventListener('game:deactivate', this.onDeactivate)
	}
}
