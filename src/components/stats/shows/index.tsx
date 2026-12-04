'use client'

import { useEffect, useState } from 'react'
import { Card, Section, PoweredBy } from '../ui'
import WatchedAnime from './AnimeWatched'
import WatchedMovies from './MoviesWatched'
import WatchedShows from './ShowsWatched'
import SimklStats from './SimklStats'
import type { SimklAnime } from '../../../lib/api/simkl/watchedAnime'
import type { SimklMovie } from '../../../lib/api/simkl/watchedMovies'
import type { SimklShow } from '../../../lib/api/simkl/watchedShows'

const MoviesShowsStats = () => {
	const [stats, setStats] = useState<{
		totalDays: number
		episodes: { watched: number }
		movies: { watched: number; days: number }
		shows: { watched: number; days: number }
		anime: { watched: number; days: number }
	}>({
		totalDays: 0,
		episodes: { watched: 0 },
		movies: { watched: 0, days: 0 },
		shows: { watched: 0, days: 0 },
		anime: { watched: 0, days: 0 },
	})

	const [shows, setShows] = useState<SimklShow[]>([])
	const [anime, setAnime] = useState<SimklAnime[]>([])
	const [movies, setMovies] = useState<SimklMovie[]>([])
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
				<div className="flex items-center gap-1.5">
					<PoweredBy label="Simkl">
						<svg
							aria-hidden="true"
							className="h-4 w-4"
							role="img"
							viewBox="0 0 24 24"
							xmlns="http://www.w3.org/2000/svg"
						>
							<path
								fill="currentColor"
								d="M3.84 0A3.832 3.832 0 0 0 0 3.84v16.32A3.832 3.832 0 0 0 3.84 24h16.32A3.832 3.832 0 0 0 24 20.16V3.84A3.832 3.832 0 0 0 20.16 0zm8.567 4.11c2.074 0 3.538.061 4.393.186 1.127.168 1.94.46 2.438.877.672.578 1.009 1.613 1.009 3.104 0 .161-.004.417-.01.768h-4.234c-.014-.358-.039-.607-.074-.746-.098-.41-.42-.64-.966-.692-.484-.043-1.66-.066-3.53-.066-1.85 0-2.946.056-3.289.165-.385.133-.578.474-.578 1.024 0 .528.203.851.61.969.343.095 1.887.187 4.633.275 2.487.073 4.073.165 4.76.275.693.11 1.244.275 1.654.495.41.22.737.532.983.936.37.595.557 1.552.557 2.873 0 1.475-.182 2.557-.546 3.247-.364.683-.96 1.149-1.785 1.398-.812.25-3.05.374-6.71.374-2.226 0-3.832-.062-4.82-.187-1.204-.147-2.068-.434-2.593-.86-.567-.456-.903-1.1-1.008-1.93a10.522 10.522 0 0 1-.085-1.434v-.789H7.44c-.007.74.136 1.216.43 1.428.154.102.33.167.525.203.196.037.54.063 1.03.077a166.2 166.2 0 0 0 2.405.022c1.862-.007 2.94-.018 3.234-.033.553-.044.917-.12 1.092-.23.245-.161.368-.52.368-1.077 0-.38-.078-.648-.231-.802-.211-.212-.712-.325-1.503-.34-.547 0-1.688-.044-3.425-.132-1.794-.088-2.956-.14-3.488-.154-1.387-.044-2.364-.212-2.932-.505-.728-.373-1.205-1.01-1.429-1.91-.126-.498-.189-1.15-.189-1.956 0-1.698.309-2.895.925-3.59.462-.527 1.163-.875 2.102-1.044.848-.146 2.865-.22 6.053-.22z"
							/>
						</svg>
					</PoweredBy>
				</div>
			}
		>
			<SimklStats stats={stats} />
			{lists.map((list) => (
				<Card key={list.title}>
					<div className="border-b border-steel px-5 py-3.5">
						<h2 className="font-mono text-[0.6875rem] tracking-[0.14em] text-ash uppercase">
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
