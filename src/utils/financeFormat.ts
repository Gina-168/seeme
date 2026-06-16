/** Wallet 展示用：千分位 + 固定两位小数 */
export function formatFinanceBalance(balance: number): string {
	const sign = balance < 0 ? '-' : '';
	const fixed = Math.abs(balance).toFixed(2);
	const [intPart = '0', decPart = '00'] = fixed.split('.');
	const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
	return `${sign}${grouped}.${decPart}`;
}
