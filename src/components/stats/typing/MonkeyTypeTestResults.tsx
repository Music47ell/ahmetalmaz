interface TestResult {
	wpm: number
	accuracy: number
	rawWpm: number
	consistency: number
	timestamp: number
}

interface MonkeyTypeTestResultsProps {
	title: string
	results: TestResult[]
}

const formatDate = (timestamp: number): string => {
	return new Date(timestamp).toLocaleDateString('en-US', {
		month: 'short',
		day: 'numeric',
		year: 'numeric',
		hour: '2-digit',
		minute: '2-digit',
	})
}

const MonkeyTypeTestResults: React.FC<MonkeyTypeTestResultsProps> = ({
	title,
	results,
}) => {
	if (!results || results.length === 0) {
		return (
			<p className="px-5 py-6 text-sm text-ash">No results recorded yet.</p>
		)
	}

	return (
		<div className="overflow-hidden rounded-none border border-steel bg-panel">
			<div className="border-b border-steel px-5 py-3.5">
				<h2 className="font-mono text-[0.6875rem] tracking-[0.14em] text-ash uppercase">
					{title}
				</h2>
			</div>

			<div className="overflow-hidden">
				{results.map((result, index) => (
					<div
						key={result.timestamp}
						className="flex items-center justify-between px-4 py-4 border-b border-steel hover:bg-panel/40 transition-colors last:border-b-0"
					>
						{/* Rank */}
						<div className="flex items-center justify-center w-8 h-8 rounded-none border border-steel font-bold text-sm shrink-0">
							{index + 1}
						</div>

						{/* Main Stats */}
						<div className="flex grow items-center gap-6 ml-4">
							<div className="flex flex-col gap-1">
								<span className="text-lg font-bold text-white">
									{result.wpm}
								</span>
								<span className="text-xs text-ash">WPM</span>
							</div>
							<span className="text-ash">|</span>
							<span className="text-xs text-ash">
								{formatDate(result.timestamp)}
							</span>
						</div>

						{/* Secondary Stats */}
						<div className="flex gap-6 ml-auto">
							<div className="flex flex-col items-end">
								<span className="text-sm font-semibold text-white">
									{result.accuracy}%
								</span>
								<span className="text-xs text-ash">Accuracy</span>
							</div>
							<div className="flex flex-col items-end">
								<span className="text-sm font-semibold text-white">
									{result.consistency}%
								</span>
								<span className="text-xs text-ash">Consistency</span>
							</div>
						</div>
					</div>
				))}
			</div>
		</div>
	)
}

export default MonkeyTypeTestResults
