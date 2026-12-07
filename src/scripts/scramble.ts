/**
 * Decode-style text reveal.
 *
 * Characters are progressively "unlocked" from the real string while the rest
 * cycle through symbols. The original string is kept in `data-text` and mirrored
 * to `aria-label`, so assistive tech reads the final text instead of the
 * intermediate noise.
 *
 * Returns a promise that resolves when the text has settled.
 */
import { animate } from 'motion'

const GLYPHS = '!<>-_\\/[]{}=+*^?#'

export const scrambleText = (
	element: HTMLElement,
	duration = 1100,
): Promise<void> => {
	const final = element.dataset.text ?? element.textContent ?? ''
	element.dataset.text = final
	element.setAttribute('aria-label', final)
	element.setAttribute('data-scrambling', '')

	// Random glyphs are wider than the real copy, so the text can wrap onto
	// extra lines mid-decode. Pin the final height for the duration to stop the
	// surrounding layout from popping when the effect starts and ends.
	const height = Math.ceil(element.getBoundingClientRect().height)
	const previousHeight = element.style.height
	const previousOverflow = element.style.overflow
	if (height > 0) {
		element.style.height = `${height}px`
		element.style.overflow = 'hidden'
	}

	const restoreLayout = () => {
		element.style.height = previousHeight
		element.style.overflow = previousOverflow
		element.removeAttribute('data-scrambling')
	}

	return new Promise((resolve) => {
		animate(0, 1, {
			duration: duration / 1000,
			ease: 'linear',
			onUpdate: (progress) => {
				const locked = Math.floor(progress * final.length)
				let out = ''
				for (let i = 0; i < final.length; i++) {
					const char = final[i] ?? ''
					if (i < locked || char === '\n' || char === ' ') {
						out += char
					} else {
						out += GLYPHS[Math.floor(Math.random() * GLYPHS.length)]
					}
				}
				element.textContent = out
			},
			onComplete: () => {
				element.textContent = final
				restoreLayout()
				resolve()
			},
		})
	})
}
