import type React from 'react'
import OverviewItem from '../Overview'

interface BlogStatsProps {
	totalViews?: number | undefined
	loaded: boolean
	postCount: number
	wordCount: number
}

const BlogOverview: React.FC<BlogStatsProps> = ({
	totalViews,
	loaded,
	postCount,
	wordCount,
}) => {
	return (
		<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
			<OverviewItem
				label="Total views"
				value={loaded ? (totalViews ?? 0) : undefined}
			/>
			<OverviewItem label="Blog posts" value={postCount} />
			<OverviewItem label="Words written" value={wordCount} />
			<OverviewItem
				label="Avg words / post"
				value={postCount > 0 ? Math.round(wordCount / postCount) : 0}
			/>
		</div>
	)
}

export default BlogOverview
