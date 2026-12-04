const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const { Pool } = require('pg');

const app = express();
const port = Number(process.env.PORT) || 3000;
const defaultDbHost = process.env.DB_HOST || 'localhost';
const frontendDistPath = path.resolve(__dirname, '../Frontend/app/dist');
const frontendIndexPath = path.join(frontendDistPath, 'index.html');
const frontendAvailable = fs.existsSync(frontendIndexPath);

app.use(express.json());

const dbPool = new Pool({
  host: defaultDbHost,
  port: Number(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME || 'bicicleteria',
  user: process.env.DB_USER || 'bicicleteria',
  password: process.env.DB_PASSWORD,
});

const ITEM_TABLE_CONFIG = {
  bicicleta: {
    tableName: 'bicicleta',
    productName: 'Bicicleta',
  },
  repuesto: {
    tableName: 'repuesto',
    productName: 'Repuesto',
  },
};

const SHIPMENT_STATUS = {
  PENDIENTE: 'pendiente',
  ENVIADO: 'enviado',
  RECIBIDO: 'recibido',
};

class PaymentIntegrationError extends Error {
  constructor(message, status = 502) {
    super(message);
    this.name = 'PaymentIntegrationError';
    this.status = status;
  }
}

const catalogQuery = `
  SELECT
    b.id,
    b.producto_id AS product_type_id,
    p.nombre AS product_type,
    b.nombre AS name,
    b.modelo AS model,
    b.precio AS price,
    b.stock,
    b.is_active,
    p.is_active AS category_is_active,
    b.updated_at,
    'bicicleta' AS item_type
  FROM bicicleta b
  INNER JOIN producto p ON p.id = b.producto_id
  WHERE b.is_active = TRUE AND p.is_active = TRUE

  UNION ALL

  SELECT
    r.id,
    r.producto_id AS product_type_id,
    p.nombre AS product_type,
    r.nombre AS name,
    r.modelo AS model,
    r.precio AS price,
    r.stock,
    r.is_active,
    p.is_active AS category_is_active,
    r.updated_at,
    'repuesto' AS item_type
  FROM repuesto r
  INNER JOIN producto p ON p.id = r.producto_id
  WHERE r.is_active = TRUE AND p.is_active = TRUE
`;

const adminCatalogQuery = `
  SELECT
    b.id,
    b.producto_id AS product_type_id,
    p.nombre AS product_type,
    b.nombre AS name,
    b.modelo AS model,
    b.precio AS price,
    b.stock,
    b.is_active,
    p.is_active AS category_is_active,
    b.updated_at,
    'bicicleta' AS item_type
  FROM bicicleta b
  INNER JOIN producto p ON p.id = b.producto_id

  UNION ALL

  SELECT
    r.id,
    r.producto_id AS product_type_id,
    p.nombre AS product_type,
    r.nombre AS name,
    r.modelo AS model,
    r.precio AS price,
    r.stock,
    r.is_active,
    p.is_active AS category_is_active,
    r.updated_at,
    'repuesto' AS item_type
  FROM repuesto r
  INNER JOIN producto p ON p.id = r.producto_id
`;

const LEGACY_SHIPMENT_STATUS_FLOW = ['Preparado', 'En camino', 'Entregado'];

function buildLegacyShipment(shipmentId) {
  const safeId = Number.isInteger(shipmentId) && shipmentId > 0 ? shipmentId : 1;
  const statusIndex = (safeId - 1) % LEGACY_SHIPMENT_STATUS_FLOW.length;
  const now = new Date();

  return {
    id: safeId,
    detalle_productos: 'Bicicleta urbana + kit de seguridad',
    precio_total: 189999.99,
    estado: LEGACY_SHIPMENT_STATUS_FLOW[statusIndex],
    ultima_actualizacion: now.toISOString(),
  };
}

function parseLegacyPaymentPayload(body) {
  const metodo = typeof body?.metodo === 'string' ? body.metodo.trim().toLowerCase() : '';
  const detalleProductos =
    typeof body?.detalle_productos === 'string' && body.detalle_productos.trim()
      ? body.detalle_productos.trim()
      : 'Detalle de compra';
  const precioTotal = Number(body?.precio_total);

  if (metodo === 'paypal') {
    return {
      ok: false,
      message:
        'PayPal todavia no esta integrado en este proyecto. Usa Mercado Pago o transferencia.',
    };
  }

  if (!['mercadopago', 'banco'].includes(metodo)) {
    return { ok: false, message: 'Metodo no valido.' };
  }

  if (!Number.isFinite(precioTotal) || precioTotal <= 0) {
    return { ok: false, message: 'precio_total debe ser un numero mayor a cero.' };
  }

  return {
    ok: true,
    payload: {
      metodo,
      detalleProductos,
      precioTotal,
    },
  };
}

function getMercadoPagoMode() {
  const rawMode = typeof process.env.MP_MODE === 'string' ? process.env.MP_MODE.toLowerCase() : '';
  return rawMode === 'live' ? 'live' : 'sandbox';
}

function isMercadoPagoConfigured() {
  return Boolean(process.env.MP_ACCESS_TOKEN);
}

function isMercadoPagoMockEnabled() {
  if (typeof process.env.MP_ALLOW_MOCK === 'string') {
    return process.env.MP_ALLOW_MOCK.toLowerCase() === 'true';
  }

  return process.env.NODE_ENV !== 'production';
}

function getPaymentProvidersStatus() {
  return {
    mercadopago: {
      enabled: isMercadoPagoConfigured() || isMercadoPagoMockEnabled(),
      configured: isMercadoPagoConfigured(),
      mode: isMercadoPagoConfigured() ? getMercadoPagoMode() : 'mock',
      requiresSetup: !isMercadoPagoConfigured(),
    },
    transferencia: {
      enabled: true,
      configured: true,
      mode: 'manual',
      requiresSetup: false,
    },
    paypal: {
      enabled: false,
      configured: false,
      mode: 'disabled',
      requiresSetup: true,
      message: 'PayPal todavia no esta integrado en backend.',
    },
  };
}

function isPublicHttpUrl(value) {
  if (typeof value !== 'string' || !value.trim()) {
    return false;
  }

  try {
    const parsed = new URL(value);
    const hostname = parsed.hostname.toLowerCase();

    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return false;
    }

    if (['localhost', '127.0.0.1', '::1'].includes(hostname)) {
      return false;
    }

    return true;
  } catch {
    return false;
  }
}

function resolvePaymentBackUrl(...candidates) {
  for (const candidate of candidates) {
    if (isPublicHttpUrl(candidate)) {
      return candidate;
    }
  }

  return 'https://www.mercadopago.com.ar';
}

function parseShippingPayload(body) {
  const shippingType =
    typeof body?.shippingType === 'string' ? body.shippingType.trim().toLowerCase() : '';
  const rawAddress =
    body?.shippingAddress && typeof body.shippingAddress === 'object' ? body.shippingAddress : {};

  if (!['retiro', 'domicilio'].includes(shippingType)) {
    return {
      ok: false,
      message: 'Tipo de envio invalido. Usa retiro o domicilio.',
    };
  }

  if (shippingType === 'retiro') {
    return {
      ok: true,
      payload: {
        shippingType,
        shippingAddress: null,
      },
    };
  }

  const street = typeof rawAddress.street === 'string' ? rawAddress.street.trim() : '';
  const apartment = typeof rawAddress.apartment === 'string' ? rawAddress.apartment.trim() : '';
  const details = typeof rawAddress.details === 'string' ? rawAddress.details.trim() : '';

  if (!street || !apartment || !details) {
    return {
      ok: false,
      message: 'Para envio a domicilio debes completar direccion, depto y detalles de entrega.',
    };
  }

  return {
    ok: true,
    payload: {
      shippingType,
      shippingAddress: {
        street,
        apartment,
        details,
      },
    },
  };
}

function buildRequester(req) {
  const role = typeof req.headers['x-user-role'] === 'string' ? req.headers['x-user-role'] : '';
  const userId = Number(req.headers['x-user-id']);

  return {
    role,
    userId: Number.isInteger(userId) && userId > 0 ? userId : null,
  };
}

function isValidShipmentTransition(currentStatus, nextStatus) {
  if (currentStatus === SHIPMENT_STATUS.PENDIENTE && nextStatus === SHIPMENT_STATUS.ENVIADO) {
    return true;
  }

  if (currentStatus === SHIPMENT_STATUS.ENVIADO && nextStatus === SHIPMENT_STATUS.RECIBIDO) {
    return true;
  }

  return false;
}

async function createMercadoPagoPayment({ detalleProductos, precioTotal }) {
  const accessToken = process.env.MP_ACCESS_TOKEN;
  const mode = getMercadoPagoMode();

  if (!accessToken) {
    if (!isMercadoPagoMockEnabled()) {
      throw new PaymentIntegrationError(
        'Mercado Pago no esta configurado. Define MP_ACCESS_TOKEN o habilita MP_ALLOW_MOCK=true para entorno local.',
        503,
      );
    }

    const paymentReference = `MP-MOCK-${Date.now()}`;
    return {
      id_pasarela: paymentReference,
      url_redireccion: `https://www.mercadopago.com.ar/checkout/v1/redirect?pref_id=${paymentReference}`,
      provider: 'mercadopago',
      mode: 'mock',
      detalle_productos: detalleProductos,
      message:
        'Mercado Pago sin credenciales MP_ACCESS_TOKEN. Se devolvio una redireccion mock para entorno dev.',
    };
  }

  const defaultFrontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
  const fallbackFrontendCartUrl = `${defaultFrontendUrl.replace(/\/$/, '')}/carrito`;
  const successUrl = resolvePaymentBackUrl(
    process.env.MP_SUCCESS_URL,
    fallbackFrontendCartUrl,
    'https://www.mercadopago.com.ar',
  );
  const failureUrl = resolvePaymentBackUrl(
    process.env.MP_FAILURE_URL,
    process.env.MP_SUCCESS_URL,
    fallbackFrontendCartUrl,
    'https://www.mercadopago.com.ar',
  );
  const pendingUrl = resolvePaymentBackUrl(
    process.env.MP_PENDING_URL,
    process.env.MP_SUCCESS_URL,
    fallbackFrontendCartUrl,
    'https://www.mercadopago.com.ar',
  );
  const externalReference = `velostore-${Date.now()}`;

  const preferencePayload = {
    items: [
      {
        title: detalleProductos,
        quantity: 1,
        currency_id: 'ARS',
        unit_price: Number(precioTotal.toFixed(2)),
      },
    ],
    back_urls: {
      success: successUrl,
      failure: failureUrl,
      pending: pendingUrl,
    },
    external_reference: externalReference,
  };

  if (isPublicHttpUrl(successUrl)) {
    preferencePayload.auto_return = 'approved';
  }

  const response = await fetch('https://api.mercadopago.com/checkout/preferences', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(preferencePayload),
  });

  if (!response.ok) {
    const responseText = await response.text();
    throw new PaymentIntegrationError(
      `Mercado Pago rechazo la preferencia: ${response.status} ${responseText}`,
      502,
    );
  }

  const payload = await response.json();
  const redirectUrl =
    mode === 'sandbox'
      ? payload.sandbox_init_point || payload.init_point
      : payload.init_point || payload.sandbox_init_point;

  if (!redirectUrl) {
    throw new PaymentIntegrationError(
      'Mercado Pago no devolvio URL de checkout (init_point/sandbox_init_point).',
      502,
    );
  }

  return {
    id_pasarela: payload.id,
    url_redireccion: redirectUrl,
    provider: 'mercadopago',
    mode,
    detalle_productos: detalleProductos,
  };
}

async function createPaymentResponse({ metodo, detalleProductos, precioTotal }) {
  if (metodo === 'mercadopago') {
    return createMercadoPagoPayment({ detalleProductos, precioTotal });
  }

  if (metodo === 'paypal') {
    throw new PaymentIntegrationError(
      'PayPal no esta integrado aun. Usa Mercado Pago o transferencia bancaria.',
      503,
    );
  }

  const { BANK_NAME, BANK_CBU, BANK_ALIAS } = process.env;
  if (!BANK_NAME || !BANK_CBU || !BANK_ALIAS) {
    throw new PaymentIntegrationError(
      'Transferencia no configurada. Define BANK_NAME, BANK_CBU y BANK_ALIAS.',
      503,
    );
  }

  return {
    instrucciones: 'Por favor, transferi el total para despachar tu bici.',
    banco: BANK_NAME,
    cbu: BANK_CBU,
    alias: BANK_ALIAS,
    provider: 'banco',
    mode: 'manual',
    detalle_productos: detalleProductos,
  };
}

function parseCheckoutPayload(body) {
  const parsedPayment = parseLegacyPaymentPayload(body);

  if (!parsedPayment.ok) {
    return parsedPayment;
  }

  const parsedShipping = parseShippingPayload(body);

  if (!parsedShipping.ok) {
    return parsedShipping;
  }

  const userId = Number(body?.userId);

  if (!Number.isInteger(userId) || userId <= 0) {
    return {
      ok: false,
      message: 'Usuario invalido para registrar checkout.',
    };
  }

  const rawItems = Array.isArray(body?.items) ? body.items : [];
  const items = [];

  for (const rawItem of rawItems) {
    const itemType =
      typeof rawItem?.itemType === 'string' ? rawItem.itemType.trim().toLowerCase() : '';
    const id = Number(rawItem?.id);
    const quantity = Number(rawItem?.quantity);

    if (
      !getItemConfig(itemType) ||
      !Number.isInteger(id) ||
      id <= 0 ||
      !Number.isInteger(quantity) ||
      quantity <= 0
    ) {
      return {
        ok: false,
        message: 'Items invalidos para checkout.',
      };
    }

    items.push({ itemType, id, quantity });
  }

  if (!items.length) {
    return {
      ok: false,
      message: 'Debes enviar al menos un item para checkout.',
    };
  }

  return {
    ok: true,
    payload: {
      ...parsedPayment.payload,
      ...parsedShipping.payload,
      userId,
      items,
    },
  };
}

function getIntegrationConfig() {
  return {
    db: {
      host: defaultDbHost,
      port: Number(process.env.DB_PORT) || 5432,
      name: process.env.DB_NAME || 'bicicleteria',
      user: process.env.DB_USER || 'bicicleteria',
    },
    redis: {
      host: process.env.REDIS_HOST || 'redis',
      port: Number(process.env.REDIS_PORT) || 6379,
    },
  };
}

function mapCatalogItem(row) {
  return {
    id: row.id,
    productTypeId: row.product_type_id,
    productType: row.product_type,
    itemType: row.item_type,
    name: row.name,
    model: row.model,
    price: Number(row.price),
    stock: Number(row.stock),
    isActive: row.is_active,
    categoryIsActive: row.category_is_active,
    updatedAt: row.updated_at,
  };
}

function mapAuthUser(row) {
  return {
    id: row.id,
    username: row.username,
    role: row.role,
  };
}

function parseCredentials(body) {
  return {
    username: typeof body?.username === 'string' ? body.username.trim() : '',
    password: typeof body?.password === 'string' ? body.password : '',
  };
}

function parsePasswordRecoveryRequest(body) {
  return {
    username: typeof body?.username === 'string' ? body.username.trim() : '',
  };
}

function parsePasswordResetRequest(body) {
  return {
    username: typeof body?.username === 'string' ? body.username.trim() : '',
    token: typeof body?.token === 'string' ? body.token.trim() : '',
    newPassword: typeof body?.newPassword === 'string' ? body.newPassword : '',
  };
}

function getItemConfig(itemType) {
  return ITEM_TABLE_CONFIG[itemType] ?? null;
}

function requireAdmin(req, res) {
  const role = typeof req.headers['x-user-role'] === 'string' ? req.headers['x-user-role'] : '';

  if (role !== 'admin') {
    res.status(403).json({ message: 'Solo el perfil admin puede usar este panel.' });
    return false;
  }

  return true;
}

function parseProductPayload(body) {
  const itemType = typeof body?.itemType === 'string' ? body.itemType.trim().toLowerCase() : '';
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  const model = typeof body?.model === 'string' ? body.model.trim() : '';
  const rawPrice = typeof body?.price === 'number' ? body.price : Number(body?.price);
  const rawStock = typeof body?.stock === 'number' ? body.stock : Number(body?.stock);
  const isActive = typeof body?.isActive === 'boolean' ? body.isActive : true;

  if (!getItemConfig(itemType)) {
    return { ok: false, message: 'Tipo de producto invalido.' };
  }

  if (
    !name ||
    !model ||
    !Number.isFinite(rawPrice) ||
    rawPrice <= 0 ||
    !Number.isInteger(rawStock) ||
    rawStock < 0
  ) {
    return {
      ok: false,
      message: 'Completa nombre, modelo, precio valido y stock entero mayor o igual a cero.',
    };
  }

  return {
    ok: true,
    payload: {
      itemType,
      name,
      model,
      price: rawPrice,
      stock: rawStock,
      isActive,
    },
  };
}

const LOG_THROTTLE_MS = 60000;
let lastDatabaseIssue = { key: '', timestamp: 0 };
const MAX_LOGIN_ATTEMPTS = 3;
const LOCK_MINUTES = 15;
const RESET_TOKEN_EXPIRY_MINUTES = 30;

function buildLockMessage(lockUntil) {
  if (!(lockUntil instanceof Date) || Number.isNaN(lockUntil.getTime())) {
    return `Cuenta bloqueada temporalmente por ${LOCK_MINUTES} minutos.`;
  }

  return `Cuenta bloqueada hasta ${lockUntil.toLocaleTimeString('es-AR', {
    hour: '2-digit',
    minute: '2-digit',
  })}.`;
}

function formatDatabaseIssue(error) {
  switch (error.code) {
    case '28P01':
      return `Autenticacion rechazada para ${process.env.DB_USER || 'bicicleteria'} en ${defaultDbHost}:${Number(process.env.DB_PORT) || 5432}. Revisa DB_USER y DB_PASSWORD.`;
    case 'ENOTFOUND':
      return `No se pudo resolver el host PostgreSQL ${defaultDbHost}. Revisa DB_HOST o levanta Docker Compose.`;
    default:
      return error.message || 'Error desconocido de PostgreSQL';
  }
}

function reportDatabaseIssue(context, error) {
  const message = formatDatabaseIssue(error);
  const issueKey = `${context}:${error.code || 'unknown'}:${message}`;
  const now = Date.now();

  if (lastDatabaseIssue.key === issueKey && now - lastDatabaseIssue.timestamp < LOG_THROTTLE_MS) {
    return;
  }

  lastDatabaseIssue = { key: issueKey, timestamp: now };
  console.warn(`[db:${context}] ${message}`);
}

async function isDatabaseAvailable() {
  try {
    await dbPool.query('SELECT 1');
    return true;
  } catch (error) {
    reportDatabaseIssue('health', error);
    return false;
  }
}

async function queryCatalog(sql) {
  try {
    const { rows } = await dbPool.query(sql);

    return {
      items: rows.map(mapCatalogItem),
      databaseAvailable: true,
    };
  } catch (error) {
    reportDatabaseIssue('catalog', error);

    return {
      items: [],
      databaseAvailable: false,
      message: formatDatabaseIssue(error),
    };
  }
}

app.get('/health', async (_req, res) => {
  const databaseAvailable = await isDatabaseAvailable();

  res.status(200).json({
    status: databaseAvailable ? 'ok' : 'degraded',
    service: 'bicicleteria-backend',
    uptimeSeconds: Math.round(process.uptime()),
    integrations: getIntegrationConfig(),
    databaseAvailable,
  });
});

app.get('/api/catalog', async (_req, res) => {
  const result = await queryCatalog(`${catalogQuery} ORDER BY updated_at DESC, name ASC`);

  res.status(200).json(result);
});

app.get('/api/catalog/featured', async (_req, res) => {
  const result = await queryCatalog(`${catalogQuery} ORDER BY updated_at DESC, name ASC LIMIT 4`);

  res.status(200).json(result);
});

app.get('/api/envio/:id', (req, res) => {
  const shipmentId = Number(req.params.id);

  if (!Number.isInteger(shipmentId) || shipmentId <= 0) {
    res.status(400).json({ message: 'El id de envio debe ser un entero positivo.' });
    return;
  }

  res.status(200).json(buildLegacyShipment(shipmentId));
});

app.post('/api/crear-pago', async (req, res) => {
  const parsed = parseLegacyPaymentPayload(req.body);

  if (!parsed.ok) {
    res.status(400).json({ message: parsed.message });
    return;
  }

  try {
    const paymentResponse = await createPaymentResponse(parsed.payload);
    res.status(200).json(paymentResponse);
  } catch (error) {
    const status = error instanceof PaymentIntegrationError ? error.status : 502;

    res.status(status).json({
      message: error instanceof Error ? error.message : 'No se pudo iniciar el pago integrado.',
    });
  }
});

app.get('/api/payments/providers', (_req, res) => {
  res.status(200).json({
    providers: getPaymentProvidersStatus(),
  });
});

app.post('/api/checkout', async (req, res) => {
  const parsed = parseCheckoutPayload(req.body);

  if (!parsed.ok) {
    res.status(400).json({ message: parsed.message });
    return;
  }

  const client = await dbPool.connect();

  try {
    await client.query('BEGIN');

    const insufficient = [];

    const userResult = await client.query(
      `
        SELECT id
        FROM usuario
        WHERE id = $1 AND is_active = TRUE
        LIMIT 1
      `,
      [parsed.payload.userId],
    );

    if (!userResult.rows.length) {
      await client.query('ROLLBACK');
      res.status(400).json({ message: 'El usuario no existe o no esta activo.' });
      return;
    }

    for (const item of parsed.payload.items) {
      const config = getItemConfig(item.itemType);
      const { rows } = await client.query(
        `
          SELECT
            i.id,
            i.nombre,
            i.stock,
            i.is_active,
            p.is_active AS category_is_active
          FROM ${config.tableName} i
          INNER JOIN producto p ON p.id = i.producto_id
          WHERE i.id = $1
          FOR UPDATE
        `,
        [item.id],
      );

      if (!rows.length) {
        insufficient.push({
          itemType: item.itemType,
          id: item.id,
          available: 0,
          requested: item.quantity,
          reason: 'not_found',
        });
        continue;
      }

      const currentItem = rows[0];
      const currentStock = Number(currentItem.stock || 0);

      if (!currentItem.is_active || !currentItem.category_is_active) {
        insufficient.push({
          itemType: item.itemType,
          id: item.id,
          name: currentItem.nombre,
          available: currentStock,
          requested: item.quantity,
          reason: 'inactive',
        });
        continue;
      }

      if (currentStock < item.quantity) {
        insufficient.push({
          itemType: item.itemType,
          id: item.id,
          name: currentItem.nombre,
          available: currentStock,
          requested: item.quantity,
          reason: 'stock',
        });
      }
    }

    if (insufficient.length) {
      await client.query('ROLLBACK');
      res.status(409).json({
        message: 'No hay stock suficiente para completar la compra.',
        insufficient,
      });
      return;
    }

    for (const item of parsed.payload.items) {
      const config = getItemConfig(item.itemType);
      await client.query(
        `
          UPDATE ${config.tableName}
          SET stock = stock - $1,
              updated_at = NOW()
          WHERE id = $2
        `,
        [item.quantity, item.id],
      );
    }

    const paymentPayload = await createPaymentResponse(parsed.payload);

    const orderResult = await client.query(
      `
        INSERT INTO pedido (
          usuario_id,
          shipping_type,
          payment_method,
          payment_provider,
          payment_mode,
          payment_reference,
          payment_redirect_url,
          detalle_productos,
          total_amount,
          status
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        RETURNING id
      `,
      [
        parsed.payload.userId,
        parsed.payload.shippingType,
        parsed.payload.metodo,
        paymentPayload.provider,
        paymentPayload.mode,
        paymentPayload.id_pasarela || null,
        paymentPayload.url_redireccion || null,
        parsed.payload.detalleProductos,
        Number(parsed.payload.precioTotal.toFixed(2)),
        parsed.payload.shippingType === 'domicilio'
          ? SHIPMENT_STATUS.PENDIENTE
          : SHIPMENT_STATUS.RECIBIDO,
      ],
    );

    const orderId = orderResult.rows[0].id;

    for (const item of parsed.payload.items) {
      await client.query(
        `
          INSERT INTO pedido_item (pedido_id, item_type, item_id, quantity)
          VALUES ($1, $2, $3, $4)
        `,
        [orderId, item.itemType, item.id, item.quantity],
      );
    }

    let shipmentRecord = null;

    if (parsed.payload.shippingType === 'domicilio') {
      const shipmentInsertResult = await client.query(
        `
          INSERT INTO envio (pedido_id, direccion, departamento, detalles, status)
          VALUES ($1, $2, $3, $4, $5)
          RETURNING id, status, direccion, departamento, detalles, updated_at
        `,
        [
          orderId,
          parsed.payload.shippingAddress.street,
          parsed.payload.shippingAddress.apartment,
          parsed.payload.shippingAddress.details,
          SHIPMENT_STATUS.PENDIENTE,
        ],
      );

      shipmentRecord = shipmentInsertResult.rows[0];
    }

    await client.query('COMMIT');

    res.status(200).json({
      ...paymentPayload,
      orderId,
      shippingType: parsed.payload.shippingType,
      shipment: shipmentRecord
        ? {
            id: shipmentRecord.id,
            status: shipmentRecord.status,
            address: shipmentRecord.direccion,
            apartment: shipmentRecord.departamento,
            details: shipmentRecord.detalles,
            updatedAt: shipmentRecord.updated_at,
          }
        : null,
      message: 'Compra registrada y stock actualizado correctamente.',
    });
  } catch (error) {
    await client.query('ROLLBACK');

    if (error instanceof PaymentIntegrationError) {
      res.status(error.status).json({ message: error.message });
      return;
    }

    reportDatabaseIssue('checkout', error);
    res.status(500).json({ message: formatDatabaseIssue(error) });
  } finally {
    client.release();
  }
});

app.get('/api/shipments', async (req, res) => {
  const requester = buildRequester(req);

  if (!requester.userId && requester.role !== 'admin') {
    res.status(401).json({ message: 'Debes iniciar sesion para consultar envios.' });
    return;
  }

  const isAdmin = requester.role === 'admin';

  try {
    const query = `
      SELECT
        e.id,
        e.status,
        e.direccion,
        e.departamento,
        e.detalles,
        e.updated_at,
        p.id AS pedido_id,
        p.usuario_id,
        p.detalle_productos,
        p.total_amount,
        p.shipping_type,
        p.payment_provider,
        p.payment_mode
      FROM envio e
      INNER JOIN pedido p ON p.id = e.pedido_id
      ${isAdmin ? '' : 'WHERE p.usuario_id = $1'}
      ORDER BY e.updated_at DESC, e.id DESC
    `;
    const params = isAdmin ? [] : [requester.userId];
    const { rows } = await dbPool.query(query, params);

    res.status(200).json({
      shipments: rows.map((row) => ({
        id: row.id,
        status: row.status,
        orderId: row.pedido_id,
        userId: row.usuario_id,
        detail: row.detalle_productos,
        totalAmount: Number(row.total_amount),
        shippingType: row.shipping_type,
        paymentProvider: row.payment_provider,
        paymentMode: row.payment_mode,
        address: row.direccion,
        apartment: row.departamento,
        details: row.detalles,
        updatedAt: row.updated_at,
      })),
    });
  } catch (error) {
    reportDatabaseIssue('shipments-list', error);
    res.status(500).json({ message: formatDatabaseIssue(error) });
  }
});

app.patch('/api/shipments/:id/status', async (req, res) => {
  const requester = buildRequester(req);
  const shipmentId = Number(req.params.id);
  const nextStatus =
    typeof req.body?.status === 'string' ? req.body.status.trim().toLowerCase() : '';

  if (!requester.userId && requester.role !== 'admin') {
    res.status(401).json({ message: 'Debes iniciar sesion para actualizar envios.' });
    return;
  }

  if (!Number.isInteger(shipmentId) || shipmentId <= 0) {
    res.status(400).json({ message: 'Id de envio invalido.' });
    return;
  }

  if (![SHIPMENT_STATUS.ENVIADO, SHIPMENT_STATUS.RECIBIDO].includes(nextStatus)) {
    res.status(400).json({ message: 'Estado objetivo invalido.' });
    return;
  }

  const client = await dbPool.connect();

  try {
    await client.query('BEGIN');

    const { rows } = await client.query(
      `
        SELECT e.id, e.status, p.usuario_id
        FROM envio e
        INNER JOIN pedido p ON p.id = e.pedido_id
        WHERE e.id = $1
        FOR UPDATE
      `,
      [shipmentId],
    );

    if (!rows.length) {
      await client.query('ROLLBACK');
      res.status(404).json({ message: 'Envio no encontrado.' });
      return;
    }

    const shipment = rows[0];

    if (!isValidShipmentTransition(shipment.status, nextStatus)) {
      await client.query('ROLLBACK');
      res.status(409).json({
        message: `No se puede cambiar de ${shipment.status} a ${nextStatus}.`,
      });
      return;
    }

    if (nextStatus === SHIPMENT_STATUS.ENVIADO && requester.role !== 'admin') {
      await client.query('ROLLBACK');
      res.status(403).json({ message: 'Solo admin puede marcar un envio como enviado.' });
      return;
    }

    if (
      nextStatus === SHIPMENT_STATUS.RECIBIDO &&
      requester.role !== 'admin' &&
      Number(shipment.usuario_id) !== requester.userId
    ) {
      await client.query('ROLLBACK');
      res.status(403).json({ message: 'Solo el duenio del pedido puede confirmar recibido.' });
      return;
    }

    await client.query(
      `
        UPDATE envio
        SET status = $1,
            updated_at = NOW()
        WHERE id = $2
      `,
      [nextStatus, shipmentId],
    );

    await client.query(
      `
        UPDATE pedido
        SET status = $1,
            updated_at = NOW()
        WHERE id = (SELECT pedido_id FROM envio WHERE id = $2)
      `,
      [nextStatus, shipmentId],
    );

    await client.query('COMMIT');

    res.status(200).json({
      message: `Estado actualizado a ${nextStatus}.`,
      shipmentId,
      status: nextStatus,
    });
  } catch (error) {
    await client.query('ROLLBACK');
    reportDatabaseIssue('shipment-status', error);
    res.status(500).json({ message: formatDatabaseIssue(error) });
  } finally {
    client.release();
  }
});

app.post('/api/auth/login', async (req, res) => {
  const { username, password } = parseCredentials(req.body);

  if (!username || !password) {
    res.status(400).json({ message: 'Usuario y contraseña son obligatorios.' });
    return;
  }

  try {
    const { rows } = await dbPool.query(
      `
        SELECT id, username, password, role, failed_login_attempts, lock_until
        FROM usuario
        WHERE username = $1 AND is_active = TRUE
        LIMIT 1
      `,
      [username],
    );

    if (!rows.length) {
      res.status(401).json({ message: 'Credenciales invalidas.' });
      return;
    }

    const user = rows[0];
    const lockUntil = user.lock_until ? new Date(user.lock_until) : null;

    if (lockUntil && lockUntil.getTime() > Date.now()) {
      res.status(423).json({ message: buildLockMessage(lockUntil) });
      return;
    }

    if (user.password !== password) {
      const nextAttemptCount = Number(user.failed_login_attempts || 0) + 1;

      if (nextAttemptCount >= MAX_LOGIN_ATTEMPTS) {
        await dbPool.query(
          `
            UPDATE usuario
            SET failed_login_attempts = 0,
                lock_until = NOW() + ($1::text || ' minutes')::interval,
                updated_at = NOW()
            WHERE id = $2
          `,
          [String(LOCK_MINUTES), user.id],
        );

        res.status(423).json({
          message: `Superaste ${MAX_LOGIN_ATTEMPTS} intentos fallidos. Cuenta bloqueada por ${LOCK_MINUTES} minutos.`,
        });
        return;
      }

      await dbPool.query(
        `
          UPDATE usuario
          SET failed_login_attempts = $1,
              updated_at = NOW()
          WHERE id = $2
        `,
        [nextAttemptCount, user.id],
      );

      res.status(401).json({ message: 'Credenciales invalidas.' });
      return;
    }

    await dbPool.query(
      `
        UPDATE usuario
        SET failed_login_attempts = 0,
            lock_until = NULL,
            updated_at = NOW()
        WHERE id = $1
      `,
      [user.id],
    );

    res.status(200).json({
      user: mapAuthUser(user),
      message: 'Inicio de sesion correcto.',
    });
  } catch (error) {
    reportDatabaseIssue('auth', error);
    res.status(503).json({ message: formatDatabaseIssue(error) });
  }
});

app.post('/api/auth/forgot-password', async (req, res) => {
  const { username } = parsePasswordRecoveryRequest(req.body);

  if (!username) {
    res.status(400).json({ message: 'Usuario obligatorio para recuperar contraseña.' });
    return;
  }

  try {
    const { rows } = await dbPool.query(
      `
        SELECT id
        FROM usuario
        WHERE username = $1 AND is_active = TRUE
        LIMIT 1
      `,
      [username],
    );

    if (!rows.length) {
      res
        .status(200)
        .json({ message: 'Si el usuario existe, se genero un token de recuperacion.' });
      return;
    }

    const resetToken = crypto.randomBytes(16).toString('hex');

    await dbPool.query(
      `
        UPDATE usuario
        SET reset_token = $1,
            reset_token_expires_at = NOW() + ($2::text || ' minutes')::interval,
            updated_at = NOW()
        WHERE id = $3
      `,
      [resetToken, String(RESET_TOKEN_EXPIRY_MINUTES), rows[0].id],
    );

    res.status(200).json({
      message: 'Token de recuperacion generado. Usalo para restablecer tu contraseña.',
      resetToken,
      expiresInMinutes: RESET_TOKEN_EXPIRY_MINUTES,
    });
  } catch (error) {
    reportDatabaseIssue('forgot-password', error);
    res.status(503).json({ message: formatDatabaseIssue(error) });
  }
});

app.post('/api/auth/reset-password', async (req, res) => {
  const { username, token, newPassword } = parsePasswordResetRequest(req.body);

  if (!username || !token || !newPassword) {
    res.status(400).json({ message: 'Usuario, token y nueva contraseña son obligatorios.' });
    return;
  }

  if (newPassword.length < 6) {
    res.status(400).json({ message: 'La nueva contraseña debe tener al menos 6 caracteres.' });
    return;
  }

  try {
    const { rows } = await dbPool.query(
      `
        SELECT id
        FROM usuario
        WHERE username = $1
          AND reset_token = $2
          AND reset_token_expires_at IS NOT NULL
          AND reset_token_expires_at > NOW()
          AND is_active = TRUE
        LIMIT 1
      `,
      [username, token],
    );

    if (!rows.length) {
      res.status(400).json({ message: 'Token invalido o expirado.' });
      return;
    }

    await dbPool.query(
      `
        UPDATE usuario
        SET password = $1,
            reset_token = NULL,
            reset_token_expires_at = NULL,
            failed_login_attempts = 0,
            lock_until = NULL,
            updated_at = NOW()
        WHERE id = $2
      `,
      [newPassword, rows[0].id],
    );

    res.status(200).json({ message: 'Contraseña actualizada correctamente.' });
  } catch (error) {
    reportDatabaseIssue('reset-password', error);
    res.status(503).json({ message: formatDatabaseIssue(error) });
  }
});

app.post('/api/auth/register', async (req, res) => {
  const { username, password } = parseCredentials(req.body);

  if (!username || !password) {
    res.status(400).json({ message: 'Usuario y contraseña son obligatorios.' });
    return;
  }

  if (username.length < 3) {
    res.status(400).json({ message: 'El usuario debe tener al menos 3 caracteres.' });
    return;
  }

  if (password.length < 6) {
    res.status(400).json({ message: 'La contraseña debe tener al menos 6 caracteres.' });
    return;
  }

  try {
    const existingUser = await dbPool.query(
      `
        SELECT id
        FROM usuario
        WHERE username = $1
        LIMIT 1
      `,
      [username],
    );

    if (existingUser.rows.length) {
      res.status(409).json({ message: 'Ese nombre de usuario ya existe.' });
      return;
    }

    const createdUser = await dbPool.query(
      `
        INSERT INTO usuario (username, password, role, is_active)
        VALUES ($1, $2, 'usuario', TRUE)
        RETURNING id, username, role
      `,
      [username, password],
    );

    res.status(201).json({
      user: mapAuthUser(createdUser.rows[0]),
      message: 'Cuenta creada correctamente.',
    });
  } catch (error) {
    reportDatabaseIssue('register', error);
    res.status(503).json({ message: formatDatabaseIssue(error) });
  }
});

app.get('/api/admin/catalog', async (req, res) => {
  if (!requireAdmin(req, res)) {
    return;
  }

  const result = await queryCatalog(
    `${adminCatalogQuery} ORDER BY item_type ASC, updated_at DESC, name ASC`,
  );
  res.status(200).json(result);
});

app.post('/api/admin/products', async (req, res) => {
  if (!requireAdmin(req, res)) {
    return;
  }

  const items = Array.isArray(req.body?.items) ? req.body.items : [req.body];
  const sanitizedItems = [];

  for (const item of items) {
    const parsed = parseProductPayload(item);

    if (!parsed.ok) {
      res.status(400).json({ message: parsed.message });
      return;
    }

    sanitizedItems.push(parsed.payload);
  }

  const client = await dbPool.connect();

  try {
    await client.query('BEGIN');

    for (const item of sanitizedItems) {
      const config = getItemConfig(item.itemType);
      const productResult = await client.query(
        'SELECT id FROM producto WHERE nombre = $1 LIMIT 1',
        [config.productName],
      );

      if (!productResult.rows.length) {
        throw new Error(`No existe la categoria ${config.productName}.`);
      }

      await client.query(
        `
          INSERT INTO ${config.tableName} (producto_id, nombre, modelo, precio, stock, is_active)
          VALUES ($1, $2, $3, $4, $5, $6)
        `,
        [productResult.rows[0].id, item.name, item.model, item.price, item.stock, item.isActive],
      );
    }

    await client.query('COMMIT');
    res.status(201).json({ message: 'Productos agregados correctamente.' });
  } catch (error) {
    await client.query('ROLLBACK');
    reportDatabaseIssue('admin-create', error);
    res.status(500).json({ message: formatDatabaseIssue(error) });
  } finally {
    client.release();
  }
});

app.patch('/api/admin/products/status', async (req, res) => {
  if (!requireAdmin(req, res)) {
    return;
  }

  const itemType =
    typeof req.body?.itemType === 'string' ? req.body.itemType.trim().toLowerCase() : '';
  const ids = Array.isArray(req.body?.ids)
    ? req.body.ids
        .map((value) => Number(value))
        .filter((value) => Number.isInteger(value) && value > 0)
    : [];
  const isActive = typeof req.body?.isActive === 'boolean' ? req.body.isActive : null;
  const config = getItemConfig(itemType);

  if (!config || !ids.length || isActive === null) {
    res.status(400).json({ message: 'Datos invalidos para actualizar el estado.' });
    return;
  }

  try {
    const result = await dbPool.query(
      `
        UPDATE ${config.tableName}
        SET is_active = $1, updated_at = NOW()
        WHERE id = ANY($2::int[])
      `,
      [isActive, ids],
    );

    res.status(200).json({
      message: isActive
        ? 'Productos reactivados correctamente.'
        : 'Productos deshabilitados correctamente.',
      affectedRows: result.rowCount,
    });
  } catch (error) {
    reportDatabaseIssue('admin-status', error);
    res.status(500).json({ message: formatDatabaseIssue(error) });
  }
});

app.patch('/api/admin/products/:itemType/:id', async (req, res) => {
  if (!requireAdmin(req, res)) {
    return;
  }

  const itemType =
    typeof req.params.itemType === 'string' ? req.params.itemType.trim().toLowerCase() : '';
  const productId = Number(req.params.id);
  const config = getItemConfig(itemType);
  const updates = [];
  const values = [];

  if (!config || !Number.isInteger(productId) || productId <= 0) {
    res.status(400).json({ message: 'Producto invalido.' });
    return;
  }

  if (typeof req.body?.name === 'string' && req.body.name.trim()) {
    values.push(req.body.name.trim());
    updates.push(`nombre = $${values.length}`);
  }

  if (typeof req.body?.model === 'string' && req.body.model.trim()) {
    values.push(req.body.model.trim());
    updates.push(`modelo = $${values.length}`);
  }

  if (req.body?.price !== undefined) {
    const price = Number(req.body.price);

    if (!Number.isFinite(price) || price <= 0) {
      res.status(400).json({ message: 'El precio debe ser un numero mayor a cero.' });
      return;
    }

    values.push(price);
    updates.push(`precio = $${values.length}`);
  }

  if (req.body?.stock !== undefined) {
    const stock = Number(req.body.stock);

    if (!Number.isInteger(stock) || stock < 0) {
      res.status(400).json({ message: 'El stock debe ser un entero mayor o igual a cero.' });
      return;
    }

    values.push(stock);
    updates.push(`stock = $${values.length}`);
  }

  if (typeof req.body?.isActive === 'boolean') {
    values.push(req.body.isActive);
    updates.push(`is_active = $${values.length}`);
  }

  if (!updates.length) {
    res.status(400).json({ message: 'No se recibieron cambios para aplicar.' });
    return;
  }

  values.push(productId);

  try {
    await dbPool.query(
      `
        UPDATE ${config.tableName}
        SET ${updates.join(', ')}, updated_at = NOW()
        WHERE id = $${values.length}
      `,
      values,
    );

    res.status(200).json({ message: 'Producto actualizado correctamente.' });
  } catch (error) {
    reportDatabaseIssue('admin-update', error);
    res.status(500).json({ message: formatDatabaseIssue(error) });
  }
});

app.get('/api/admin/categories', async (req, res) => {
  if (!requireAdmin(req, res)) {
    return;
  }

  try {
    const { rows } = await dbPool.query(
      `
        SELECT
          p.id,
          p.nombre,
          p.is_active,
          (
            CASE
              WHEN LOWER(p.nombre) = 'bicicleta' THEN (SELECT COUNT(*) FROM bicicleta)
              WHEN LOWER(p.nombre) = 'repuesto' THEN (SELECT COUNT(*) FROM repuesto)
              ELSE 0
            END
          ) AS total_items
        FROM producto p
        ORDER BY p.nombre ASC
      `,
    );

    res.status(200).json({
      categories: rows.map((row) => ({
        id: row.id,
        name: row.nombre,
        isActive: row.is_active,
        totalItems: Number(row.total_items || 0),
      })),
    });
  } catch (error) {
    reportDatabaseIssue('admin-categories', error);
    res.status(500).json({ message: formatDatabaseIssue(error) });
  }
});

app.patch('/api/admin/categories/:id/status', async (req, res) => {
  if (!requireAdmin(req, res)) {
    return;
  }

  const categoryId = Number(req.params.id);
  const isActive = typeof req.body?.isActive === 'boolean' ? req.body.isActive : null;

  if (!Number.isInteger(categoryId) || categoryId <= 0 || isActive === null) {
    res.status(400).json({ message: 'Datos invalidos para actualizar categoria.' });
    return;
  }

  try {
    const result = await dbPool.query(
      `
        UPDATE producto
        SET is_active = $1,
            updated_at = NOW()
        WHERE id = $2
      `,
      [isActive, categoryId],
    );

    if (!result.rowCount) {
      res.status(404).json({ message: 'Categoria no encontrada.' });
      return;
    }

    res.status(200).json({
      message: isActive
        ? 'Categoria activada correctamente.'
        : 'Categoria desactivada correctamente.',
    });
  } catch (error) {
    reportDatabaseIssue('admin-category-status', error);
    res.status(500).json({ message: formatDatabaseIssue(error) });
  }
});

app.get('/', (_req, res) => {
  if (frontendAvailable) {
    res.sendFile(frontendIndexPath);
    return;
  }

  res.status(200).json({ message: 'Bicicleteria API activa' });
});

if (frontendAvailable) {
  app.use(express.static(frontendDistPath));

  app.use((req, res, next) => {
    if (req.method !== 'GET') {
      next();
      return;
    }

    if (req.path.startsWith('/api') || req.path === '/health') {
      next();
      return;
    }

    res.sendFile(frontendIndexPath);
  });
} else {
  app.use((req, res, next) => {
    if (
      req.method === 'GET' &&
      req.path !== '/' &&
      !req.path.startsWith('/api') &&
      req.path !== '/health'
    ) {
      res.status(404).json({ message: 'Frontend no disponible en este entorno' });
      return;
    }

    next();
  });
}

function startServer() {
  return app.listen(port, () => {
    if (frontendAvailable) {
      console.log(`Frontend compilado detectado en ${frontendDistPath}`);
    } else {
      console.warn(
        `Frontend compilado no encontrado en ${frontendDistPath}. Se servira solo la API.`,
      );
    }

    console.log(`Servidor escuchando en puerto ${port}`);
  });
}

if (require.main === module) {
  startServer();
}

module.exports = {
  app,
  startServer,
  buildLegacyShipment,
  parseLegacyPaymentPayload,
};
