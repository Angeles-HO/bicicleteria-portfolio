CREATE TABLE IF NOT EXISTS pedido (
    id SERIAL PRIMARY KEY,
    usuario_id INTEGER NOT NULL REFERENCES usuario(id),
    shipping_type VARCHAR(20) NOT NULL CHECK (shipping_type IN ('retiro', 'domicilio')),
    payment_method VARCHAR(30) NOT NULL,
    payment_provider VARCHAR(30),
    payment_mode VARCHAR(20),
    payment_reference VARCHAR(120),
    payment_redirect_url TEXT,
    detalle_productos TEXT NOT NULL,
    total_amount NUMERIC(12, 2) NOT NULL CHECK (total_amount > 0),
    status VARCHAR(20) NOT NULL CHECK (status IN ('pendiente', 'enviado', 'recibido')),
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pedido_item (
    id SERIAL PRIMARY KEY,
    pedido_id INTEGER NOT NULL REFERENCES pedido(id) ON DELETE CASCADE,
    item_type VARCHAR(20) NOT NULL CHECK (item_type IN ('bicicleta', 'repuesto')),
    item_id INTEGER NOT NULL,
    quantity INTEGER NOT NULL CHECK (quantity > 0)
);

CREATE TABLE IF NOT EXISTS envio (
    id SERIAL PRIMARY KEY,
    pedido_id INTEGER NOT NULL UNIQUE REFERENCES pedido(id) ON DELETE CASCADE,
    direccion VARCHAR(180) NOT NULL,
    departamento VARCHAR(80) NOT NULL,
    detalles TEXT NOT NULL,
    status VARCHAR(20) NOT NULL CHECK (status IN ('pendiente', 'enviado', 'recibido')),
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pedido_usuario_id ON pedido(usuario_id);
CREATE INDEX IF NOT EXISTS idx_envio_status ON envio(status);
