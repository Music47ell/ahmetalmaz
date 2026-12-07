/**
 * The started / over / paused flags every upstream round moves through.
 *
 * 2048 sets `started` on creation, Miner and Pairs set it on the first action,
 * Blocks and Bricks set it on their first gesture, and the action games set it
 * on their first tap. The shared shell only reads the flags.
 */
export class GameRound {
	isStarted = false
	isGameOver = false
	isPaused = false

	get isPlaying(): boolean {
		return this.isStarted && !this.isGameOver && !this.isPaused
	}

	start() {
		if (!this.isGameOver) this.isStarted = true
	}

	reset() {
		this.isStarted = false
		this.isGameOver = false
		this.isPaused = false
	}
}
