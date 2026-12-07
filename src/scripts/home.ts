/**
 * Homepage motion.
 *
 * Load-time effects (headline, rule, scroll cue) are pure CSS so nothing can
 * flash before hydration. The heavier, scroll-driven work is GSAP + ScrollTrigger:
 * a stacked hero, a velocity-reactive skills marquee, and the pinned stack of
 * full-screen service sheets. Motion (the library) still handles the small
 * pointer interactions.
 */
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { animate } from 'motion'
import { type HeroBackdrop, initHeroBackdrop } from './hero-backdrop'
import { onReady, reducedMotion } from './ready'

gsap.registerPlugin(ScrollTrigger)

type LenisLike = {
	on: (event: 'scroll', callback: () => void) => void
}

type LenisWindow = Window & { __lenis?: LenisLike }

const initMagnetic = () => {
	if (reducedMotion() || !window.matchMedia('(pointer: fine)').matches) return

	for (const element of document.querySelectorAll<HTMLElement>(
		'[data-magnetic]',
	)) {
		if (element.dataset.motionBound) continue
		element.dataset.motionBound = 'true'

		const strength = Number(element.dataset.magneticStrength ?? 7)

		const move = (event: PointerEvent) => {
			const box = element.getBoundingClientRect()
			const dx = event.clientX - (box.left + box.width / 2)
			const dy = event.clientY - (box.top + box.height / 2)
			const clamp = (value: number) =>
				Math.max(-strength, Math.min(strength, value))

			animate(
				element,
				{ x: clamp(dx * 0.3), y: clamp(dy * 0.4) },
				{ type: 'spring', stiffness: 320, damping: 22, mass: 0.5 },
			)
		}

		const reset = () =>
			animate(
				element,
				{ x: 0, y: 0 },
				{ type: 'spring', stiffness: 320, damping: 22, mass: 0.5 },
			)

		element.addEventListener('pointermove', move)
		element.addEventListener('pointerleave', reset)
		element.addEventListener('blur', reset)
	}
}

/** Hero content sinks and fades as the first viewport leaves. */
const initHeroScrub = (effect: HeroBackdrop | null) => {
	const hero = document.querySelector<HTMLElement>('[data-hero]')
	const content = document.querySelector<HTMLElement>('[data-hero-content]')
	if (!hero || hero.dataset.gsapBound || reducedMotion()) return
	hero.dataset.gsapBound = 'true'

	if (content) {
		gsap.to(content, {
			yPercent: -7,
			scale: 0.96,
			opacity: 0.2,
			ease: 'none',
			scrollTrigger: {
				trigger: hero,
				start: 'top top',
				end: 'bottom top',
				scrub: true,
			},
		})
	}

	// The backdrop drifts inside the shader instead of moving the canvas. A
	// transformed canvas extends past the hero, and the compositor can show
	// that sliver under the marquee for a frame during a fast scroll.
	if (effect) {
		ScrollTrigger.create({
			trigger: hero,
			start: 'top top',
			end: 'bottom top',
			onUpdate: (self) => effect.setScroll(self.progress),
		})
	}
}

/** Endless outlined skills strip that accelerates when the page is scrolled. */
const initMarquee = () => {
	const track = document.querySelector<HTMLElement>('[data-marquee]')
	if (!track || track.dataset.gsapBound || reducedMotion()) return
	track.dataset.gsapBound = 'true'

	const loop = gsap.to(track, {
		xPercent: -50,
		duration: 26,
		ease: 'none',
		repeat: -1,
	})

	// Stop burning frames when the strip is offscreen.
	const section = track.closest('section')
	let visible = true
	const syncPlayback = () => {
		if (visible) loop.play()
		else loop.pause()
	}

	if (section) {
		new IntersectionObserver(
			([entry]) => {
				visible = entry?.isIntersecting ?? false
				syncPlayback()
			},
			{ threshold: 0 },
		).observe(section)
	}

	let release = 0
	ScrollTrigger.create({
		onUpdate: (self) => {
			const boost = Math.min(Math.abs(self.getVelocity()) / 1200, 3)
			const direction = self.direction >= 0 ? 1 : -1
			loop.timeScale(direction * (1 + boost))
			window.clearTimeout(release)
			release = window.setTimeout(() => {
				gsap.to(loop, { timeScale: 1, duration: 0.6, overwrite: true })
			}, 180)
		},
	})
}

/** Pinned stack of full-screen service sheets, revealed like paper. */
const initServices = () => {
	const stack = document.querySelector<HTMLElement>('[data-services-stack]')
	if (!stack || stack.dataset.gsapBound) return

	const panels = Array.from(stack.querySelectorAll<HTMLElement>('[data-panel]'))
	if (panels.length < 2 || reducedMotion()) return

	stack.dataset.gsapBound = 'true'
	// The stylesheet switches the sheets to absolute, full-height panels once
	// this flag is present, so it is required, not a debug marker.
	stack.dataset.stackReady = 'true'

	const total = panels.length - 1
	const progressBars = stack.querySelectorAll<HTMLElement>(
		'[data-services-progress]',
	)

	// Every sheet except the first starts hidden below the frame.
	gsap.set(panels.slice(1), { clipPath: 'inset(100% 0% 0% 0%)' })

	const timeline = gsap.timeline({
		defaults: { ease: 'none' },
		scrollTrigger: {
			trigger: stack,
			start: 'top top',
			end: () => `+=${total * window.innerHeight}`,
			pin: true,
			scrub: 0.8,
			invalidateOnRefresh: true,
			onUpdate: (self) => {
				for (const bar of progressBars) {
					bar.style.transform = `scaleX(${self.progress})`
				}
			},
		},
	})

	panels.forEach((panel, index) => {
		const word = panel.querySelector<HTMLElement>('[data-panel-word]')
		if (word) {
			timeline.fromTo(
				word,
				{ xPercent: 4 },
				{ xPercent: -14, duration: total, ease: 'none' },
				0,
			)
		}

		if (index === 0) return

		const previous = panels[index - 1]
		const at = index - 1
		const content = panel.querySelector<HTMLElement>('[data-panel-content]')
		const previousContent = previous?.querySelector<HTMLElement>(
			'[data-panel-content]',
		)
		const chrome = panel.querySelectorAll<HTMLElement>('[data-panel-chrome]')
		const previousChrome = previous?.querySelectorAll<HTMLElement>(
			'[data-panel-chrome]',
		)

		// The sheet wipes up while its content settles in; the sheet underneath
		// fades out early so the text never overlaps.
		timeline.to(
			panel,
			{ clipPath: 'inset(0% 0% 0% 0%)', duration: 1, ease: 'power2.inOut' },
			at,
		)

		if (chrome.length) {
			timeline.fromTo(
				chrome,
				{ opacity: 0 },
				{ opacity: 1, duration: 1, ease: 'power2.out' },
				at,
			)
		}

		if (content) {
			timeline.fromTo(
				content,
				{ yPercent: 16, opacity: 0 },
				{ yPercent: 0, opacity: 1, duration: 1, ease: 'power2.out' },
				at,
			)
		}

		if (previousContent) {
			timeline.to(
				previousContent,
				{ yPercent: -12, opacity: 0, duration: 0.45, ease: 'power2.in' },
				at,
			)
		}

		if (previousChrome) {
			timeline.to(
				previousChrome,
				{ opacity: 0, duration: 0.4, ease: 'power2.in' },
				at,
			)
		}
	})
}

/** Headings clip up as they enter the viewport. */
const initHeadingReveals = () => {
	for (const heading of document.querySelectorAll<HTMLElement>(
		'[data-gsap-reveal]',
	)) {
		if (heading.dataset.gsapBound || reducedMotion()) continue
		heading.dataset.gsapBound = 'true'

		gsap.from(heading, {
			y: 36,
			opacity: 0,
			duration: 0.9,
			ease: 'power3.out',
			scrollTrigger: {
				trigger: heading,
				start: 'top 88%',
				once: true,
			},
		})
	}
}

/** Blog rows rise in one after another. */
const initWritingRows = () => {
	const rows = Array.from(
		document.querySelectorAll<HTMLElement>('[data-writing-row]'),
	)
	const first = rows[0]
	if (!first || first.dataset.gsapBound || reducedMotion()) return

	for (const row of rows) row.dataset.gsapBound = 'true'

	gsap.from(rows, {
		y: 28,
		opacity: 0,
		duration: 0.7,
		stagger: 0.08,
		ease: 'power3.out',
		scrollTrigger: {
			trigger: first.parentElement,
			start: 'top 84%',
			once: true,
		},
	})
}

/** Keep GSAP's scroll maths in step with Lenis. */
const syncScroll = () => {
	const win = window as LenisWindow
	const bind = () => {
		win.__lenis?.on('scroll', ScrollTrigger.update)
		ScrollTrigger.refresh()
	}

	if (win.__lenis) {
		bind()
	} else {
		window.addEventListener('lenis:ready', bind, { once: true })
	}

	document.fonts?.ready.then(() => ScrollTrigger.refresh())
	window.addEventListener('load', () => ScrollTrigger.refresh(), {
		once: true,
	})
}

onReady(() => {
	const heroBackdrop = initHeroBackdrop()
	initMagnetic()
	initHeroScrub(heroBackdrop)
	initMarquee()
	initServices()
	initHeadingReveals()
	initWritingRows()
	syncScroll()
})
