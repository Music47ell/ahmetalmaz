/**
 * Lyric panel.
 *
 * The first time the panel enters the viewport the quote decodes itself with
 * `scrambleText`. From then on the shuffle button picks another lyric from the
 * embedded collection, updates the track line and vinyl label, and restarts the
 * decode — no reload, no server round-trip.
 */
import { inView } from 'motion'
import { fitLyric, lyricInitials, type LyricItem } from '../lib/lyric'
import { onReady, reducedMotion } from './ready'
import { scrambleText } from './scramble'

const start = () => {
	const root = document.querySelector<HTMLElement>('[data-lyric-scene]')
	if (!root || root.dataset.bound === 'true') return
	root.dataset.bound = 'true'

	const data = root.querySelector<HTMLScriptElement>('[data-lyrics-data]')
	if (!data) return

	let items: LyricItem[] = []
	try {
		items = JSON.parse(data.textContent ?? '[]')
	} catch {
		return
	}
	if (!items.length) return

	const text = root.querySelector<HTMLElement>('[data-lyric]')
	const band = root.querySelector<HTMLElement>('[data-lyric-band]')
	const song = root.querySelector<HTMLElement>('[data-lyric-song]')
	const index = root.querySelector<HTMLElement>('[data-lyric-index]')
	const linkWrap = root.querySelector<HTMLElement>('[data-lyric-link-wrap]')
	const link = root.querySelector<HTMLAnchorElement>('[data-lyric-link]')
	const shuffle = root.querySelector<HTMLButtonElement>('[data-lyric-shuffle]')
	const vinyl = root.querySelector<HTMLElement>('[data-vinyl]')
	const vinylInitials = root.querySelector<HTMLElement>('[data-vinyl-initials]')
	const vinylBand = root.querySelector<HTMLElement>('[data-vinyl-band]')

	let current = Number(root.dataset.lyricIndex ?? 0)
	let played = false
	let spinTimer = 0

	const apply = (next: number, decode: boolean) => {
		const item = items[next]
		if (!item) return
		current = next

		if (text) {
			text.dataset.text = item.lyric
			text.textContent = item.lyric
			text.style.setProperty('--lyric-size', `${fitLyric(item.lyric)}px`)
			if (decode && !reducedMotion()) scrambleText(text, 900)
		}

		if (band) band.textContent = item.band
		if (song) song.textContent = item.song
		if (index) {
			index.textContent = `${String(next + 1).padStart(2, '0')} / ${String(items.length).padStart(2, '0')}`
		}
		if (vinylInitials) vinylInitials.textContent = lyricInitials(item.band)
		if (vinylBand) vinylBand.textContent = item.band

		if (link && linkWrap) {
			if (item.link) {
				link.href = item.link
				link.setAttribute(
					'aria-label',
					`Listen to ${item.song} by ${item.band}`,
				)
				linkWrap.hidden = false
			} else {
				linkWrap.hidden = true
			}
		}

		if (decode && vinyl && !reducedMotion()) {
			const spin = vinyl
				.getAnimations()
				.find(
					(animation) =>
						animation instanceof CSSAnimation &&
						animation.animationName === 'lyric-spin',
				)
			if (spin) {
				spin.updatePlaybackRate(12)
				window.clearTimeout(spinTimer)
				spinTimer = window.setTimeout(() => {
					if (spin.playState !== 'idle') spin.updatePlaybackRate(1)
				}, 1400)
			}
		}
	}

	shuffle?.addEventListener('click', () => {
		if (items.length < 2) return
		let next = current
		while (next === current) {
			next = Math.floor(Math.random() * items.length)
		}
		apply(next, true)
	})

	if (text && !reducedMotion()) {
		const stop = inView(
			root,
			() => {
				if (played) return
				played = true
				scrambleText(text, 1400).then(() => stop())
			},
			{ amount: 0.45 },
		)
	}
}

onReady(start)
