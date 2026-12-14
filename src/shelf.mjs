// A reading shelf: greeting, discounted prices and due dates.

export function greeting(name) {
	return `Hello, ${name}`;
}

export function discountPrice(cents, percentOff) {
	return Math.round(cents * (1 - percentOff / 100));
}

export function addDays(isoDate, days) {
	const date = new Date(`${isoDate}T00:00:00.000Z`);
	date.setUTCDate(date.getUTCDate() + days);
	return date.toISOString().slice(0, 10);
}
