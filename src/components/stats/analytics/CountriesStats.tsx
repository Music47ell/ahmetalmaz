import type React from 'react'

interface Countries {
	loaded: boolean
	title: string
	countries: { country: string; flag: string; total: number }[]
}

const CardHeading = ({ children }: { children: React.ReactNode }) => (
	<div className="flex items-baseline justify-between gap-3 border-b border-line px-5 py-3.5">
		<h2 className="font-mono text-[0.6875rem] tracking-[0.14em] text-ink-mute uppercase">
			{children}
		</h2>
	</div>
)

const CountryList: React.FC<Countries> = ({ title, loaded, countries }) => {
	const max = Math.max(1, ...countries.map((c) => c.total))

	return (
		<div className="overflow-hidden rounded-lg border border-line bg-card">
			<CardHeading>{title}</CardHeading>
			{!loaded ? (
				<div className="flex items-center justify-center py-10">
					<div className="h-8 w-8 animate-spin rounded-full border-2 border-line border-t-accent" />
				</div>
			) : countries.length > 0 ? (
				<ul className="divide-y divide-line/70">
					{countries.map(({ country, flag, total }, index) => (
						<li
							key={`${country}-${flag}-${total}`}
							className="relative flex items-center gap-3 px-5 py-2.5"
						>
							<span
								className="absolute inset-y-0 left-0 bg-accent/6"
								style={{ width: `${(total / max) * 100}%` }}
								aria-hidden="true"
							/>
							<span className="relative w-5 shrink-0 font-mono text-[0.625rem] text-ink-mute">
								{String(index + 1).padStart(2, '0')}
							</span>
							<span className="relative text-base leading-none">{flag}</span>
							<span className="relative flex-1 truncate text-sm text-ink">
								{country}
							</span>
							<span className="relative font-mono text-xs text-ink-soft">
								{total.toLocaleString('en')}
							</span>
						</li>
					))}
				</ul>
			) : (
				<p className="px-5 py-6 text-sm text-ink-mute">Nothing recorded yet.</p>
			)}
		</div>
	)
}

export default CountryList
