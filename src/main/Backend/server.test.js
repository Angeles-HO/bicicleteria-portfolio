const assert = require('node:assert/strict');
const { after, before, test } = require('node:test');

const { app } = require('./server');

let server;
let baseUrl;

before(async () => {
  server = app.listen(0);

  await new Promise((resolve, reject) => {
    server.on('listening', resolve);
    server.on('error', reject);
  });

  const address = server.address();
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  if (!server) {
    return;
  }

  await new Promise((resolve, reject) => {
    server.close((error) => {
      if (error) {
        reject(error);
        return;
      }

      resolve();
    });
  });
});

test('GET /api/envio/:id devuelve tracking valido', async () => {
  const response = await fetch(`${baseUrl}/api/envio/2`);
  const payload = await response.json();

  assert.equal(response.status, 200);
  assert.equal(payload.id, 2);
  assert.equal(payload.estado, 'En camino');
  assert.equal(typeof payload.detalle_productos, 'string');
});

test('GET /api/envio/:id valida id positivo', async () => {
  const response = await fetch(`${baseUrl}/api/envio/0`);
  const payload = await response.json();

  assert.equal(response.status, 400);
  assert.match(payload.message, /entero positivo/i);
});

test('POST /api/crear-pago (mercadopago) responde redireccion mock', async () => {
  const response = await fetch(`${baseUrl}/api/crear-pago`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      metodo: 'mercadopago',
      precio_total: 120000,
      detalle_productos: 'Bicicleta test',
    }),
  });

  const payload = await response.json();

  assert.equal(response.status, 200);
  assert.equal(payload.provider, 'mercadopago');
  assert.equal(payload.mode, 'mock');
  assert.match(payload.url_redireccion, /^https:\/\//);
});

test('POST /api/crear-pago valida metodo y precio', async () => {
  const invalidMethod = await fetch(`${baseUrl}/api/crear-pago`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      metodo: 'cripto',
      precio_total: 1000,
      detalle_productos: 'Test',
    }),
  });

  const invalidMethodPayload = await invalidMethod.json();

  assert.equal(invalidMethod.status, 400);
  assert.match(invalidMethodPayload.message, /metodo no valido/i);

  const invalidPrice = await fetch(`${baseUrl}/api/crear-pago`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      metodo: 'banco',
      precio_total: 0,
      detalle_productos: 'Test',
    }),
  });

  const invalidPricePayload = await invalidPrice.json();

  assert.equal(invalidPrice.status, 400);
  assert.match(invalidPricePayload.message, /mayor a cero/i);
});

test('la transferencia requiere datos bancarios configurados en el entorno', async () => {
  const keys = ['BANK_NAME', 'BANK_CBU', 'BANK_ALIAS'];
  const previous = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
  const payment = () =>
    fetch(`${baseUrl}/api/crear-pago`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        metodo: 'banco',
        precio_total: 1000,
        detalle_productos: 'Test',
      }),
    });

  try {
    keys.forEach((key) => delete process.env[key]);
    assert.equal((await payment()).status, 503);

    process.env.BANK_NAME = 'banco-ejemplo';
    process.env.BANK_CBU = 'cbu-ejemplo';
    process.env.BANK_ALIAS = 'alias-ejemplo';
    const response = await payment();
    const payload = await response.json();
    assert.equal(response.status, 200);
    assert.equal(payload.cbu, 'cbu-ejemplo');
    assert.equal(payload.alias, 'alias-ejemplo');
  } finally {
    for (const key of keys) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
  }
});
