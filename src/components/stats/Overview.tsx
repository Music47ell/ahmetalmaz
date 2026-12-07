import type React from 'react'
import { CountUp } from './CountUp'

interface OverviewItemProps {
	label: string
	value?: number | undefined
}

const OverviewItem: React.FC<OverviewItemProps> = ({ label, value }) => {
	return (
		<div className="flex flex-col justify-between gap-6 rounded-none border border-steel bg-panel p-5">
			<span className="font-mono text-[0.625rem] tracking-[0.14em] text-ash uppercase">
				{label}
			</span>
			<span className="font-display text-4xl leading-none text-bone">
				<CountUp value={value} />
			</span>
		</div>
	)
}

export default OverviewItem
