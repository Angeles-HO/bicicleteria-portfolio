#!/usr/bin/env python3
"""Cliente de prueba para los endpoints de pago y envio del backend Express.

Uso:
  python src/main/Backend/scripts/legacy/pago_service.py
  API_BASE_URL=http://localhost:3000 python src/main/Backend/scripts/legacy/pago_service.py
"""

import json
import os
import urllib.error
import urllib.request

API_BASE_URL = os.getenv('API_BASE_URL', 'http://localhost:3000').rstrip('/')


def post_json(path, payload):
    body = json.dumps(payload).encode('utf-8')
    request = urllib.request.Request(
        f'{API_BASE_URL}{path}',
        data=body,
        headers={'Content-Type': 'application/json'},
        method='POST',
    )

    with urllib.request.urlopen(request, timeout=10) as response:
        return json.loads(response.read().decode('utf-8'))


def get_json(path):
    request = urllib.request.Request(f'{API_BASE_URL}{path}', method='GET')

    with urllib.request.urlopen(request, timeout=10) as response:
        return json.loads(response.read().decode('utf-8'))


def main():
    print(f'Consultando backend: {API_BASE_URL}')

    envio = get_json('/api/envio/1')
    print('Envio de ejemplo:')
    print(json.dumps(envio, indent=2, ensure_ascii=False))

    pago = post_json(
        '/api/crear-pago',
        {
            'metodo': 'banco',
            'precio_total': 189999.99,
            'detalle_productos': 'Bicicleta urbana + kit de seguridad',
        },
    )
    print('Pago de ejemplo:')
    print(json.dumps(pago, indent=2, ensure_ascii=False))


if __name__ == '__main__':
    try:
        main()
    except urllib.error.URLError as error:
        print(f'No se pudo conectar a {API_BASE_URL}: {error}')
        raise SystemExit(1)
