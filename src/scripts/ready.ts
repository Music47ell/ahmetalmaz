/**
 * Small helpers shared by the Motion scripts.
 *
 * `onReady` mirrors the lifecycle used by `scripts/motion.ts`: run once the DOM
 * is parsed, and again after Astro swaps the page during client-side
 * navigation. Every init it receives must be safe to call twice (guard with a
 * `data-*` flag), because the swap event fires after the new DOM is in place.
 */

export const reducedMotion = (): boolean =>
	typeof window !== 'undefined' &&
	window.matchMedia('(prefers-reduced-motion: reduce)').matches

type Init = () => void

export const onReady = (init: Init) => {
	const run = () => init()

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', run, { once: true })
	} else {
		run()
	}

	document.addEventListener('astro:after-swap', run)
}
