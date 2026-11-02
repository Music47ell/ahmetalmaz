import type React from 'react'

interface Show {
	title: string
	poster: string
	url: string
	rating: number | null
	watched: Date
}

interface WatchedShowsProps {
	shows: Show[]
}

const WatchedShows: React.FC<WatchedShowsProps> = ({ shows }) => {
	if (!shows.length) {
		return (
			<p className="px-5 py-6 text-sm text-ink-mute">No shows recorded yet.</p>
		)
	}

	return (
		<div className="grid gap-2 py-2 md:grid-cols-2 border border-line">
			{shows.map((show) => (
				<a
					key={`${show.title}-${show.url}`}
					href={show.url}
					target="_blank"
					rel="noopener noreferrer"
					className="relative flex items-center gap-5 overflow-hidden p-4"
				>
					{show.poster ? (
						<img
							src={show.poster}
							alt={show.title}
							className="h-40 w-28 object-cover"
							loading="lazy"
						/>
					) : (
						<div className="h-32 w-32 animate-pulse bg-white" />
					)}

					<div className="flex flex-col gap-1">
						<p className="text-base font-semibold text-ink md:text-xl">
							{show.title}
						</p>
						{show.rating !== null && (
							<p className="text-xs text-accent">Rating: {show.rating} ♥</p>
						)}
					</div>
				</a>
			))}
		</div>
	)
}

export default WatchedShows
