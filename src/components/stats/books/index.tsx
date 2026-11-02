'use client'

import { useEffect, useState } from 'react'
import OpenLibraryStats from './OpenLibraryStats'
import BooksRead from './BooksRead'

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

	useEffect(() => {
		const fetchData = async () => {
			try {
				const [statsRes, booksRes] = await Promise.all([
					fetch('/api/openlibrary/stats'),
					fetch('/api/openlibrary/books-read'),
				])

				if (statsRes.ok && booksRes.ok) {
					const statsData = await statsRes.json()
					const booksData = await booksRes.json()

					setStats(statsData)
					setBooks(booksData)
				} else {
					console.error('One or more requests failed.')
				}
			} catch (error) {
				console.error('Error fetching data:', error)
			}
		}

		fetchData()
	}, [])

	return (
		<div className="flex flex-col gap-y-2">
			<div className="border border-dracula-dracula px-4 py-3 flex items-center justify-between">
				<h2 className="uppercase font-semibold tracking-wide">Books Stats</h2>
				<span className="text-xs text-yellow-400 tracking-wider whitespace-nowrap flex items-center">
					<a
						href="https://openlibrary.org"
						target="_blank"
						rel="noopener noreferrer"
						title="Data from Open Library, an Internet Archive project"
					>
						<svg
							role="img"
							viewBox="0 0 24 24"
							xmlns="http://www.w3.org/2000/svg"
							className="h-6 w-6"
						>
							<title>Internet Archive</title>
							<path
								fill="#666666"
								d="M22.667 22.884V24H1.333v-1.116zm-.842-1.675v1.396H2.175v-1.396zM4.233 6.14l.234.118.118 1.882.117 3.058v2.941l-.117 3.666-.02 2.47-.332.098H3.062l-.352-.098-.136-2.47-.118-3.646v-2.941l.118-3.078.107-1.892.244-.107zm16.842 0l.235.118.117 1.882.117 3.058v2.941l-.117 3.666-.02 2.47-.332.098h-1.171l-.352-.098-.137-2.47-.117-3.646v-2.941l.117-3.078.108-1.892.244-.107zm-11.79 0l.235.118.117 1.882.117 3.058v2.941l-.117 3.666-.02 2.47-.331.098H8.114l-.352-.098-.136-2.47-.117-3.646v-2.941l.117-3.078.107-1.892.244-.107zm6.457 0l.234.118.117 1.882.118 3.058v2.941l-.118 3.666-.019 2.47-.332.098H14.57l-.351-.098-.137-2.47-.117-3.646v-2.941l.117-3.078.108-1.892.244-.107zm6.083-2.511V5.58H2.175V3.628zM11.798 0l10.307 2.347-.413.723H1.951l-.618-.587Z"
							/>
						</svg>
					</a>
				</span>
			</div>

			<OpenLibraryStats stats={stats} />

			<div className="border border-dracula-dracula px-4 py-2">
				<h2 className="uppercase">Recently Read Books</h2>
			</div>
			<BooksRead books={books} />
		</div>
	)
}

export default BooksStats
