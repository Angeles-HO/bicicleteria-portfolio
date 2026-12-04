-- Bicicletas de ejemplo
INSERT INTO bicicleta (producto_id, nombre, modelo, precio)
SELECT p.id, v.nombre, v.modelo, v.precio
FROM (VALUES
    ('Mountain Bike Pro',    'MTB-2026',   189999.99),
    ('Ruta Carbono Elite',   'RCE-500',    349999.99),
    ('BMX Street Fighter',   'BMX-SF',      74999.99),
    ('Urbana City Comfort',  'UCC-100',    124999.99),
    ('Plegable CompactGo',   'PCG-200',     99999.99),
    ('Mountain Bike Junior', 'MTB-JR',      64999.99),
    ('Gravel Adventure',     'GRV-800',    279999.99),
    ('E-Bike Urbana Flow',   'EBF-350',    599999.99),
    ('Fixie Asphalt',        'FIX-101',     89999.99),
    ('Downhill Beast',       'DHB-900',    459999.99),
    ('Touring Patagonia',    'TRP-620',    214999.99),
    ('Infantil Comet',       'INF-16',      58999.99),
    ('Trail Alloy XT',       'TAX-740',    259999.99),
    ('City Step Easy',       'CSE-210',    132499.99),
    ('Triathlon Aero One',   'TAO-1',      689999.99)
) AS v(nombre, modelo, precio)
CROSS JOIN producto p
WHERE p.nombre = 'Bicicleta'
  AND NOT EXISTS (
      SELECT 1 FROM bicicleta b
      WHERE b.nombre = v.nombre AND b.modelo = v.modelo
  );
