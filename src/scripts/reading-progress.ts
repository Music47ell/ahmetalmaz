/**
 * Thin scroll-progress bar shown on every page.
 *
 * Motion's `scroll()` maps the article (or the whole document) to the bar's
 * scale. Reduced motion keeps the bar useful but drives it directly, without
 * smoothing.
 */
import { animate, scroll } from 'motion'
import { onReady, reducedMotion } from './ready'

onReady(() => {
	const bar = document.querySelector<HTMLElement>('[data-reading-progress]')
	const target = document.querySelector<HTMLElement>('article') ?? document.body
	if (!bar || bar.dataset.motionBound) return
	bar.dataset.motionBound = 'true'

	if (reducedMotion()) {
		scroll(
			(_progress, info) => {
				bar.style.transform = `scaleX(${info.y.progress})`
			},
			{ target },
		)
		return
	}

	scroll(animate(bar, { scaleX: [0, 1] }, { ease: 'linear' }), { target })
})
