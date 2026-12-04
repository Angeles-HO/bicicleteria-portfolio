CREATE TABLE IF NOT EXISTS usuario (
    id          SERIAL PRIMARY KEY,
    username    VARCHAR(80) NOT NULL UNIQUE,
    password    VARCHAR(120) NOT NULL,
    role        VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'usuario')),
    is_active   BOOLEAN NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMP NOT NULL DEFAULT NOW()
);