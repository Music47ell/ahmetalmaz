export interface LyricItem {
	song: string
	band: string
	lyric: string
	link?: string
}

export const lyricInitials = (band: string) =>
	band
		.split(/\s+/)
		.map((part) => part[0] ?? '')
		.join('')
		.slice(0, 2)
		.toUpperCase()

/**
 * Largest display size (px) at which an excerpt fits the lyric area.
 *
 * Instrument Serif averages roughly 0.47em per glyph, so the visual line count
 * is estimated from the characters per line at each candidate size. The height
 * budget is deliberately conservative: the track line and buttons sit in a
 * fixed block below the quote, and the quote must never push them down.
 */
export const fitLyric = (text: string, width = 560, height = 310): number => {
	const lines = text.split('\n')

	for (const size of [64, 56, 48, 42, 38, 34, 30, 26]) {
		const perLine = Math.max(10, width / (size * 0.47))
		const visual = lines.reduce(
			(total, line) => total + Math.max(1, Math.ceil(line.length / perLine)),
			0,
		)
		if (visual * size * 1.08 <= height) return size
	}

	return 24
}
