import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import type { Breed, Category, Region } from '../types/marketplace';
import { useI18n } from '../lib/i18n';
import { useSiteCustomization } from '../lib/site-customization-context';
import {
  HERO_COPY_AUTOPLAY_INTERVAL_MS,
  resolveHeroKeyAction,
  resolveHeroSwipeDirection,
  stepHeroSlide,
} from '../lib/hero-slider';

export interface QuickFilterValues {
  q: string;
  categoryId: string;
  breedId: string;
  regionId: string;
  maxPrice: string;
}

interface HeroSearchProps {
  categories: Category[];
  breeds: Breed[];
  regions: Region[];
  onSearch: (filters: QuickFilterValues) => void;
  onBrowseAll: () => void;
  onAddListing?: () => void;
  onExploreBreeds?: () => void;
  onHowItWorks?: () => void;
}

interface HeroCopySlide {
  id: string;
  badge: string;
  title: string;
  accent: string;
  description: string;
}

const HERO_BG_SRC = '/assets/hero/hero-market-background.png';
const HERO_RAM_SRC = '/assets/hero/hero-ram-cutout.png';
const HERO_CAMEL_SRC = '/assets/hero/hero-camel-cutout.png';

const HERO_COPY_SLIDES_AR: HeroCopySlide[] = [
  {
    id: 'marketplace',
    badge: 'وجهتك الرقمية للمواشي والسلالات الأصيلة في السعودية',
    title: 'سوق المواشي السعودية',
    accent: 'أصالة السلالات وسهولة الاختيار',
    description:
      'اكتشف أفضل المواشي والسلالات الأصيلة، وتواصل مباشرة مع المربين وأصحاب المواشي في جميع مناطق المملكة.',
  },
  {
    id: 'breeds',
    badge: 'سلالات موثوقة من مربين معتمدين',
    title: 'اكتشف السلالات الأصيلة',
    accent: 'نعيمي · نجدي · حري وأكثر',
    description:
      'تصفح إعلانات السلالات السعودية بوضوح في المواصفات، وقارن العروض مباشرة قبل التواصل مع المربي.',
  },
  {
    id: 'sellers',
    badge: 'عرض مباشر من المربي إلى المشتري',
    title: 'مواشيك تستحق أفضل عرض',
    accent: 'أضف إعلانك وابدأ البيع بثقة',
    description:
      'انشر إعلانك بمواصفات واضحة وتواصل مع مشترين جادين في أنحاء المملكة بدون وسطاء.',
  },
];

const HERO_COPY_SLIDES_EN: HeroCopySlide[] = [
  {
    id: 'marketplace',
    badge: 'Your digital destination for authentic livestock breeds in Saudi Arabia',
    title: 'Saudi Livestock Market',
    accent: 'Authentic breeds with easier selection',
    description:
      'Discover the best livestock and authentic breeds, and connect directly with breeders across all regions of the Kingdom.',
  },
  {
    id: 'breeds',
    badge: 'Trusted breeds from verified breeders',
    title: 'Discover Pure Breeds',
    accent: 'Naimi · Najdi · Harri and more',
    description:
      'Browse Saudi breed listings with clear specs, compare offers, and reach breeders directly before you decide.',
  },
  {
    id: 'sellers',
    badge: 'Direct from breeder to buyer',
    title: 'Showcase Your Herd Properly',
    accent: 'Post your listing and sell with confidence',
    description:
      'Publish clear livestock specs and reach serious buyers across the Kingdom — no middlemen.',
  },
];

export function HeroSearch({
  onBrowseAll,
  onAddListing,
}: HeroSearchProps) {
  const [activeSlide, setActiveSlide] = useState(0);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const { lang, isEn, dir } = useI18n();
  const { config: siteConfig } = useSiteCustomization();
  const customSlidesAr: HeroCopySlide[] = useMemo(
    () =>
      siteConfig.hero.slides.map((s) => ({
        id: s.id,
        badge: s.badgeAr,
        title: s.titleAr,
        accent: s.accentAr,
        description: s.descriptionAr,
      })),
    [siteConfig.hero.slides]
  );
  const copySlides = isEn ? HERO_COPY_SLIDES_EN : customSlidesAr.length ? customSlidesAr : HERO_COPY_SLIDES_AR;
  const slideCount = copySlides.length;
  const safeSlide = ((activeSlide % slideCount) + slideCount) % slideCount;
  const currentSlide = copySlides[safeSlide] ?? copySlides[0];

  useEffect(() => {
    setActiveSlide(0);
  }, [lang]);

  useEffect(() => {
    if (slideCount <= 1) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    // nasl.ma keeps rotating ~4s even while the hero is hovered
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => stepHeroSlide(prev, slideCount, 'next'));
    }, HERO_COPY_AUTOPLAY_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [slideCount]);

  const goToSlide = (index: number) => {
    setActiveSlide(((index % slideCount) + slideCount) % slideCount);
  };

  const handleHeroKeyDown = (e: React.KeyboardEvent) => {
    const action = resolveHeroKeyAction(e.key, dir);
    if (!action) return;
    e.preventDefault();
    if (action === 'next') goToSlide(stepHeroSlide(safeSlide, slideCount, 'next'));
    else if (action === 'prev') goToSlide(stepHeroSlide(safeSlide, slideCount, 'prev'));
    else if (action === 'first') goToSlide(0);
    else if (action === 'last') goToSlide(slideCount - 1);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    const touch = e.changedTouches[0];
    if (!touch) return;
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const start = touchStartRef.current;
    const touch = e.changedTouches[0];
    touchStartRef.current = null;
    if (!start || !touch) return;
    const swipe = resolveHeroSwipeDirection(touch.clientX - start.x, touch.clientY - start.y);
    if (!swipe) return;
    goToSlide(stepHeroSlide(safeSlide, slideCount, swipe));
  };

  return (
    <div className="bg-[var(--color-canvas)] transition-colors">
      {/* Composed hero: faded market background + side animals + rotating central copy */}
      <section
        aria-label={isEn ? 'Saudi Livestock Market' : 'سوق المواشي السعودية'}
        data-testid="home-hero-carousel"
        className="relative isolate overflow-hidden bg-[#FDFBF7] dark:bg-[#16100A] transition-colors"
        onKeyDown={handleHeroKeyDown}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {/* Full-bleed market background — blended naturally across light & dark surfaces */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <img
            src={HERO_BG_SRC}
            alt=""
            width={2048}
            height={601}
            decoding="async"
            fetchPriority="high"
            className="absolute inset-0 h-full w-full object-cover object-[center_42%] transition-opacity dark:opacity-25"
          />
          {/* Soft center + bottom wash so text stays readable while sides keep the market visible */}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(253,251,247,0.58)_0%,rgba(253,251,247,0.24)_38%,rgba(253,251,247,0.06)_62%,transparent_78%)] dark:bg-[radial-gradient(ellipse_at_center,rgba(22,16,10,0.72)_0%,rgba(22,16,10,0.48)_44%,rgba(22,16,10,0.28)_68%,transparent_86%)]" />
          <div
            className="pointer-events-none absolute inset-0 bg-[var(--color-green)] transition-opacity"
            style={{ opacity: Math.max(0, Math.min(0.6, (siteConfig.hero.overlayOpacity - 25) / 140)) }}
          />
          <div className="absolute inset-x-0 bottom-0 h-[42%] bg-gradient-to-t from-[#FDFBF7] via-[#FDFBF7]/75 to-transparent dark:from-[#16100A] dark:via-[#16100A]/80" />
          <div className="absolute inset-y-0 left-0 w-[10%] bg-gradient-to-r from-[#FDFBF7]/50 to-transparent dark:from-[#16100A]/70" />
          <div className="absolute inset-y-0 right-0 w-[10%] bg-gradient-to-l from-[#FDFBF7]/50 to-transparent dark:from-[#16100A]/70" />
        </div>

        <div className="relative mx-auto flex min-h-[385px] w-full max-w-[1500px] flex-col items-center justify-center px-4 py-8 sm:min-h-[430px] sm:px-6 sm:py-10 lg:min-h-[450px] lg:px-8">
          {siteConfig.hero.showSideVisuals && (
            <>
              <img
                src={HERO_RAM_SRC}
                alt=""
                width={655}
                height={599}
                decoding="async"
                className="pointer-events-none absolute bottom-0 left-[-28px] z-[1] hidden h-auto w-[30vw] min-w-[230px] max-w-[450px] select-none sm:block lg:left-[-48px] lg:max-w-[490px]"
              />
              <img
                src={HERO_CAMEL_SRC}
                alt=""
                width={656}
                height={567}
                decoding="async"
                className="pointer-events-none absolute bottom-0 right-0 z-[1] hidden h-auto w-[28vw] min-w-[220px] max-w-[420px] select-none sm:block lg:max-w-[460px]"
              />
            </>
          )}

          {/* Center copy carousel — nasl-style rotate; Mirbah brand + animals stay */}
          <div className="relative z-10 mx-auto flex w-full max-w-[700px] flex-col items-center px-2 text-center sm:px-5">
            <div
              key={currentSlide.id}
              className="mirbah-hero-headline-enter w-full"
              aria-live="polite"
              data-testid="home-hero-slide-copy"
              data-slide-id={currentSlide.id}
            >
              <div className="mb-2.5 box-border inline-flex max-w-full flex-row items-center justify-center gap-1.5 rounded-full border border-[#C79A54]/85 bg-[#FFF8EE]/95 dark:bg-[#2C2015]/95 px-3 py-1 text-[15.5px] font-semibold text-[#3D2E20] dark:text-[#F5EFE4] sm:px-4 sm:py-[7px] shadow-2xs">
                <span className="truncate">{currentSlide.badge}</span>
                <span className="grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full bg-[#C79A54] text-[#1A140D]">
                  <CheckCircle2 size={12} aria-hidden="true" />
                </span>
              </div>

              <h1 className="w-full font-display text-[28px] font-semibold leading-[1.45] text-[#1A140D] dark:text-[#F5EFE4] sm:text-[36px] sm:leading-[54px] lg:text-[40px] lg:leading-[60px]">
                {currentSlide.title}
                <br />
                <strong className="font-semibold text-[#9A7440] dark:text-[#D4AA68]">{currentSlide.accent}</strong>
              </h1>

              <p className="mx-auto mt-3 max-w-[562px] text-[15px] font-normal leading-[28px] text-[#3D2E20]/90 dark:text-[#E4D1AB]/90 sm:mt-4 sm:text-[17px] sm:leading-[31px]">
                {currentSlide.description}
              </p>
            </div>

            <div className="mt-4 flex w-full flex-col items-center justify-center gap-3 sm:mt-5 sm:w-auto sm:flex-row sm:gap-4">
              <button
                type="button"
                onClick={onBrowseAll}
                className="inline-flex h-[46px] w-full items-center justify-center gap-2.5 rounded-full bg-[var(--color-green)] px-6 text-[15.5px] font-bold text-white transition-colors hover:bg-[var(--color-green-hover)] cursor-pointer sm:h-[50px] sm:w-auto sm:px-7 shadow-sm"
              >
                <span>{isEn ? 'Browse Listings' : siteConfig.hero.secondaryCtaAr}</span>
                <span className="grid h-[15px] w-[15px] grid-cols-2 gap-[2px]" aria-hidden="true">
                  <span className="rounded-[2px] bg-white" />
                  <span className="rounded-[2px] bg-white" />
                  <span className="rounded-[2px] bg-white" />
                  <span className="rounded-[2px] bg-white" />
                </span>
              </button>
              <button
                type="button"
                onClick={() => onAddListing?.()}
                className="inline-flex h-[46px] w-full items-center justify-center gap-2.5 rounded-full border border-[#C79A54] bg-white/95 dark:bg-[#211810]/95 px-6 text-[15px] font-bold text-[#1A140D] dark:text-[#F5EFE4] transition-colors hover:bg-[#FFF8EE] dark:hover:bg-[#2C2015] cursor-pointer sm:h-[50px] sm:w-auto sm:px-7 shadow-2xs"
              >
                <span>{isEn ? 'Add your listing' : siteConfig.hero.primaryCtaAr}</span>
                <span
                  className="grid h-5 w-5 place-items-center rounded-full bg-[#C79A54] text-[12px] font-black leading-none text-[#1A140D]"
                  aria-hidden="true"
                >
                  +
                </span>
              </button>
            </div>

            <div
              role="tablist"
              aria-label={isEn ? 'Hero headlines' : 'عناوين الواجهة'}
              className="mt-5 flex items-center justify-center gap-1.5"
            >
              {copySlides.map((slide, index) => {
                const selected = index === safeSlide;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    aria-label={isEn ? `Headline ${index + 1}` : `العنوان ${index + 1}`}
                    onClick={() => goToSlide(index)}
                    className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                      selected
                        ? 'w-4 bg-[#C79A54]'
                        : 'w-1.5 bg-stone-300 hover:bg-stone-400 dark:bg-[#5F4527] dark:hover:bg-[#9A7440]'
                    }`}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
