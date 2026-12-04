import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { API_BASE_URL } from '../../configs/app.constants';
import { useCart } from '../../shared/cart/CartContext';
import type { CatalogApiResponse, CatalogItem } from '../../shared/model/catalog.model';
import { Alert } from '../../shared/ui/alert/Alert';
import { formatCurrency, getCatalogImage, getCatalogLabel } from '../../shared/utils/catalog';
import './inventory.scss';

type StoreCategory = 'todos' | 'bicicletas' | 'repuestos' | 'accesorios';

type SortValue = 'relevancia' | 'precio-asc' | 'precio-desc' | 'reciente';
type ItemCondition = 'todos' | 'nuevo' | 'usado';

const ACCESSORY_KEYWORDS = ['accesorio', 'casco', 'luz', 'pedal', 'cinta', 'maza', 'manubrio'];
const USED_KEYWORDS = ['usado', '2da', 'segunda'];

function normalizeText(value: string) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function parseCategory(value: string | null): StoreCategory {
  if (value === 'bicicletas' || value === 'repuestos' || value === 'accesorios') {
    return value;
  }

  return 'todos';
}

function inferBrand(item: CatalogItem) {
  const [firstNameWord = ''] = item.name.trim().split(/\s+/);
  const [firstTypeWord = ''] = item.productType.trim().split(/\s+/);
  const brand = firstNameWord.length > 2 ? firstNameWord : firstTypeWord;

  return brand || 'Other';
}

function inferStoreCategory(item: CatalogItem): Exclude<StoreCategory, 'todos'> {
  const searchable = normalizeText(`${item.name} ${item.model} ${item.productType}`);

  if (ACCESSORY_KEYWORDS.some((keyword) => searchable.includes(keyword))) {
    return 'accesorios';
  }

  return item.itemType === 'bicicleta' ? 'bicicletas' : 'repuestos';
}

function inferCondition(item: CatalogItem): Exclude<ItemCondition, 'todos'> {
  const searchable = normalizeText(`${item.name} ${item.model}`);
  return USED_KEYWORDS.some((keyword) => searchable.includes(keyword)) ? 'usado' : 'nuevo';
}

function isRecent(item: CatalogItem) {
  const updatedTime = new Date(item.updatedAt).getTime();

  if (Number.isNaN(updatedTime)) {
    return false;
  }

  const sevenDays = 7 * 24 * 60 * 60 * 1000;
  return Date.now() - updatedTime <= sevenDays;
}

export function InventoryPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { addItem } = useCart();
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [selectedModel, setSelectedModel] = useState('todos');
  const [selectedBrand, setSelectedBrand] = useState('todos');
  const [selectedType, setSelectedType] = useState('todos');
  const [selectedCondition, setSelectedCondition] = useState<ItemCondition>('todos');
  const [minPriceInput, setMinPriceInput] = useState('');
  const [maxPriceInput, setMaxPriceInput] = useState('');
  const [sortValue, setSortValue] = useState<SortValue>('relevancia');
  const [newOnly, setNewOnly] = useState(false);
  const [freeShippingOnly, setFreeShippingOnly] = useState(false);

  const selectedCategory = parseCategory(searchParams.get('categoria'));

  useEffect(() => {
    fetch(`${API_BASE_URL}/api/catalog`)
      .then((response) =>
        response.ok ? response.json() : Promise.reject(new Error('No se pudo consultar la API')),
      )
      .then((data: CatalogApiResponse) => {
        setItems(data.items);
      })
      .catch(() => {
        setItems([]);
      });
  }, []);

  const activeItems = useMemo(() => items.filter((item) => item.isActive), [items]);

  const modelOptions = useMemo(
    () =>
      Array.from(new Set(activeItems.map((item) => item.model))).sort((a, b) => a.localeCompare(b)),
    [activeItems],
  );

  const brandOptions = useMemo(
    () =>
      Array.from(new Set(activeItems.map((item) => inferBrand(item)))).sort((a, b) =>
        a.localeCompare(b),
      ),
    [activeItems],
  );

  const typeOptions = useMemo(
    () =>
      Array.from(new Set(activeItems.map((item) => item.productType))).sort((a, b) =>
        a.localeCompare(b),
      ),
    [activeItems],
  );

  const parsedMinPrice = minPriceInput ? Number(minPriceInput) : null;
  const parsedMaxPrice = maxPriceInput ? Number(maxPriceInput) : null;

  const filteredItems = useMemo(() => {
    const nextItems = activeItems.filter((item) => {
      const itemCategory = inferStoreCategory(item);
      const matchesCategory =
        selectedCategory === 'todos' ? true : itemCategory === selectedCategory;
      const matchesModel = selectedModel === 'todos' ? true : item.model === selectedModel;
      const matchesBrand = selectedBrand === 'todos' ? true : inferBrand(item) === selectedBrand;
      const matchesType = selectedType === 'todos' ? true : item.productType === selectedType;
      const condition = inferCondition(item);
      const matchesCondition =
        selectedCondition === 'todos' ? true : condition === selectedCondition;
      const matchesMinPrice = parsedMinPrice == null ? true : item.price >= parsedMinPrice;
      const matchesMaxPrice = parsedMaxPrice == null ? true : item.price <= parsedMaxPrice;
      const matchesNewOnly = newOnly ? isRecent(item) : true;
      const matchesFreeShipping = freeShippingOnly ? item.price >= 33000 : true;

      return (
        matchesCategory &&
        matchesModel &&
        matchesBrand &&
        matchesType &&
        matchesCondition &&
        matchesMinPrice &&
        matchesMaxPrice &&
        matchesNewOnly &&
        matchesFreeShipping
      );
    });

    const sortedItems = [...nextItems];

    if (sortValue === 'precio-asc') {
      sortedItems.sort((a, b) => a.price - b.price);
    } else if (sortValue === 'precio-desc') {
      sortedItems.sort((a, b) => b.price - a.price);
    } else if (sortValue === 'reciente') {
      sortedItems.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
    }

    return sortedItems;
  }, [
    activeItems,
    freeShippingOnly,
    newOnly,
    parsedMaxPrice,
    parsedMinPrice,
    selectedBrand,
    selectedCategory,
    selectedCondition,
    selectedModel,
    selectedType,
    sortValue,
  ]);

  const categoryCount = useMemo(
    () => ({
      bicicletas: activeItems.filter((item) => inferStoreCategory(item) === 'bicicletas').length,
      repuestos: activeItems.filter((item) => inferStoreCategory(item) === 'repuestos').length,
      accesorios: activeItems.filter((item) => inferStoreCategory(item) === 'accesorios').length,
    }),
    [activeItems],
  );

  const setCategory = (category: StoreCategory) => {
    const nextSearchParams = new URLSearchParams(searchParams);

    if (category === 'todos') {
      nextSearchParams.delete('categoria');
    } else {
      nextSearchParams.set('categoria', category);
    }

    setSearchParams(nextSearchParams, { replace: true });
  };

  return (
    <section className="store-page">
      <header className="store-page__header">
        <p className="store-page__breadcrumbs">Deportes y Fitness &gt; Ciclismo</p>

        <div className="store-page__headline-row">
          <div>
            <h1>Bicicletas y repuestos</h1>
            <p>{filteredItems.length.toLocaleString('es-AR')} resultados</p>
          </div>

          <label className="store-page__sort">
            <span>Ordenar por</span>
            <select
              value={sortValue}
              onChange={(event) => setSortValue(event.target.value as SortValue)}
            >
              <option value="relevancia">Mas relevantes</option>
              <option value="precio-asc">Menor precio</option>
              <option value="precio-desc">Mayor precio</option>
              <option value="reciente">Mas reciente</option>
            </select>
          </label>
        </div>

        <div className="store-page__quick-categories" aria-label="Categorias principales">
          <button
            type="button"
            className={selectedCategory === 'todos' ? 'is-active' : ''}
            onClick={() => setCategory('todos')}
          >
            Tienda
          </button>
          <button
            type="button"
            className={selectedCategory === 'bicicletas' ? 'is-active' : ''}
            onClick={() => setCategory('bicicletas')}
          >
            Bicicletas ({categoryCount.bicicletas})
          </button>
          <button
            type="button"
            className={selectedCategory === 'repuestos' ? 'is-active' : ''}
            onClick={() => setCategory('repuestos')}
          >
            Repuestos ({categoryCount.repuestos})
          </button>
          <button
            type="button"
            className={selectedCategory === 'accesorios' ? 'is-active' : ''}
            onClick={() => setCategory('accesorios')}
          >
            Accesorios ({categoryCount.accesorios})
          </button>
        </div>
      </header>

      <div className="store-page__layout">
        <aside className="card store-filters" aria-label="Filtros de tienda">
          <h2>Filtros</h2>

          <div className="store-filters__block">
            <h3>Entrega</h3>
            <label className="store-filters__toggle">
              <input
                type="checkbox"
                checked={newOnly}
                onChange={(event) => setNewOnly(event.target.checked)}
              />
              <span>Novedad</span>
            </label>
            <label className="store-filters__toggle">
              <input
                type="checkbox"
                checked={freeShippingOnly}
                onChange={(event) => setFreeShippingOnly(event.target.checked)}
              />
              <span>Envio gratis desde $ 33.000</span>
            </label>
          </div>

          <div className="store-filters__block">
            <h3>Categorias</h3>
            <button type="button" onClick={() => setCategory('repuestos')}>
              Repuestos
            </button>
            <button type="button" onClick={() => setCategory('accesorios')}>
              Accesorios para bicicletas
            </button>
            <button type="button" onClick={() => setCategory('bicicletas')}>
              Bicicletas
            </button>
          </div>

          <div className="store-filters__block">
            <h3>Modelos</h3>
            <select
              value={selectedModel}
              onChange={(event) => setSelectedModel(event.target.value)}
            >
              <option value="todos">Todos los modelos</option>
              {modelOptions.map((model) => (
                <option key={model} value={model}>
                  {model}
                </option>
              ))}
            </select>
          </div>

          <div className="store-filters__block">
            <h3>Marca</h3>
            <select
              value={selectedBrand}
              onChange={(event) => setSelectedBrand(event.target.value)}
            >
              <option value="todos">Todas las marcas</option>
              {brandOptions.map((brand) => (
                <option key={brand} value={brand}>
                  {brand}
                </option>
              ))}
            </select>
          </div>

          <div className="store-filters__block">
            <h3>Tipo</h3>
            <select value={selectedType} onChange={(event) => setSelectedType(event.target.value)}>
              <option value="todos">Todos los tipos</option>
              {typeOptions.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          <div className="store-filters__block">
            <h3>Condicion</h3>
            <select
              value={selectedCondition}
              onChange={(event) => setSelectedCondition(event.target.value as ItemCondition)}
            >
              <option value="todos">Todas</option>
              <option value="nuevo">Nuevo</option>
              <option value="usado">Usado</option>
            </select>
          </div>

          <div className="store-filters__block">
            <h3>Precio</h3>
            <div className="store-filters__price-range">
              <label>
                Minimo
                <input
                  inputMode="numeric"
                  value={minPriceInput}
                  onChange={(event) => setMinPriceInput(event.target.value.replace(/\D+/g, ''))}
                  placeholder="$ 0"
                />
              </label>
              <label>
                Maximo
                <input
                  inputMode="numeric"
                  value={maxPriceInput}
                  onChange={(event) => setMaxPriceInput(event.target.value.replace(/\D+/g, ''))}
                  placeholder="$ 999999"
                />
              </label>
            </div>
          </div>
        </aside>

        <main className="store-results">
          {feedbackMessage ? <Alert variant="success">{feedbackMessage}</Alert> : null}

          {!filteredItems.length ? (
            <section className="card store-results__empty">
              <h2>Sin resultados para este filtro</h2>
              <p>Prueba cambiando categoria, rango de precio o marca para ampliar la busqueda.</p>
            </section>
          ) : (
            <div className="store-results__grid">
              {filteredItems.map((item) => {
                const imageUrl = getCatalogImage(item);
                const rating = (4 + ((item.id % 8) + 1) / 10).toFixed(1);
                const soldUnits = 20 + item.id * 3;
                const isFreeShipping = item.price >= 33000;

                return (
                  <article className="store-card" key={`${item.itemType}-${item.id}`}>
                    <Link
                      to={`/producto/${item.itemType}/${item.id}`}
                      className="store-card__image-wrap"
                    >
                      <img src={imageUrl} alt={item.name} loading="lazy" />
                    </Link>

                    <div className="store-card__body">
                      <h3>
                        <Link to={`/producto/${item.itemType}/${item.id}`}>{item.name}</Link>
                      </h3>
                      <p className="store-card__meta">{getCatalogLabel(item)}</p>

                      <p className="store-card__rating">
                        {rating} | +{soldUnits} vendidos
                      </p>

                      <p className="store-card__price">{formatCurrency(item.price)}</p>

                      <p className="store-card__rating">
                        {item.stock > 0 ? `Stock disponible: ${item.stock}` : 'Sin stock'}
                      </p>

                      <p className={`store-card__shipping ${isFreeShipping ? 'is-free' : ''}`}>
                        {isFreeShipping
                          ? 'Envio gratis en carritos desde $ 33.000'
                          : 'Envio local disponible'}
                      </p>

                      <div className="store-card__actions">
                        <Link to={`/producto/${item.itemType}/${item.id}`}>Ver detalle</Link>
                        <button
                          type="button"
                          disabled={item.stock <= 0}
                          onClick={() => {
                            const result = addItem(item, 1);
                            setFeedbackMessage(
                              result.ok
                                ? `${item.name} agregado al carrito.`
                                : (result.message ?? 'No se pudo agregar al carrito.'),
                            );
                          }}
                        >
                          {item.stock > 0 ? 'Agregar' : 'Sin stock'}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </main>
      </div>
    </section>
  );
}
