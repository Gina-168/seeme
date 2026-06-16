import type SeeMePlugin from '../main';
import { FinancePanel } from './FinancePanel';
import { HabitPanel } from './HabitPanel';
import { TodayTasksPanel } from './TodayTasksPanel';

interface SideMobileTabLayoutProps {
	plugin: SeeMePlugin;
}

/** 移动端侧边栏：习惯 / 记账 / 今日任务纵向一屏滚动，无 Tab 切换 */
export function SideMobileTabLayout({ plugin }: SideMobileTabLayoutProps) {
	return (
		<div className="htt-side-mobile-scroll">
			<section className="htt-side-mobile-section" aria-label="习惯打卡">
				<HabitPanel plugin={plugin} />
			</section>
			<section className="htt-side-mobile-section" aria-label="记账">
				<FinancePanel plugin={plugin} />
			</section>
			<section className="htt-side-mobile-section" aria-label="今日任务">
				<TodayTasksPanel plugin={plugin} />
			</section>
		</div>
	);
}
