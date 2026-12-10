import type React from 'react'

interface Countries {
	loaded: boolean
	title: string
	countries: { country: string; flag: string; total: number }[]
}

const CardHeading = ({ children }: { children: React.ReactNode }) => (
	<div className="flex items-baseline justify-between gap-3 border-b border-steel px-5 py-3.5">
		<h2 className="font-mono text-[0.6875rem] tracking-[0.14em] text-ash uppercase">
			{children}
		</h2>
	</div>
)

const CountryList: React.FC<Countries> = ({ title, loaded, countries }) => {
	const max = Math.max(1, ...countries.map((c) => c.total))

	return (
		<div className="overflow-hidden rounded-none border border-steel bg-panel">
			<CardHeading>{title}</CardHeading>
			{!loaded ? (
				<div className="flex items-center justify-center py-10">
					<div className="h-8 w-8 animate-spin rounded-none border-2 border-steel border-t-accent" />
				</div>
			) : countries.length > 0 ? (
				<ul className="divide-y divide-steel/70">
					{countries.map(({ country, flag, total }, index) => (
						<li
							key={`${country}-${flag}-${total}`}
							className="relative flex items-center gap-3 px-5 py-2.5"
						>
							<span
								className="absolute inset-y-0 left-0 bg-accent/15"
								style={{ width: `${(total / max) * 100}%` }}
								data-bar
								aria-hidden="true"
							/>
							<span className="relative w-5 shrink-0 font-mono text-[0.625rem] text-ash">
								{String(index + 1).padStart(2, '0')}
							</span>
							<span className="relative text-base leading-none">{flag}</span>
							<span className="relative flex-1 truncate text-sm text-bone">
								{country}
							</span>
							<span className="relative font-mono text-xs text-ash">
								{total.toLocaleString('en')}
							</span>
						</li>
					))}
				</ul>
			) : (
				<p className="px-5 py-6 text-sm text-ash">Nothing recorded yet.</p>
			)}
		</div>
	)
}

export default CountryList
