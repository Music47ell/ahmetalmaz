import type React from 'react'

/**
 * Shared heading for every stats card.
 */
export const CardHeading = ({
	children,
	action,
}: {
	children: React.ReactNode
	action?: React.ReactNode
}) => (
	<div className="flex items-baseline justify-between gap-3 border-b border-steel px-5 py-3.5">
		<h2 className="font-mono text-[0.6875rem] tracking-[0.14em] text-ash uppercase">
			{children}
		</h2>
		{action}
	</div>
)

export const Spinner = () => (
	<div className="flex items-center justify-center py-10">
		<div className="h-8 w-8 animate-spin rounded-none border-2 border-steel border-t-blood" />
	</div>
)

/**
 * Shown instead of an endless spinner when a data source is unreachable or
 * unconfigured. Without this the section silently renders empty zeros, which
 * reads as "broken" rather than "not connected".
 */
export const Notice = ({
	message,
	hint,
}: {
	message: string
	hint?: string
}) => (
	<div className="flex items-start gap-3 px-5 py-6">
		<span
			className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-none border border-steel font-mono text-[0.6875rem] text-ash"
			aria-hidden="true"
		>
			i
		</span>
		<div>
			<p className="text-sm text-bone">{message}</p>
			{hint && <p className="mt-1 text-sm text-ash">{hint}</p>}
		</div>
	</div>
)

/**
 * Icon-only credit for a data source. The service name is not repeated beside
 * the icon; it shows as a tooltip on hover and keyboard focus, and is exposed
 * to assistive tech through `aria-label`.
 */
export const PoweredBy = ({
	label,
	href,
	children,
}: {
	label: string
	href?: string
	children: React.ReactNode
}) => {
	const pill = (
		<span className="group relative inline-flex h-7 w-7 items-center justify-center rounded-none border border-steel text-ash transition-colors duration-200 hover:border-primary-soft/60 hover:text-bone">
			<span className="flex h-4 w-4 items-center justify-center [&_svg]:h-4 [&_svg]:w-4">
				{children}
			</span>
			<span
				role="tooltip"
				className="pointer-events-none absolute top-[calc(100%+8px)] right-0 z-20 whitespace-nowrap rounded-none border border-steel bg-coal px-2.5 py-1.5 font-mono text-[0.625rem] tracking-[0.1em] text-bone uppercase opacity-0 shadow-lg transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100"
			>
				{label}
			</span>
		</span>
	)

	if (href) {
		return (
			<a
				href={href}
				target="_blank"
				rel="noopener noreferrer"
				aria-label={label}
				className="inline-flex rounded-none no-underline"
			>
				{pill}
			</a>
		)
	}

	return (
		<span
			aria-label={label}
			title={label}
			role="img"
			className="inline-flex rounded-none"
		>
			{pill}
		</span>
	)
}

export const Card = ({
	children,
	className = '',
}: {
	children: React.ReactNode
	className?: string
}) => (
	<div
		className={`overflow-hidden rounded-none border border-steel bg-panel ${className}`}
	>
		{children}
	</div>
)

/**
 * Section shell shared by every block on /stats. Keeps headings, spacing and the
 * "not connected" notice identical across Steam, Simkl, books, music, etc.
 */
export const Section = ({
	title,
	action,
	error,
	errorHint,
	children,
}: {
	title: string
	action?: React.ReactNode
	error?: string | undefined
	errorHint?: string | undefined
	children: React.ReactNode
}) => (
	<section className="flex flex-col gap-3" data-reveal>
		<div className="flex flex-wrap items-center justify-between gap-2">
			<span className="eyebrow">{title}</span>
			{action}
		</div>
		{error ? (
			<Card>
				<Notice
					message={`${title} is not connected in this environment.`}
					hint={
						errorHint ??
						'Live data needs API keys that are only set on the production server.'
					}
				/>
			</Card>
		) : (
			children
		)}
	</section>
)
