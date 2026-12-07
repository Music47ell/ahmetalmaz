/**
 * Shared score model, mirroring GameScore from MiniGameConfig.kt.
 *
 * `high` is the saved record, `value` the current round, and `roundStartHigh`
 * the record the round set out to beat. `best` is the live max of the first two,
 * and `isNewRecord` uses the third, exactly like the upstream class.
 */
export const readHighScore = (key: string): number => {
	try {
		const stored = Number.parseInt(window.localStorage.getItem(key) ?? '', 10)
		return Number.isFinite(stored) && stored > 0 ? stored : 0
	} catch {
		return 0
	}
}

export const writeHighScore = (key: string, value: number) => {
	try {
		window.localStorage.setItem(key, String(value))
	} catch {
		// Private mode or storage disabled: keep the score in memory only.
	}
}

export class GameScore {
	value = 0
	high: number
	private readonly key: string
	private roundStartHigh: number

	constructor(key: string) {
		this.key = key
		this.high = readHighScore(key)
		this.roundStartHigh = this.high
	}

	get best(): number {
		return Math.max(this.high, this.value)
	}

	get isNewRecord(): boolean {
		return this.value > this.roundStartHigh
	}

	/** Persists the round only when it beat the saved record. */
	commit() {
		if (this.value > this.high) {
			this.high = this.value
			writeHighScore(this.key, this.high)
		}
	}

	/** Commits the round being thrown away, then zeroes it. */
	reset() {
		this.commit()
		this.value = 0
		this.roundStartHigh = this.high
	}
}
