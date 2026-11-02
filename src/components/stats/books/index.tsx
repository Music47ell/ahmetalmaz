'use client'

import { useEffect, useState } from 'react'
import BooksRead from './BooksRead'
import OpenLibraryStats from './OpenLibraryStats'
import { Card, Section } from '../ui'

const BooksStats = () => {
	const [stats, setStats] = useState<{
		totalBooks: number
		uniqueAuthors: number
		lastReadAt: string | null
	}>({
		totalBooks: 0,
		uniqueAuthors: 0,
		lastReadAt: null,
	})

	const [books, setBooks] = useState<
		{
			title: string
			author: string
			link: string
			poster: string
			readDate: string
		}[]
	>([])
	const [error, setError] = useState<string>()

	useEffect(() => {
		const fetchData = async () => {
			try {
				const [statsRes, booksRes] = await Promise.all([
					fetch('/api/openlibrary/stats'),
					fetch('/api/openlibrary/books-read'),
				])

				if (statsRes.ok && booksRes.ok) {
					setStats(await statsRes.json())
					setBooks(await booksRes.json())
					setError(undefined)
				} else {
					setError(
						`Open Library responded with ${statsRes.status}/${booksRes.status}`,
					)
				}
			} catch (err) {
				setError(String(err))
			}
		}

		fetchData()
	}, [])

	return (
		<Section
			title="Books"
			error={error}
			action={
				<a
					href="https://openlibrary.org"
					target="_blank"
					rel="noopener noreferrer"
					className="font-mono text-[0.625rem] tracking-[0.12em] text-ink-mute uppercase no-underline hover:text-ink"
				>
					Open Library ↗
				</a>
			}
		>
			<OpenLibraryStats stats={stats} />

			<Card>
				<div className="border-b border-line px-5 py-3.5">
					<h2 className="font-mono text-[0.6875rem] tracking-[0.14em] text-ink-mute uppercase">
						Recently read
					</h2>
				</div>
				<BooksRead books={books} />
			</Card>
		</Section>
	)
}

export default BooksStats
