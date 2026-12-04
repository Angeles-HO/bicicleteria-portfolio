export interface StoreHeroSlide {
  id: string;
  title: string;
  description: string;
  ctaLabel: string;
  ctaLink: string;
  imageUrl: string;
  imageAlt: string;
}

export const storeHeroSlides: StoreHeroSlide[] = [
  {
    id: 'safety-gear',
    title: 'EQUIPAMIENTO PRO',
    description: 'Cascos, luces y accesorios para una rodada segura en ciudad y ruta.',
    ctaLabel: 'Ver Accesorios',
    ctaLink: '/tienda?categoria=accesorios',
    imageUrl: sparePartImage,
    imageAlt: 'Ilustración de un repuesto de bicicleta',
  },
  {
    id: 'urban-bikes',
    title: 'NUEVA COLECCION URBANA',
    description: 'Modelos plegables y city bikes con entrega inmediata y ajustes incluidos.',
    ctaLabel: 'Explorar Bicicletas',
    ctaLink: '/tienda?categoria=bicicletas',
    imageUrl: bicycleImage,
    imageAlt: 'Ilustración de una bicicleta',
  },
  {
    id: 'service',
    title: 'SERVICIO TECNICO EXPRESS',
    description: 'Mantenimiento completo, centrado de ruedas y revision de frenos en el dia.',
    ctaLabel: 'Ver Servicios',
    ctaLink: '/servicio-tecnico',
    imageUrl: sparePartImage,
    imageAlt: 'Ilustración de un repuesto de bicicleta',
  },
];
import bicycleImage from '../../../../content/bicicleta.svg';
import sparePartImage from '../../../../content/repuesto.svg';
