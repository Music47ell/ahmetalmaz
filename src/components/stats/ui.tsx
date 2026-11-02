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
	<div className="flex items-baseline justify-between gap-3 border-b border-line px-5 py-3.5">
		<h2 className="font-mono text-[0.6875rem] tracking-[0.14em] text-ink-mute uppercase">
			{children}
		</h2>
		{action}
	</div>
)

export const Spinner = () => (
	<div className="flex items-center justify-center py-10">
		<div className="h-8 w-8 animate-spin rounded-full border-2 border-line border-t-accent" />
	</div>
)

export const Empty = ({ children = 'Nothing recorded yet.' }) => (
	<p className="px-5 py-6 text-sm text-ink-mute">{children}</p>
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
			className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border border-line font-mono text-[0.6875rem] text-ink-mute"
			aria-hidden="true"
		>
			i
		</span>
		<div>
			<p className="text-sm text-ink">{message}</p>
			{hint && <p className="mt-1 text-sm text-ink-mute">{hint}</p>}
		</div>
	</div>
)

export const Card = ({
	children,
	className = '',
}: {
	children: React.ReactNode
	className?: string
}) => (
	<div
		className={`overflow-hidden rounded-lg border border-line bg-card ${className}`}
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
	error?: string
	errorHint?: string
	children: React.ReactNode
}) => (
	<section className="flex flex-col gap-3">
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
