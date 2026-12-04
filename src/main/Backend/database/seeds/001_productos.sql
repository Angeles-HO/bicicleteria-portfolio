-- Categorías de producto
INSERT INTO producto (nombre)
VALUES ('Bicicleta')
ON CONFLICT (nombre) DO NOTHING;

INSERT INTO producto (nombre)
VALUES ('Repuesto')
ON CONFLICT (nombre) DO NOTHING;

INSERT INTO producto (nombre)
VALUES ('Accesorio')
ON CONFLICT (nombre) DO NOTHING;
