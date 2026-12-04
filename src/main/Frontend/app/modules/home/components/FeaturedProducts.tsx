import { Link } from 'react-router-dom';
import type { FeaturedProductCard } from '../../../shared/model/catalog.model';
import { useCart } from '../../../shared/cart/CartContext';
import type { CatalogItem } from '../../../shared/model/catalog.model';
import './featured-products.scss';

interface FeaturedProductsProps {
  products: readonly FeaturedProductCard[];
}

export function FeaturedProducts({ products }: FeaturedProductsProps) {
  const { addItem } = useCart();

  const toCatalogItem = (product: FeaturedProductCard): CatalogItem => ({
    id: product.itemId,
    itemType: product.itemType,
    productTypeId: 0,
    productType: product.itemType === 'bicicleta' ? 'Bicicletas' : 'Repuestos',
    name: product.name,
    model: product.model,
    price: product.priceValue,
    stock: product.itemType === 'bicicleta' ? 1 : 10,
    isActive: true,
    categoryIsActive: true,
    updatedAt: new Date().toISOString(),
  });

  return (
    <section className="featured-products" aria-label="Productos destacados de la tienda">
      <h2>Productos Destacados</h2>

      <div className="featured-products__grid">
        {products.map((product) => (
          <article className="featured-products__card" key={product.id}>
            <div className="featured-products__image-wrap">
              <img src={product.imageUrl} alt={product.imageAlt} loading="lazy" />
            </div>

            <div className="featured-products__body">
              <h3>{product.name}</h3>
              <p>{product.category}</p>

              <div className="featured-products__meta">
                <strong>{product.price}</strong>
                <div className="featured-products__actions">
                  <Link to={product.link}>Ver</Link>
                  <button
                    type="button"
                    onClick={() => {
                      addItem(toCatalogItem(product), 1);
                    }}
                  >
                    Agregar
                  </button>
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
