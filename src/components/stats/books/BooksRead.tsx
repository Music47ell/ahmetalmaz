import type React from 'react'

interface Book {
	title: string
	author: string
	link: string
	poster: string
	readDate: string
}

interface BooksReadProps {
	books: Book[]
}

const PLACEHOLDER_IMAGE = '/images/others/black-square.png'

const BooksRead: React.FC<BooksReadProps> = ({ books }) => {
	if (!books.length) {
		return (
			<p className="px-5 py-6 text-sm text-ink-mute">No books recorded yet.</p>
		)
	}

	return (
		<div className="grid gap-2 py-2 md:grid-cols-2 border border-line">
			{books.map((book) => (
				<a
					key={`${book.title}-${book.author}`}
					href={book.link}
					target="_blank"
					rel="noopener noreferrer"
					className="relative flex items-center gap-5 overflow-hidden p-4"
				>
					<img
						src={book.poster || PLACEHOLDER_IMAGE}
						alt={book.title}
						className="h-40 w-28 object-cover"
						loading="lazy"
						onError={(event) => {
							const img = event.currentTarget
							if (img.getAttribute('src') !== PLACEHOLDER_IMAGE) {
								img.src = PLACEHOLDER_IMAGE
							}
						}}
					/>
					<div className="flex flex-col">
						<p className="text-base font-semibold text-ink md:text-xl">
							{book.title}
						</p>
						{book.author && (
							<p className="text-sm text-ink-mute">{book.author}</p>
						)}
					</div>
				</a>
			))}
		</div>
	)
}

export default BooksRead
