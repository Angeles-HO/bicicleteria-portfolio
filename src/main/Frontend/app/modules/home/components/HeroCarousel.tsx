import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { StoreHeroSlide } from './store-home.data';
import './hero-carousel.scss';

interface HeroCarouselProps {
  slides: readonly StoreHeroSlide[];
  autoPlayMs?: number;
}

export function HeroCarousel({ slides, autoPlayMs = 6800 }: HeroCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const totalSlides = slides.length;

  useEffect(() => {
    if (totalSlides <= 1) {
      return undefined;
    }

    const intervalId = window.setInterval(() => {
      setActiveIndex((previous) => (previous + 1) % totalSlides);
    }, autoPlayMs);

    return () => window.clearInterval(intervalId);
  }, [autoPlayMs, totalSlides]);

  const currentSlide = useMemo(() => slides[activeIndex], [activeIndex, slides]);

  const goToPrevious = () => {
    setActiveIndex((previous) => (previous === 0 ? totalSlides - 1 : previous - 1));
  };

  const goToNext = () => {
    setActiveIndex((previous) => (previous + 1) % totalSlides);
  };

  if (!currentSlide) {
    return null;
  }

  return (
    <section className="store-carousel" aria-label="Promociones principales">
      <div className="store-carousel__viewport">
        {slides.map((slide, index) => {
          const isActive = index === activeIndex;

          return (
            <article
              key={slide.id}
              className={`store-carousel__slide ${isActive ? 'is-active' : ''}`}
              aria-hidden={!isActive}
            >
              <img
                src={slide.imageUrl}
                alt={slide.imageAlt}
                loading={index === 0 ? 'eager' : 'lazy'}
              />
              <div className="store-carousel__shade" />

              <div className="store-carousel__content">
                <div className="store-carousel__card">
                  <h2>{slide.title}</h2>
                  <p>{slide.description}</p>
                  <Link to={slide.ctaLink}>{slide.ctaLabel}</Link>
                </div>
              </div>
            </article>
          );
        })}

        <button
          type="button"
          className="store-carousel__control is-prev"
          onClick={goToPrevious}
          aria-label="Ver slide anterior"
        >
          <ChevronLeft size={34} strokeWidth={1.7} />
        </button>
        <button
          type="button"
          className="store-carousel__control is-next"
          onClick={goToNext}
          aria-label="Ver siguiente slide"
        >
          <ChevronRight size={34} strokeWidth={1.7} />
        </button>

        <div className="store-carousel__dots" aria-label="Navegacion de slides">
          {slides.map((slide, index) => (
            <button
              key={slide.id}
              type="button"
              className={`store-carousel__dot ${index === activeIndex ? 'is-active' : ''}`}
              onClick={() => setActiveIndex(index)}
              aria-label={`Ir al slide ${index + 1}`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
