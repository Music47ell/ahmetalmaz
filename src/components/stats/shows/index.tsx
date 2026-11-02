'use client'

import { useEffect, useState } from 'react'
import { Card, Section } from '../ui'
import WatchedAnime from './AnimeWatched'
import WatchedMovies from './MoviesWatched'
import WatchedShows from './ShowsWatched'
import SimklStats from './SimklStats'

const MoviesShowsStats = () => {
	const [stats, setStats] = useState<{
		episodes: { watched: number }
		movies: { watched: number }
		shows: { watched: number }
		anime: { watched: number }
	}>({
		episodes: { watched: 0 },
		movies: { watched: 0 },
		shows: { watched: 0 },
		anime: { watched: 0 },
	})

	const [shows, setShows] = useState<
		{ title: string; poster: string; url: string }[]
	>([])
	const [anime, setAnime] = useState<
		{ title: string; poster: string; url: string }[]
	>([])
	const [movies, setMovies] = useState<
		{ title: string; poster: string; url: string }[]
	>([])
	const [error, setError] = useState<string>()

	useEffect(() => {
		const fetchData = async () => {
			try {
				const [statsRes, moviesRes, showsRes, animeRes] = await Promise.all([
					fetch('/api/simkl/stats'),
					fetch('/api/simkl/watched-movies'),
					fetch('/api/simkl/watched-shows'),
					fetch('/api/simkl/watched-anime'),
				])

				if (statsRes.ok && moviesRes.ok && showsRes.ok && animeRes.ok) {
					setStats(await statsRes.json())
					setMovies(await moviesRes.json())
					setShows(await showsRes.json())
					setAnime(await animeRes.json())
					setError(undefined)
				} else {
					setError(`Simkl responded with ${statsRes.status}`)
				}
			} catch (err) {
				setError(String(err))
			}
		}

		fetchData()
	}, [])

	const lists = [
		{
			title: 'Recently watched movies',
			children: <WatchedMovies movies={movies} />,
		},
		{
			title: 'Recently watched shows',
			children: <WatchedShows shows={shows} />,
		},
		{
			title: 'Recently watched anime',
			children: <WatchedAnime anime={anime} />,
		},
	]

	return (
		<Section
			title="Movies & shows"
			error={error}
			action={
				<span className="font-mono text-[0.625rem] tracking-[0.12em] text-ink-mute uppercase">
					Simkl
				</span>
			}
		>
			<SimklStats stats={stats} />
			{lists.map((list) => (
				<Card key={list.title}>
					<div className="border-b border-line px-5 py-3.5">
						<h2 className="font-mono text-[0.6875rem] tracking-[0.14em] text-ink-mute uppercase">
							{list.title}
						</h2>
					</div>
					{list.children}
				</Card>
			))}
		</Section>
	)
}

export default MoviesShowsStats
