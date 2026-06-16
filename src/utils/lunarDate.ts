import { Solar } from 'lunar-javascript';

/** Short lunar label for month calendar day cells, e.g. 初五 / 四月初一 */
export function formatLunarCellLabel(date: Date): string {
	const solar = Solar.fromYmd(date.getFullYear(), date.getMonth() + 1, date.getDate());
	const lunar = solar.getLunar();
	if (lunar.getDay() === 1) {
		return `${lunar.getMonthInChinese()}月初一`;
	}
	return lunar.getDayInChinese();
}
