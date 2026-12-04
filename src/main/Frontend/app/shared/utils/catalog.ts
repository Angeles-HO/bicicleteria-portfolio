import type { CatalogItem, FeaturedProductCard } from '../model/catalog.model';
import bicycleImageAsset from '../../../content/bicicleta.svg';
import sparePartImageAsset from '../../../content/repuesto.svg';

const bicycleImage = bicycleImageAsset;
const sparePartImage = sparePartImageAsset;

export function formatCurrency(value: number) {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 2,
  }).format(value);
}

export function getCatalogLabel(item: CatalogItem) {
  return `${item.productType} · ${item.itemType}`;
}

export function getCatalogImage(item: CatalogItem) {
  return item.itemType === 'bicicleta' ? bicycleImage : sparePartImage;
}

export function mapCatalogItemToFeaturedProduct(item: CatalogItem): FeaturedProductCard {
  return {
    id: `${item.itemType}-${item.id}`,
    itemId: item.id,
    itemType: item.itemType,
    name: item.name,
    model: item.model,
    priceValue: item.price,
    category: `${item.model} · ${item.productType}`,
    price: formatCurrency(item.price),
    imageUrl: getCatalogImage(item),
    imageAlt: item.itemType === 'bicicleta' ? `Bicicleta ${item.name}` : `Repuesto ${item.name}`,
    link: `/producto/${item.itemType}/${item.id}`,
  };
}
