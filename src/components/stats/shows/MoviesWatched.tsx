import type React from 'react'

interface Movie {
	title: string
	poster: string
	url: string
	rating: number | null
	watched: Date
}

interface WatchedMoviesProps {
	movies: Movie[]
}

const WatchedMovies: React.FC<WatchedMoviesProps> = ({ movies }) => {
	if (!movies.length) {
		return (
			<p className="px-5 py-6 text-sm text-ink-mute">No movies recorded yet.</p>
		)
	}

	return (
		<div className="grid gap-2 py-2 md:grid-cols-2 border border-line">
			{movies.map((movie) => (
				<a
					key={`${movie.title}-${movie.poster}-${movie.url}`}
					href={movie.url}
					target="_blank"
					rel="noopener noreferrer"
					className="relative flex items-center gap-5 overflow-hidden p-4"
				>
					{movie.poster ? (
						<img
							src={movie.poster}
							alt={movie.title}
							className="h-40 w-28"
							width={64}
							height={64}
							loading="lazy"
						/>
					) : (
						<div className="h-32 w-32 animate-pulse bg-white" />
					)}
					<div>
						<p className="origin-left text-base font-semibold text-ink md:text-xl">
							{movie.title}
						</p>
						{movie.rating !== null && (
							<p className="text-xs text-accent">Rating: {movie.rating} ♥</p>
						)}
					</div>
				</a>
			))}
		</div>
	)
}

export default WatchedMovies
