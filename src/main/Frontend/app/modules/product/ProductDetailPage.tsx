import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { API_BASE_URL } from '../../configs/app.constants';
import { useCart } from '../../shared/cart/CartContext';
import { Alert } from '../../shared/ui/alert/Alert';
import type {
  CatalogApiResponse,
  CatalogItem,
  CatalogItemType,
} from '../../shared/model/catalog.model';
import { formatCurrency, getCatalogImage, getCatalogLabel } from '../../shared/utils/catalog';
import './product-detail.scss';

type LoadState = 'loading' | 'ready' | 'missing';

function parseRouteParams(itemTypeParam?: string, idParam?: string) {
  const parsedType =
    itemTypeParam === 'bicicleta' || itemTypeParam === 'repuesto' ? itemTypeParam : null;
  const parsedId = Number(idParam);

  return {
    itemType: parsedType as CatalogItemType | null,
    id: Number.isInteger(parsedId) && parsedId > 0 ? parsedId : null,
  };
}

export function ProductDetailPage() {
  const navigate = useNavigate();
  const { itemType: itemTypeParam, itemId: itemIdParam } = useParams();
  const { addItem, buyNowItem } = useCart();
  const [item, setItem] = useState<CatalogItem | null>(null);
  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [feedbackMessage, setFeedbackMessage] = useState('');

  const routeParams = useMemo(
    () => parseRouteParams(itemTypeParam, itemIdParam),
    [itemIdParam, itemTypeParam],
  );

  useEffect(() => {
    if (!routeParams.itemType || !routeParams.id) {
      setItem(null);
      setLoadState('missing');
      return;
    }

    setLoadState('loading');

    fetch(`${API_BASE_URL}/api/catalog`)
      .then((response) =>
        response.ok ? response.json() : Promise.reject(new Error('No se pudo consultar la API')),
      )
      .then((data: CatalogApiResponse) => {
        const matchedItem = data.items.find(
          (entry) => entry.itemType === routeParams.itemType && entry.id === routeParams.id,
        );

        if (!matchedItem) {
          setItem(null);
          setLoadState('missing');
          return;
        }

        setItem(matchedItem);
        setLoadState('ready');
      })
      .catch(() => {
        setItem(null);
        setLoadState('missing');
      });
  }, [routeParams.id, routeParams.itemType]);

  if (loadState === 'loading') {
    return (
      <section className="card product-detail-empty">
        <h2>Cargando producto...</h2>
      </section>
    );
  }

  if (!item || loadState === 'missing') {
    return (
      <section className="card product-detail-empty">
        <h2>Producto no encontrado</h2>
        <p>El producto que buscas no esta disponible.</p>
        <Link to="/tienda">Volver a la tienda</Link>
      </section>
    );
  }

  const imageUrl = getCatalogImage(item);

  return (
    <section className="product-detail">
      <article className="card product-detail__gallery">
        <div className="product-detail__thumbs" aria-hidden="true">
          {[1, 2, 3, 4].map((index) => (
            <button key={index} type="button">
              <img src={imageUrl} alt={`Vista ${index} de ${item.name}`} loading="lazy" />
            </button>
          ))}
        </div>

        <div className="product-detail__main-image">
          <img src={imageUrl} alt={item.name} loading="lazy" />
        </div>
      </article>

      <article className="card product-detail__info">
        <p className="product-detail__eyebrow">{getCatalogLabel(item)}</p>
        <h1>{item.name}</h1>
        <p className="product-detail__model">Modelo: {item.model}</p>
        <p className="product-detail__price">{formatCurrency(item.price)}</p>

        <ul className="product-detail__bullets">
          <li>Estado: {item.isActive ? 'Disponible' : 'Inactivo'}</li>
          <li>Stock: {item.stock > 0 ? `${item.stock} unidades` : 'Sin stock'}</li>
          <li>Entrega estimada: entre 24 y 72 horas.</li>
          <li>Garantia oficial de fabrica y soporte en local.</li>
        </ul>

        <div className="product-detail__actions">
          <button
            type="button"
            disabled={item.stock <= 0}
            onClick={() => {
              const result = addItem(item, 1);
              setFeedbackMessage(
                result.ok
                  ? 'Producto agregado al carrito.'
                  : (result.message ?? 'No se pudo agregar.'),
              );
            }}
          >
            Agregar al carrito
          </button>
          <button
            type="button"
            className="product-detail__buy-now"
            disabled={item.stock <= 0}
            onClick={() => {
              const result = buyNowItem(item);

              if (!result.ok) {
                setFeedbackMessage(result.message ?? 'No se pudo preparar la compra directa.');
                return;
              }

              navigate('/carrito', {
                state: {
                  directBuy: true,
                  productName: item.name,
                },
              });
            }}
          >
            {item.stock > 0 ? 'Comprar ahora' : 'Sin stock'}
          </button>
        </div>

        {feedbackMessage ? <Alert variant="success">{feedbackMessage}</Alert> : null}
      </article>

      <aside className="card product-detail__purchase">
        <h2>Opciones de envio</h2>
        <p>
          <strong>Retiro en local:</strong> sin costo adicional.
        </p>
        <p>
          <strong>Envio a domicilio:</strong> cargo del 5%.
        </p>

        <h3>Medios de pago</h3>
        <ul>
          <li>Efectivo (sucursal/factura online)</li>
          <li>Visa o Mastercard</li>
          <li>Transferencia (CVU/CBU, alias o CUIT)</li>
        </ul>

        <Link to="/carrito" className="product-detail__checkout-link">
          Ir al checkout
        </Link>
      </aside>
    </section>
  );
}
