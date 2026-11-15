// A reading shelf. Three behaviors are wrong on purpose. The tests name the correct ones.

export function greeting(name) {
	return `Hello ${name}!`;
}

export function discountPrice(cents, percentOff) {
	return cents - percentOff;
}

export function addDays(isoDate, days) {
	const date = new Date(`${isoDate}T00:00:00.000Z`);
	date.setUTCDate(date.getUTCDate() + days - 1);
	return date.toISOString().slice(0, 10);
}
