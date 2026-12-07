/** Approximations of the app's haptics using the Vibration API. */

const vibrate = (pattern: number | number[]) => {
	if (typeof navigator.vibrate !== 'function') return
	// Chrome refuses (and logs) before the page has ever been interacted with.
	const activation = (
		navigator as Navigator & {
			userActivation?: { hasBeenActive: boolean }
		}
	).userActivation
	if (activation && !activation.hasBeenActive) return
	try {
		navigator.vibrate(pattern)
	} catch {
		// Vibration is a nice-to-have; games must run without it.
	}
}

/** GameHaptic.Tick: a small thing went right (food, brick, pair). */
export const tickHaptic = () => vibrate(10)

/** GameHaptic.Reward: a milestone (line clear, wave, board finished). */
export const rewardHaptic = () => vibrate([0, 10, 50, 10])

/** GameOverHaptic: the app's exact double-buzz waveform. */
export const gameOverHaptic = () => vibrate([0, 80, 50, 80])
