CREATE TABLE IF NOT EXISTS bicicleta (
    id          SERIAL PRIMARY KEY,
    producto_id INTEGER NOT NULL REFERENCES producto(id),
    nombre      VARCHAR(150) NOT NULL,
    modelo      VARCHAR(150) NOT NULL,
    precio      NUMERIC(12,2) NOT NULL,
    is_active   BOOLEAN   NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMP NOT NULL DEFAULT NOW()
);
