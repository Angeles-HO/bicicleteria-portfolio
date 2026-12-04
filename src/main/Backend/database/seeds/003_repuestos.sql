-- Repuestos de ejemplo
INSERT INTO repuesto (producto_id, nombre, modelo, precio)
SELECT p.id, v.nombre, v.modelo, v.precio
FROM (VALUES
    ('Cadena Shimano 11v',      'CN-HG701',    12999.99),
    ('Freno Disco Hidráulico',  'FDH-200',     18999.99),
    ('Neumático 29x2.25',       'NT-2925',      8999.99),
    ('Manubrio Aluminio',       'MA-31.8',      6999.99),
    ('Sillín Ergonómico',       'SE-PRO',       9999.99),
    ('Pedales Plataforma',      'PP-ALU',       5499.99),
    ('Cámara 29 válvula presta','CAM-29P',      2499.99),
    ('Piñón Cassette 11-42T',   'CS-1142',     14999.99),
    ('Horquilla Suspensión',    'HS-120',      89999.99),
    ('Rotor Disco 180mm',       'RD-180',       7999.99),
    ('Juego de Cubiertas Ruta', 'JCR-700',     28999.99),
    ('Kit Tubeless 29',         'KT-29',       15999.99),
    ('Puños Antideslizantes',   'PA-LOCK',      4999.99),
    ('Luz Delantera USB',       'LDU-900',      6499.99),
    ('Portacaramañola Alloy',   'PCA-01',       3599.99),
    ('Cambio Trasero Deore',    'CTD-12',      45999.99),
    ('Plato Narrow Wide',       'PNW-34',      18999.99),
    ('Set Pastillas de Freno',  'SPF-01',       4299.99),
    ('Computadora Ciclo',       'CC-500',      24999.99)
) AS v(nombre, modelo, precio)
CROSS JOIN producto p
WHERE p.nombre = 'Repuesto'
  AND NOT EXISTS (
      SELECT 1 FROM repuesto r
      WHERE r.nombre = v.nombre AND r.modelo = v.modelo
  );
