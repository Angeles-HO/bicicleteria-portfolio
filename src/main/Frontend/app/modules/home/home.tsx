import { useEffect, useState } from 'react';
import { API_BASE_URL } from '../../configs/app.constants';
import type { CatalogApiResponse, FeaturedProductCard } from '../../shared/model/catalog.model';
import { mapCatalogItemToFeaturedProduct } from '../../shared/utils/catalog';
import { FeaturedProducts } from './components/FeaturedProducts';
import { HeroCarousel } from './components/HeroCarousel';
import { storeHeroSlides } from './components/store-home.data';
import './home.scss';

interface HomePageProps {
  apiStatus: string;
}

export function HomePage({ apiStatus }: HomePageProps) {
  const _backendStatus = apiStatus;
  const [products, setProducts] = useState<FeaturedProductCard[]>([]);

  useEffect(() => {
    fetch(`${API_BASE_URL}/api/catalog/featured`)
      .then((response) =>
        response.ok ? response.json() : Promise.reject(new Error('No se pudo consultar la API')),
      )
      .then((data: CatalogApiResponse) => {
        setProducts(data.items.map(mapCatalogItemToFeaturedProduct));
      })
      .catch(() => {
        setProducts([]);
      });
  }, []);

  return (
    <div className="store-home" data-api-status={_backendStatus}>
      <HeroCarousel slides={storeHeroSlides} />
      <FeaturedProducts products={products} />
    </div>
  );
}
