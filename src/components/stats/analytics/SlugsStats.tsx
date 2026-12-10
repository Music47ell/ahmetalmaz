import siteMetadata from '../../../data/siteMetadata'

interface Slug {
	loaded: boolean
	slugs: { slug: string; title: string; total: number }[]
	title: string
}

const Spinner = () => (
	<div className="flex items-center justify-center py-10">
		<div className="h-8 w-8 animate-spin rounded-none border-2 border-steel border-t-primary-soft" />
	</div>
)

const SlugList: React.FC<Slug> = ({ title, loaded, slugs }) => {
	const max = Math.max(1, ...slugs.map((s) => s.total))

	return (
		<div className="overflow-hidden rounded-none border border-steel bg-panel">
			<div className="border-b border-steel px-5 py-3.5">
				<h2 className="font-mono text-[0.6875rem] tracking-[0.14em] text-ash uppercase">
					{title}
				</h2>
			</div>

			{!loaded ? (
				<Spinner />
			) : slugs.length > 0 ? (
				<ul className="divide-y divide-steel/70">
					{slugs.map(({ slug, title, total }, index) => (
						<li
							key={`${slug}-${total}-${title}`}
							className="relative flex items-center gap-3 px-5 py-2.5"
						>
							<span
								className="absolute inset-y-0 left-0 bg-primary-soft/15"
								style={{ width: `${(total / max) * 100}%` }}
								data-bar
								aria-hidden="true"
							/>
							<span className="relative w-5 shrink-0 font-mono text-[0.625rem] text-ash">
								{String(index + 1).padStart(2, '0')}
							</span>
							<a
								href={`${siteMetadata.siteUrl}${slug}`}
								className="relative flex-1 truncate text-sm text-bone no-underline hover:text-primary-soft"
							>
								{title.replace(`| ${siteMetadata.name}`, '')}
							</a>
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

export default SlugList
