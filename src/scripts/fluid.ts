/**
 * Scroll-velocity skew, shared by every page.
 *
 * Lenis reports velocity while the page moves, and on-screen content blocks
 * lean very slightly with it. Everything settles back to straight when the
 * wheel stops. Only on-screen elements are painted, so a 16k-pixel stats page
 * does not transform dozens of offscreen cards every frame.
 */
import { onReady, reducedMotion } from './ready'

type LenisInstance = {
	velocity: number
	direction: number
}

type LenisLike = {
	on: (event: 'scroll', callback: (lenis: LenisInstance) => void) => void
}

const MAX_SKEW = 2.4
const SOFT_SKEW = 1.1

const clamp = (value: number, min: number, max: number) =>
	Math.min(max, Math.max(min, value))

const initFluid = () => {
	if (reducedMotion()) return

	const isSmallEnough = (element: HTMLElement) =>
		element.getBoundingClientRect().height < window.innerHeight * 2.2

	const blocks = Array.from(
		document.querySelectorAll<HTMLElement>('[data-fluid]'),
	).filter(
		(element) => element.dataset.fluid !== 'soft' && isSmallEnough(element),
	)

	const soft = new Set<HTMLElement>(
		Array.from(document.querySelectorAll<HTMLElement>('[data-fluid="soft"]')),
	)

	// Long-form content is too tall to transform as one layer, so its media,
	// code blocks and resume paragraphs get the effect instead.
	for (const element of document.querySelectorAll<HTMLElement>(
		'.article img, .article .expressive-code, .article blockquote, .resume-body',
	)) {
		soft.add(element)
	}

	const softBlocks = Array.from(soft).filter(isSmallEnough)
	const curves = Array.from(
		document.querySelectorAll<SVGPathElement>('[data-curve-fill]'),
	)
	const liquidLists = Array.from(
		document.querySelectorAll<HTMLElement>('[data-writing-liquid]'),
	)

	if (
		!blocks.length &&
		!softBlocks.length &&
		!curves.length &&
		!liquidLists.length
	)
		return

	const limits = new WeakMap<HTMLElement, number>()
	for (const element of blocks) limits.set(element, MAX_SKEW)
	for (const element of softBlocks) limits.set(element, SOFT_SKEW)

	const active = new Set<HTMLElement>()
	const observer = new IntersectionObserver(
		(entries) => {
			for (const entry of entries) {
				const element = entry.target as HTMLElement
				if (entry.isIntersecting) {
					active.add(element)
				} else {
					active.delete(element)
					element.style.transform = 'skewY(0deg)'
				}
			}
		},
		{ rootMargin: '20% 0px' },
	)

	for (const element of [...blocks, ...softBlocks]) observer.observe(element)

	let target = 0
	let velocity = 0
	let frame = 0
	let settle = 0
	let control = 80

	const paint = () => {
		frame = 0

		velocity += (target - velocity) * 0.16
		if (Math.abs(velocity) < 0.4 && Math.abs(target) < 0.4) velocity = 0

		for (const element of active) {
			const limit = limits.get(element) ?? SOFT_SKEW
			const divisor = limit === MAX_SKEW ? 14 : 28
			const skew = clamp(velocity / divisor, -limit, limit)
			element.style.transform = `skewY(${skew.toFixed(3)}deg)`
		}

		// Map a normal wheel to about 249 down and -90 up, settling back to
		// the flat 80.
		const targetControl = 80 + clamp(velocity * 10, -170, 170)
		control += (targetControl - control) * 0.18

		if (curves.length) {
			// Below the flat 80 the lens points up into the previous section, so
			// it must be filled with the next section's colour; above 80 it dips
			// into the next section and must use the previous section's colour.
			const d = `M0 80 Q720 ${control.toFixed(2)} 1440 80 Z`
			for (const path of curves) {
				path.setAttribute('d', d)
				const fill =
					control > 80 ? path.dataset.curveFrom : path.dataset.curveTo
				if (fill && path.getAttribute('fill') !== fill)
					path.setAttribute('fill', fill)
			}
		}

		for (const list of liquidLists) {
			const shift = clamp(velocity * 4, -44, 44)
			list.style.setProperty('--liquid-shift', `${shift.toFixed(2)}%`)
			list.style.setProperty('--liquid-tail', `${(shift * 0.55).toFixed(2)}%`)
			list.style.setProperty(
				'--liquid-strength',
				clamp(0.55 + Math.abs(velocity) / 26, 0.55, 0.95).toFixed(3),
			)
		}

		if (velocity !== 0 || Math.abs(control - 80) > 0.05) {
			frame = requestAnimationFrame(paint)
		}
	}

	const kick = () => {
		if (!frame) frame = requestAnimationFrame(paint)
	}

	const bind = (lenis: LenisLike) => {
		lenis.on('scroll', (instance) => {
			// Ignore the tiny velocity Lenis leaves behind as it settles.
			target = Math.abs(instance.velocity) < 1 ? 0 : instance.velocity
			window.clearTimeout(settle)
			settle = window.setTimeout(() => {
				target = 0
				kick()
			}, 160)
			kick()
		})
	}

	const win = window as Window & { __lenis?: LenisLike }
	if (win.__lenis) {
		bind(win.__lenis)
	} else {
		window.addEventListener(
			'lenis:ready',
			() => {
				const next = (window as Window & { __lenis?: LenisLike }).__lenis
				if (next) bind(next)
			},
			{ once: true },
		)
	}
}

onReady(initFluid)
