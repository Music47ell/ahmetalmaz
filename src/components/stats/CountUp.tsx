/**
 * A number that animates when it changes, not when it first hydrates.
 *
 * Server-rendered values are already correct in the HTML, so resetting them to
 * zero on mount would flash. Only a real change (for example live totals
 * arriving after the first render) counts up.
 */
import { animate, inView } from 'motion'
import { useEffect, useRef } from 'react'

const format = (value: number) => Math.round(value).toLocaleString('en')

export const CountUp = ({
	value,
	className,
}: {
	value?: number | undefined
	className?: string
}) => {
	const ref = useRef<HTMLSpanElement>(null)
	const mounted = useRef(false)
	const previous = useRef<number | undefined>(value)

	useEffect(() => {
		const element = ref.current
		if (!element) return

		// First pass: the server already painted the real number.
		if (!mounted.current) {
			mounted.current = true
			previous.current = value
			return
		}

		if (value === undefined) return

		const from = previous.current ?? 0
		previous.current = value
		if (from === value) return

		if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
			element.textContent = format(value)
			return
		}

		let played = false
		const stop = inView(
			element,
			() => {
				if (played) return
				played = true
				animate(from, value, {
					duration: 0.9,
					ease: [0.16, 1, 0.3, 1],
					onUpdate: (latest) => {
						element.textContent = format(latest)
					},
					onComplete: () => {
						element.textContent = format(value)
					},
				})
			},
			{ amount: 0.6 },
		)

		return stop
	}, [value])

	return (
		<span ref={ref} className={className}>
			{value === undefined ? '—' : format(value)}
		</span>
	)
}
