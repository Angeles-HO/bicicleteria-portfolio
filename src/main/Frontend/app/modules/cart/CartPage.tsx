import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { API_BASE_URL } from '../../configs/app.constants';
import { useAuth } from '../../shared/auth/AuthContext';
import { useCart } from '../../shared/cart/CartContext';
import type { CatalogItemType } from '../../shared/model/catalog.model';
import { Alert } from '../../shared/ui/alert/Alert';
import { formatCurrency } from '../../shared/utils/catalog';
import './cart.scss';

type ShippingType = 'retiro' | 'domicilio';
type PaymentType = 'mercadopago' | 'transferencia';
type CheckoutMethod = 'banco' | 'mercadopago';

function itemTypeLabel(type: CatalogItemType) {
  return type === 'bicicleta' ? 'Bicicleta' : 'Repuesto';
}

export function CartPage() {
  const { user } = useAuth();
  const location = useLocation();
  const { items, subtotal, updateQuantity, removeItem, clearCart } = useCart();
  const [shippingType, setShippingType] = useState<ShippingType>('retiro');
  const [paymentType, setPaymentType] = useState<PaymentType>('mercadopago');
  const [isSubmittingCheckout, setIsSubmittingCheckout] = useState(false);
  const [checkoutMessage, setCheckoutMessage] = useState('');
  const [cartMessage, setCartMessage] = useState('');
  const [directBuyMessage, setDirectBuyMessage] = useState('');
  const [shippingStreet, setShippingStreet] = useState('');
  const [shippingApartment, setShippingApartment] = useState('');
  const [shippingDetails, setShippingDetails] = useState('');

  useEffect(() => {
    const state = location.state as { directBuy?: boolean; productName?: string } | null;

    if (state?.directBuy) {
      setDirectBuyMessage(
        state.productName
          ? `Compra directa preparada para ${state.productName}. Solo confirma el checkout.`
          : 'Compra directa preparada. Solo confirma el checkout.',
      );
    }
  }, [location.state]);

  const shippingCost = useMemo(() => {
    if (shippingType === 'domicilio') {
      return subtotal * 0.05;
    }

    return 0;
  }, [shippingType, subtotal]);

  const total = subtotal + shippingCost;

  const paymentLabel =
    paymentType === 'mercadopago' ? 'Mercado Pago' : 'Transferencia (CVU/CBU, alias, CUIT)';

  const paymentMethodByType: Record<PaymentType, 'banco' | 'mercadopago'> = {
    mercadopago: 'mercadopago',
    transferencia: 'banco',
  };

  const submitCheckout = async (
    checkoutMethod: CheckoutMethod,
    detalleProductos: string,
    amount: number,
  ) => {
    if (!user?.id) {
      throw new Error('Debes iniciar sesion para finalizar la compra.');
    }

    const checkoutItems = items.map((entry) => ({
      itemType: entry.item.itemType,
      id: entry.item.id,
      quantity: entry.quantity,
    }));

    const response = await fetch(`${API_BASE_URL}/api/checkout`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        userId: user.id,
        metodo: checkoutMethod,
        shippingType,
        shippingAddress:
          shippingType === 'domicilio'
            ? {
                street: shippingStreet.trim(),
                apartment: shippingApartment.trim(),
                details: shippingDetails.trim(),
              }
            : null,
        precio_total: Number(amount.toFixed(2)),
        detalle_productos: detalleProductos,
        items: checkoutItems,
      }),
    });

    const payload = (await response.json()) as {
      message?: string;
      instrucciones?: string;
      banco?: string;
      alias?: string;
      url_redireccion?: string;
      shipment?: { id: number; status: string } | null;
      orderId?: number;
      mode?: string;
      provider?: string;
    };

    if (!response.ok) {
      throw new Error(payload.message ?? 'No se pudo procesar el checkout.');
    }

    return payload;
  };

  return (
    <section className="cart-page">
      <article className="card cart-page__list">
        <div className="cart-page__header">
          <h1>Tu carrito</h1>
          <Link to="/tienda">Seguir comprando</Link>
        </div>

        {!items.length ? (
          <p className="cart-page__empty">No hay productos agregados todavia.</p>
        ) : (
          <div className="cart-table-wrap">
            <table className="table cart-table">
              <thead>
                <tr>
                  <th>Producto</th>
                  <th>Tipo</th>
                  <th>Precio</th>
                  <th>Stock</th>
                  <th>Cantidad</th>
                  <th>Subtotal</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {items.map((entry) => (
                  <tr key={entry.key}>
                    <td>{entry.item.name}</td>
                    <td>{itemTypeLabel(entry.item.itemType)}</td>
                    <td>{formatCurrency(entry.item.price)}</td>
                    <td>{entry.item.stock}</td>
                    <td>
                      <div className="cart-qty-controls">
                        <button
                          type="button"
                          onClick={() => {
                            const result = updateQuantity(entry.key, entry.quantity - 1);
                            setCartMessage(
                              result.ok ? '' : (result.message ?? 'No se pudo actualizar.'),
                            );
                          }}
                        >
                          -
                        </button>
                        <span>{entry.quantity}</span>
                        <button
                          type="button"
                          onClick={() => {
                            const result = updateQuantity(entry.key, entry.quantity + 1);
                            setCartMessage(
                              result.ok ? '' : (result.message ?? 'No se pudo actualizar.'),
                            );
                          }}
                        >
                          +
                        </button>
                      </div>
                    </td>
                    <td>{formatCurrency(entry.item.price * entry.quantity)}</td>
                    <td>
                      <button
                        type="button"
                        className="cart-table__remove"
                        onClick={() => removeItem(entry.key)}
                      >
                        Eliminar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {cartMessage ? <Alert variant="warning">{cartMessage}</Alert> : null}
      </article>

      <article className="card cart-page__checkout">
        <h2>Checkout</h2>

        {directBuyMessage ? (
          <Alert variant="info" title="Compra directa">
            {directBuyMessage}
          </Alert>
        ) : null}

        <div className="cart-summary">
          <p>
            <span>Subtotal</span>
            <strong>{formatCurrency(subtotal)}</strong>
          </p>
          <p>
            <span>Envio</span>
            <strong>
              {shippingType === 'domicilio' ? `${formatCurrency(shippingCost)} (5%)` : 'Sin cargo'}
            </strong>
          </p>
          <p className="cart-summary__total">
            <span>Total</span>
            <strong>{formatCurrency(total)}</strong>
          </p>
        </div>

        <form
          className="form-grid"
          onSubmit={async (event) => {
            event.preventDefault();
            setCheckoutMessage('');

            if (!items.length) {
              setCheckoutMessage('Agrega productos antes de finalizar la compra.');
              return;
            }

            const unavailableItem = items.find((entry) => entry.quantity > entry.item.stock);

            if (unavailableItem) {
              setCheckoutMessage(
                `Stock insuficiente para ${unavailableItem.item.name}. Disponible: ${unavailableItem.item.stock}.`,
              );
              return;
            }

            if (shippingType === 'domicilio') {
              if (!shippingStreet.trim() || !shippingApartment.trim() || !shippingDetails.trim()) {
                setCheckoutMessage(
                  'Para envio a domicilio completa direccion, depto y detalles de entrega.',
                );
                return;
              }
            }

            const detalleProductos = items
              .map((entry) => `${entry.item.name} x${entry.quantity}`)
              .join(', ')
              .slice(0, 300);

            setIsSubmittingCheckout(true);

            try {
              const payload = await submitCheckout(
                paymentMethodByType[paymentType],
                detalleProductos,
                total,
              );

              if (payload.instrucciones) {
                setCheckoutMessage(
                  `${payload.instrucciones} ${payload.banco ? `Banco: ${payload.banco}.` : ''} ${payload.alias ? `Alias: ${payload.alias}.` : ''}`.trim(),
                );
              } else {
                const trackingMessage = payload.shipment?.id
                  ? ` Numero de envio: #${payload.shipment.id}. Puedes gestionarlo en /seguimiento.`
                  : '';

                const mockPaymentMessage =
                  payload.provider === 'mercadopago' && payload.mode === 'mock'
                    ? ' Mercado Pago esta en modo mock (sin MP_ACCESS_TOKEN), por eso no se abrira checkout real.'
                    : '';

                setCheckoutMessage(
                  `Compra confirmada. Pago: ${paymentLabel}.${trackingMessage}${mockPaymentMessage}`,
                );
              }

              if (
                payload.url_redireccion &&
                !(payload.provider === 'mercadopago' && payload.mode === 'mock')
              ) {
                window.open(payload.url_redireccion, '_blank', 'noopener,noreferrer');
              }

              clearCart();
            } catch (error) {
              const message =
                error instanceof Error ? error.message : 'No se pudo completar el checkout.';
              setCheckoutMessage(message);
            } finally {
              setIsSubmittingCheckout(false);
            }
          }}
        >
          <label>
            Tipo de envio
            <select
              value={shippingType}
              onChange={(event) => setShippingType(event.target.value as ShippingType)}
            >
              <option value="retiro">Retirar en local</option>
              <option value="domicilio">Enviar a domicilio (+5%)</option>
            </select>
          </label>

          <label>
            Medio de pago
            <select
              value={paymentType}
              onChange={(event) => setPaymentType(event.target.value as PaymentType)}
            >
              <option value="mercadopago">Mercado Pago (tarjetas y dinero en cuenta)</option>
              <option value="transferencia">Transferencia (CVU/CBU, alias, CUIT)</option>
            </select>
          </label>

          {shippingType === 'domicilio' ? (
            <div className="card-payment-fields" aria-label="Datos de envio a domicilio">
              <label>
                Direccion
                <input
                  value={shippingStreet}
                  onChange={(event) => setShippingStreet(event.target.value)}
                  placeholder="Ej: Av. Siempre Viva 742"
                />
              </label>

              <div className="card-payment-fields__row">
                <label>
                  Depto / Piso
                  <input
                    value={shippingApartment}
                    onChange={(event) => setShippingApartment(event.target.value)}
                    placeholder="Ej: 3B"
                  />
                </label>

                <label>
                  Referencia principal
                  <input
                    value={shippingDetails}
                    onChange={(event) => setShippingDetails(event.target.value)}
                    placeholder="Porton negro, timbre Lopez"
                  />
                </label>
              </div>

              <p className="card-payment-fields__brand">
                Estado inicial del envio: pendiente. Luego podras marcar enviado/recibido en
                seguimiento.
              </p>
            </div>
          ) : null}

          <button type="submit" disabled={isSubmittingCheckout}>
            {isSubmittingCheckout ? 'Procesando checkout...' : 'Finalizar compra'}
          </button>
        </form>

        {checkoutMessage ? <Alert variant="success">{checkoutMessage}</Alert> : null}
      </article>
    </section>
  );
}
