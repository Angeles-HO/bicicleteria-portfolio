import { useEffect, useMemo, useState } from 'react';
import { API_BASE_URL } from '../../configs/app.constants';
import { useAuth } from '../../shared/auth/AuthContext';
import type {
  CatalogApiResponse,
  CatalogItem,
  ProductCategoriesApiResponse,
  ProductCategory,
  ProductFormState,
} from '../../shared/model/catalog.model';
import { formatCurrency, getCatalogLabel } from '../../shared/utils/catalog';
import './admin.scss';

const initialFormState: ProductFormState = {
  itemType: 'bicicleta',
  name: '',
  model: '',
  price: '',
  stock: '0',
};

export function AdminPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
  const [editingItem, setEditingItem] = useState<CatalogItem | null>(null);
  const [formState, setFormState] = useState<ProductFormState>(initialFormState);
  const [feedback, setFeedback] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const requestHeaders = useMemo(
    () => ({
      'Content-Type': 'application/json',
      'x-user-role': user?.role ?? '',
      'x-user-name': user?.username ?? '',
    }),
    [user?.role, user?.username],
  );

  const loadItems = async () => {
    setIsLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/admin/catalog`, {
        headers: requestHeaders,
      });
      const data = (await response.json()) as CatalogApiResponse;

      if (!response.ok) {
        throw new Error(data.message ?? 'No se pudo cargar el panel de administracion.');
      }

      setItems(data.items);
      setSelectedKeys([]);
      setErrorMessage('');
    } catch (error) {
      setItems([]);
      setErrorMessage(error instanceof Error ? error.message : 'No se pudo cargar el panel.');
    } finally {
      setIsLoading(false);
    }
  };

  const loadCategories = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/admin/categories`, {
        headers: requestHeaders,
      });
      const data = (await response.json()) as ProductCategoriesApiResponse;

      if (!response.ok) {
        throw new Error(data.message ?? 'No se pudieron cargar las categorias.');
      }

      setCategories(data.categories);
    } catch (error) {
      setCategories([]);
      setErrorMessage(error instanceof Error ? error.message : 'No se pudieron cargar categorias.');
    }
  };

  useEffect(() => {
    void loadItems();
    void loadCategories();
  }, [requestHeaders]);

  const resetForm = () => {
    setEditingItem(null);
    setFormState(initialFormState);
  };

  const handleFieldChange = (field: keyof ProductFormState, value: string) => {
    setFormState((current) => ({ ...current, [field]: value }));
  };

  const handleEdit = (item: CatalogItem) => {
    setEditingItem(item);
    setFormState({
      itemType: item.itemType,
      name: item.name,
      model: item.model,
      price: String(item.price),
      stock: String(item.stock),
    });
    setFeedback('');
    setErrorMessage('');
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaving(true);
    setFeedback('');
    setErrorMessage('');

    const payload = {
      itemType: formState.itemType,
      name: formState.name.trim(),
      model: formState.model.trim(),
      price: Number(formState.price),
      stock: Number(formState.stock),
    };

    try {
      const response = await fetch(
        editingItem
          ? `${API_BASE_URL}/api/admin/products/${editingItem.itemType}/${editingItem.id}`
          : `${API_BASE_URL}/api/admin/products`,
        {
          method: editingItem ? 'PATCH' : 'POST',
          headers: requestHeaders,
          body: JSON.stringify(editingItem ? payload : { items: [payload] }),
        },
      );

      const data = (await response
        .json()
        .catch(() => ({ message: 'No se pudo procesar la respuesta.' }))) as {
        message?: string;
      };

      if (!response.ok) {
        throw new Error(data.message ?? 'No se pudo guardar el producto.');
      }

      setFeedback(data.message ?? 'Cambios guardados correctamente.');
      resetForm();
      await loadItems();
      await loadCategories();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'No se pudo guardar el producto.');
    } finally {
      setIsSaving(false);
    }
  };

  const toggleSelection = (item: CatalogItem) => {
    const key = `${item.itemType}-${item.id}`;

    setSelectedKeys((current) =>
      current.includes(key) ? current.filter((itemKey) => itemKey !== key) : [...current, key],
    );
  };

  const selectedCount = selectedKeys.length;

  const handleBulkStatusUpdate = async (isActive: boolean) => {
    if (!selectedKeys.length) {
      return;
    }

    setIsSaving(true);
    setFeedback('');
    setErrorMessage('');

    const groupedIds = selectedKeys.reduce(
      (accumulator, key) => {
        const [itemType, id] = key.split('-');
        accumulator[itemType] = accumulator[itemType] ?? [];
        accumulator[itemType].push(Number(id));
        return accumulator;
      },
      {} as Record<string, number[]>,
    );

    try {
      for (const [itemType, ids] of Object.entries(groupedIds)) {
        const response = await fetch(`${API_BASE_URL}/api/admin/products/status`, {
          method: 'PATCH',
          headers: requestHeaders,
          body: JSON.stringify({ itemType, ids, isActive }),
        });

        const data = (await response
          .json()
          .catch(() => ({ message: 'No se pudo procesar la respuesta.' }))) as {
          message?: string;
        };

        if (!response.ok) {
          throw new Error(data.message ?? 'No se pudo actualizar el grupo.');
        }
      }

      setFeedback(
        isActive ? 'Seleccion reactivada correctamente.' : 'Seleccion deshabilitada correctamente.',
      );
      await loadItems();
      await loadCategories();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'No se pudo actualizar la seleccion.',
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleCategoryStatusUpdate = async (categoryId: number, isActive: boolean) => {
    setIsSaving(true);
    setFeedback('');
    setErrorMessage('');

    try {
      const response = await fetch(`${API_BASE_URL}/api/admin/categories/${categoryId}/status`, {
        method: 'PATCH',
        headers: requestHeaders,
        body: JSON.stringify({ isActive }),
      });

      const data = (await response
        .json()
        .catch(() => ({ message: 'No se pudo procesar la respuesta.' }))) as {
        message?: string;
      };

      if (!response.ok) {
        throw new Error(data.message ?? 'No se pudo actualizar la categoria.');
      }

      setFeedback(data.message ?? 'Categoria actualizada correctamente.');
      await loadCategories();
      await loadItems();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'No se pudo actualizar categoria.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section className="admin-page">
      <section className="card admin-panel">
        <div className="admin-panel__header">
          <div>
            <p className="admin-panel__eyebrow">Administracion</p>
            <h1>Panel de productos</h1>
            <p>Solo el perfil admin puede dar de alta, editar y deshabilitar productos.</p>
          </div>
          <div className="admin-panel__metrics">
            <span>Total: {items.length}</span>
            <span>Seleccionados: {selectedCount}</span>
          </div>
        </div>

        <form className="admin-form" onSubmit={handleSubmit}>
          <div className="form-grid admin-form__grid">
            <label>
              Tipo
              <select
                value={formState.itemType}
                onChange={(event) => handleFieldChange('itemType', event.target.value)}
                disabled={Boolean(editingItem)}
              >
                <option value="bicicleta">Bicicleta</option>
                <option value="repuesto">Repuesto</option>
              </select>
            </label>
            <label>
              Nombre
              <input
                value={formState.name}
                onChange={(event) => handleFieldChange('name', event.target.value)}
              />
            </label>
            <label>
              Modelo
              <input
                value={formState.model}
                onChange={(event) => handleFieldChange('model', event.target.value)}
              />
            </label>
            <label>
              Precio
              <input
                type="number"
                min="1"
                step="0.01"
                value={formState.price}
                onChange={(event) => handleFieldChange('price', event.target.value)}
              />
            </label>
            <label>
              Stock
              <input
                type="number"
                min="0"
                step="1"
                value={formState.stock}
                onChange={(event) => handleFieldChange('stock', event.target.value)}
              />
            </label>
          </div>

          <div className="admin-form__actions">
            <button type="submit" disabled={isSaving}>
              {editingItem ? 'Guardar cambios' : 'Agregar producto'}
            </button>
            {editingItem ? (
              <button
                type="button"
                className="is-secondary"
                onClick={resetForm}
                disabled={isSaving}
              >
                Cancelar edicion
              </button>
            ) : null}
          </div>
        </form>

        {feedback ? <p className="admin-panel__feedback is-success">{feedback}</p> : null}
        {errorMessage ? <p className="admin-panel__feedback is-error">{errorMessage}</p> : null}
      </section>

      <section className="card admin-table-card">
        <div className="admin-table-card__header">
          <div>
            <h2>Gestion por lotes</h2>
            <p>Selecciona productos para deshabilitarlos o volverlos a activar sin borrarlos.</p>
          </div>
          <div className="admin-bulk-actions">
            <button
              type="button"
              className="is-secondary"
              disabled={!selectedCount || isSaving}
              onClick={() => void handleBulkStatusUpdate(true)}
            >
              Activar seleccion
            </button>
            <button
              type="button"
              className="is-danger"
              disabled={!selectedCount || isSaving}
              onClick={() => void handleBulkStatusUpdate(false)}
            >
              Deshabilitar seleccion
            </button>
          </div>
        </div>

        <div className="inventory-table-wrap">
          <table className="table admin-table">
            <thead>
              <tr>
                <th />
                <th>Codigo</th>
                <th>Nombre</th>
                <th>Modelo</th>
                <th>Categoria</th>
                <th>Precio</th>
                <th>Stock</th>
                <th>Estado</th>
                <th>Accion</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={9}>Cargando productos...</td>
                </tr>
              ) : items.length ? (
                items.map((item) => {
                  const key = `${item.itemType}-${item.id}`;
                  const isSelected = selectedKeys.includes(key);

                  return (
                    <tr key={key} className={isSelected ? 'is-selected' : ''}>
                      <td>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelection(item)}
                          aria-label={`Seleccionar ${item.name}`}
                        />
                      </td>
                      <td>{`${item.itemType.slice(0, 1).toUpperCase()}-${item.id}`}</td>
                      <td>{item.name}</td>
                      <td>{item.model}</td>
                      <td>{getCatalogLabel(item)}</td>
                      <td>{formatCurrency(item.price)}</td>
                      <td>{item.stock}</td>
                      <td>
                        <span
                          className={`admin-status ${item.isActive ? 'is-active' : 'is-inactive'}`}
                        >
                          {item.isActive ? 'Activo' : 'Deshabilitado'}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="admin-table__edit"
                          onClick={() => handleEdit(item)}
                        >
                          Editar
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={9}>No hay productos para administrar.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card admin-table-card">
        <div className="admin-table-card__header">
          <div>
            <h2>Categorias</h2>
            <p>
              Activa o desactiva categorias completas para mostrar u ocultar productos en tienda.
            </p>
          </div>
        </div>

        <div className="inventory-table-wrap">
          <table className="table admin-table">
            <thead>
              <tr>
                <th>Categoria</th>
                <th>Estado</th>
                <th>Total items</th>
                <th>Accion</th>
              </tr>
            </thead>
            <tbody>
              {categories.length ? (
                categories.map((category) => (
                  <tr key={category.id}>
                    <td>{category.name}</td>
                    <td>
                      <span
                        className={`admin-status ${category.isActive ? 'is-active' : 'is-inactive'}`}
                      >
                        {category.isActive ? 'Activa' : 'Desactivada'}
                      </span>
                    </td>
                    <td>{category.totalItems}</td>
                    <td>
                      <button
                        type="button"
                        className={
                          category.isActive ? 'admin-table__deactivate' : 'admin-table__edit'
                        }
                        disabled={isSaving}
                        onClick={() =>
                          void handleCategoryStatusUpdate(category.id, !category.isActive)
                        }
                      >
                        {category.isActive ? 'Desactivar categoria' : 'Activar categoria'}
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4}>No hay categorias para administrar.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </section>
  );
}
