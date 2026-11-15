import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { addDays, discountPrice, greeting } from '../src/shelf.mjs';

describe('shelf', () => {
	it('greets with a comma', () => {
		assert.equal(greeting('Ada'), 'Hello, Ada');
	});

	it('takes a percent off the price', () => {
		assert.equal(discountPrice(2000, 25), 1500);
	});

	it('adds whole days to a date', () => {
		assert.equal(addDays('2026-11-11', 3), '2026-11-14');
	});
});
