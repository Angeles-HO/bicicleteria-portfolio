export type CatalogItemType = 'bicicleta' | 'repuesto';

export interface CatalogItem {
  id: number;
  productTypeId: number;
  productType: string;
  itemType: CatalogItemType;
  name: string;
  model: string;
  price: number;
  stock: number;
  isActive: boolean;
  categoryIsActive: boolean;
  updatedAt: string;
}

export interface CatalogApiResponse {
  items: CatalogItem[];
  message?: string;
}

export interface FeaturedProductCard {
  id: string;
  itemId: number;
  itemType: CatalogItemType;
  name: string;
  model: string;
  priceValue: number;
  category: string;
  price: string;
  imageUrl: string;
  imageAlt: string;
  link: string;
}

export interface ProductFormState {
  itemType: CatalogItemType;
  name: string;
  model: string;
  price: string;
  stock: string;
}

export interface ProductCategory {
  id: number;
  name: string;
  isActive: boolean;
  totalItems: number;
}

export interface ProductCategoriesApiResponse {
  categories: ProductCategory[];
  message?: string;
}
