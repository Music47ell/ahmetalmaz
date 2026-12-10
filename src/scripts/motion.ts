/**
 * Scroll and chrome behaviour shared by every page.
 *
 * - Adds `.reveal-ready` only once JS runs, so content is never hidden for
 *   users with JS disabled or a failed script load.
 * - Reveals `[data-reveal]` elements with staggered delays.
 * - Sets `data-scrolled` on the header so it can condense after the hero.
 * - Springs the nav pill between links.
 * - Drifts the red halo with scroll instead of looping it forever.
 *
 * Motion preferences are honoured: reduced-motion users get final states
 * immediately and no scroll-linked transforms.
 */
import { animate, scroll } from 'motion'
import { reducedMotion } from './ready'

const initReveal = () => {
	// The inline head script may have already hidden `[data-reveal]` elements
	// before first paint. Mark it as alive so its failsafe never un-hides them.
	;(window as Window & { __revealReady?: boolean }).__revealReady = true

	const items = Array.from(
		document.querySelectorAll<HTMLElement>('[data-reveal]'),
	)
	if (!items.length) return

	if (reducedMotion() || !('IntersectionObserver' in window)) {
		for (const item of items) item.classList.add('is-visible')
		return
	}

	const observer = new IntersectionObserver(
		(entries) => {
			for (const entry of entries) {
				if (!entry.isIntersecting) continue
				entry.target.classList.add('is-visible')
				observer.unobserve(entry.target)
			}
		},
		{ rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
	)

	for (const item of items) {
		// Siblings inside the same group can stagger via data-reveal-delay.
		const delay = item.dataset.revealDelay
		if (delay) item.style.setProperty('--reveal-delay', `${delay}ms`)
		observer.observe(item)
	}
}

const initHeaderState = () => {
	const header = document.querySelector<HTMLElement>('[data-site-header]')
	if (!header) return

	const menu = document.getElementById('mobile-menu')
	const reduced = reducedMotion()
	let hidden = false
	let lastY = window.scrollY
	let ticking = false

	const setHidden = (next: boolean) => {
		if (reduced || next === hidden) return

		hidden = next
		header.inert = hidden
		if (hidden) header.setAttribute('aria-hidden', 'true')
		else header.removeAttribute('aria-hidden')

		animate(
			header,
			{ y: hidden ? '-120%' : '0%' },
			{ type: 'spring', stiffness: 360, damping: 34, mass: 0.7 },
		)
	}

	const update = () => {
		const y = window.scrollY
		header.dataset.scrolled = String(y > 24)

		if (y <= 24) {
			setHidden(false)
		} else if (menu && !menu.classList.contains('hidden')) {
			// Never hide the bar while the mobile menu is open.
			setHidden(false)
		} else if (document.documentElement.dataset.themePickerOpen === 'true') {
			// The picker is only closed from its icon, so keep that icon reachable
			// while the page scrolls under the open sheet.
			setHidden(false)
		} else if (y > lastY + 4) {
			setHidden(true)
		} else if (y < lastY - 4) {
			setHidden(false)
		}

		lastY = y
		ticking = false
	}

	window.addEventListener(
		'scroll',
		() => {
			if (ticking) return
			ticking = true
			requestAnimationFrame(update)
		},
		{ passive: true },
	)

	update()
}

/** Measures the nav links and springs the sliding pill under the active one. */
const initNavIndicator = () => {
	const list = document.querySelector<HTMLElement>('[data-nav-list]')
	const pill = document.querySelector<HTMLElement>('[data-nav-pill]')
	if (!list || !pill || pill.dataset.motionBound) return
	pill.dataset.motionBound = 'true'

	const moveTo = (link: HTMLElement, instant = false) => {
		const listBox = list.getBoundingClientRect()
		const box = link.getBoundingClientRect()
		animate(
			pill,
			{ x: box.left - listBox.left, width: box.width },
			instant || reducedMotion()
				? { duration: 0 }
				: { type: 'spring', stiffness: 520, damping: 40, mass: 0.6 },
		)
		if (currentLink && currentLink !== link)
			delete currentLink.dataset.navPillUnder
		link.dataset.navPillUnder = 'true'
		currentLink = link
		pill.dataset.visible = 'true'
	}

	let currentLink: HTMLElement | null = null

	const active = list.querySelector<HTMLElement>('[aria-current="page"]')

	const place = (instant = false) => {
		if (!active) {
			pill.dataset.visible = 'false'
			if (currentLink) delete currentLink.dataset.navPillUnder
			currentLink = null
			return
		}
		moveTo(active, instant)
	}

	// Wait for fonts so measurements match the final layout.
	if (document.fonts?.ready) {
		document.fonts.ready.then(() => place(true))
	} else {
		place(true)
	}

	window.addEventListener('resize', () => place(true), { passive: true })

	// Hover slides the pill; leaving springs it back to the current page.
	const links = list.querySelectorAll<HTMLElement>('a')
	for (const link of links) {
		link.addEventListener('pointerenter', () => moveTo(link))
		link.addEventListener('focus', () => moveTo(link))
	}
	list.addEventListener('pointerleave', () => place())
}

/**
 * The red haze behind the header follows the first section instead of looping
 * on its own. The outer wrapper is transformed; the inner element keeps the
 * CSS halo pulse, so the two never write the same transform.
 */
const initHalo = () => {
	const halo = document.querySelector<HTMLElement>('[data-halo]')
	if (!halo || halo.dataset.motionBound || reducedMotion()) return
	halo.dataset.motionBound = 'true'

	const target =
		document.querySelector<HTMLElement>('main section') ?? document.body

	scroll(
		animate(halo, { y: [0, 180], opacity: [1, 0.35] }, { ease: 'linear' }),
		{ target, offset: ['start start', 'end start'] },
	)
}

const init = () => {
	initReveal()
	initHeaderState()
	initNavIndicator()
	initHalo()
}

if (document.readyState === 'loading') {
	document.addEventListener('DOMContentLoaded', init, { once: true })
} else {
	init()
}

// Re-run after Astro's client-side navigations.
document.addEventListener('astro:after-swap', init)
