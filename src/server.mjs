import { createServer } from 'node:http';

import { addDays, discountPrice, greeting } from './shelf.mjs';

const port = Number(process.env.PORT ?? 3000);

const server = createServer((request, response) => {
	const url = new URL(request.url ?? '/', `http://127.0.0.1:${port}`);

	if (url.pathname === '/') {
		response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
		response.end(`<!doctype html><title>Shelf</title><h1>${greeting('reader')}</h1>`);
		return;
	}

	if (url.pathname === '/api/price') {
		const cents = Number(url.searchParams.get('cents'));
		const percentOff = Number(url.searchParams.get('percent'));
		response.writeHead(200, { 'content-type': 'application/json' });
		response.end(JSON.stringify({ cents: discountPrice(cents, percentOff) }));
		return;
	}

	if (url.pathname === '/api/due') {
		response.writeHead(200, { 'content-type': 'application/json' });
		response.end(JSON.stringify({ date: addDays(url.searchParams.get('from') ?? '', Number(url.searchParams.get('days'))) }));
		return;
	}

	response.writeHead(404);
	response.end();
});

server.listen(port);
