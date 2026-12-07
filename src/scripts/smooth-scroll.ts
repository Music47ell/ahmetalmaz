/**
 * Inertia scrolling with Lenis.
 *
 * Lenis turns the wheel into a damped scroll on desktop while leaving native
 * scrolling intact for touch, keyboards and reduced-motion users. It is a
 * global enhancement: GSAP's ScrollTrigger listens for the `lenis:ready` event
 * so the homepage effects stay in sync.
 */
import Lenis from 'lenis'
import { onReady, reducedMotion } from './ready'

type LenisWindow = Window & { __lenis?: Lenis }

onReady(() => {
	const win = window as LenisWindow
	if (win.__lenis || reducedMotion()) return

	const lenis = new Lenis({
		autoRaf: true,
		duration: 1.15,
		smoothWheel: true,
		wheelMultiplier: 1,
		touchMultiplier: 1.4,
		anchors: true,
	})

	win.__lenis = lenis
	window.dispatchEvent(new Event('lenis:ready'))
	document.documentElement.classList.add('has-lenis')

	// Astro client-side navigations: drop the old RAF loop before the swap.
	document.addEventListener(
		'astro:before-swap',
		() => {
			lenis.destroy()
			delete win.__lenis
			document.documentElement.classList.remove('has-lenis')
		},
		{ once: true },
	)
})
