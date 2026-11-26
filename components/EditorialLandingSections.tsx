"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { faq, formats, pricing2026, pricing2027 } from "@/data/landing";
import { mediaCoverage } from "@/data/mediaCoverage";
import { projects } from "@/data/projects";
import { SITE, whatsappLink } from "@/data/site";

const videoExampleHref = "/media/ktz-911-v3.mp4";
const contactWhatsappMessage =
  "Здравствуйте! Хочу обсудить размещение рекламы в поездах";

interface GalleryFormatItem {
  id: string;
  number: string;
  icon: string;
  title: string;
  description: string;
  image: string;
  includes: string;
  period: string;
  price: string;
}

function buildGalleryFormats(): GalleryFormatItem[] {
  const orderedIcons = ["train", "poster", "video", "audio", "ticket", "app"];
  return orderedIcons.map((icon, index) => {
    const f = formats.find((item) => item.icon === icon) ?? formats[index];
    const p = pricing2026.find((item) => item.format === f.title);
    return {
      id: icon,
      number: `0${index + 1}`,
      icon: f.icon,
      title: f.title,
      description: f.description,
      image: f.image,
      includes: p?.includes ?? "Размещение на маршрутах Казахстана",
      period: p?.period ?? "от 1 месяца",
      price: p?.price ?? "",
    };
  });
}

const GALLERY_FORMATS = buildGalleryFormats();

const COMMERCIAL_FACTS = [
  {
    figure: "160 000–250 000",
    unit: "электронных билетов в месяц",
    caption:
      "Ежемесячный объём билетов на сайте и в приложении КТЖ с брендированием билета и цифровых экранов."
  },
  {
    figure: "6 форматов",
    unit: "единая система носителей",
    caption:
      "Экстерьер составов, постеры в салонах, видеоэкраны, аудиоэфир, электронный билет, сайт и приложение."
  },
  {
    figure: "Весь Казахстан",
    unit: "республиканские маршруты",
    caption:
      "Ключевые пассажирские направления, вокзалы и станции между крупнейшими городами страны."
  }
] as const;

const CONCISE_BENEFITS = [
  {
    number: "01",
    proportionClass: "isWideCol",
    metric: "Часы контакта в пути",
    title: "Среда без рекламного шума",
    description:
      "В замкнутом пространстве вагона пассажир неоднократно возвращается взглядом к постерам, экранам и бренд-зонам на протяжении всей поездки."
  },
  {
    number: "02",
    proportionClass: "isMidCol",
    metric: "Вокзалы и онлайн-среда",
    title: "Охват маршрутов по всей стране",
    description:
      "Наружное брендирование работает на перронах и перегонах, а digital-форматы охватывают 160 000–250 000 билетов ежемесячно."
  },
  {
    number: "03",
    proportionClass: "isCompactCol",
    metric: "Полный цикл B2B",
    title: "Запуск и отчётность под ключ",
    description:
      "Адаптируем макеты под техтребования составов, производим монтаж, запускаем эфир и передаём фото- и видеоотчёт."
  }
] as const;

const EDITORIAL_PROCESS = [
  {
    number: "01",
    title: "Обсуждаем задачу",
    description:
      "Уточняем цели кампании, целевую аудиторию, интересующие маршруты и сроки размещения."
  },
  {
    number: "02",
    title: "Подбираем формат",
    description:
      "Рекомендуем оптимальное сочетание: экстерьер, интерьер вагонов, видеоэкраны, аудиоэфир или digital."
  },
  {
    number: "03",
    title: "Готовим предложение",
    description:
      "Формируем прозрачный медиаплан с адресной программой, сроками экспозиции и расчётом бюджета."
  },
  {
    number: "04",
    title: "Запускаем рекламу",
    description:
      "Производим монтаж материалов в составах и запускаем трансляцию на цифровых носителях."
  },
  {
    number: "05",
    title: "Предоставляем отчёт",
    description:
      "Передаём фото- и видеоотчёт по размещению и комплект закрывающих документов."
  }
] as const;

const ASTANA_DOCUMENTARY_PAIR = [
  {
    src: "/cases/astana-esirtkisiz-qala/train-doors.jpeg",
    alt: "Входная группа вагона с брендированием кампании Астана — есірткісіз қала",
    caption: "Брендирование входной группы и зоны посадки пассажиров"
  },
  {
    src: "/cases/astana-esirtkisiz-qala/train-kazakh.jpeg",
    alt: "Крупноформатная графика на борту пассажирского вагона",
    caption: "Масштабная типографика вдоль борта состава"
  }
] as const;

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function EditorialLandingSections() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const formatsSectionRef = useRef<HTMLElement | null>(null);
  const desktopSlidesRef = useRef<(HTMLDivElement | null)[]>([]);
  const desktopImagesRef = useRef<(HTMLDivElement | null)[]>([]);
  const mobileScrollerRef = useRef<HTMLUListElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const processStepRefs = useRef<(HTMLLIElement | null)[]>([]);

  const [activeFormatIndex, setActiveFormatIndex] = useState<number>(0);
  const [selectedFormatTitle, setSelectedFormatTitle] = useState<string | null>(
    GALLERY_FORMATS[0].title
  );
  const [pricingYear, setPricingYear] = useState<2026 | 2027>(2026);
  const [isVideoPlaying, setIsVideoPlaying] = useState<boolean>(false);
  const [isVideoMuted, setIsVideoMuted] = useState<boolean>(true);
  const [activeProcessStep, setActiveProcessStep] = useState<number>(0);

  const tab2026Ref = useRef<HTMLButtonElement | null>(null);
  const tab2027Ref = useRef<HTMLButtonElement | null>(null);

  const galleryStateRef = useRef<{
    targetIndex: number;
    currentIndex: number;
    stInstance: ScrollTrigger | null;
    reducedMotion: boolean;
  }>({
    targetIndex: 0,
    currentIndex: 0,
    stInstance: null,
    reducedMotion: false,
  });

  const activeFormat = GALLERY_FORMATS[activeFormatIndex] ?? GALLERY_FORMATS[0];

  const astanaProject = projects.find((p) => p.id === "astana-esirtkisiz-qala") ?? projects[1];
  const kaspiProject = projects.find((p) => p.id === "kaspi") ?? projects[0];

  const navigateToFormatIndex = useCallback((index: number) => {
    const clamped = Math.max(0, Math.min(GALLERY_FORMATS.length - 1, index));
    setActiveFormatIndex(clamped);
    setSelectedFormatTitle(GALLERY_FORMATS[clamped].title);

    if (typeof window === "undefined") return;

    const isMobileView = window.innerWidth <= 980;
    const st = galleryStateRef.current.stInstance;

    if (!isMobileView && st) {
      const progress = clamped / Math.max(1, GALLERY_FORMATS.length - 1);
      const targetScroll = st.start + (st.end - st.start) * progress;
      window.scrollTo({
        top: targetScroll,
        behavior: galleryStateRef.current.reducedMotion ? "auto" : "smooth",
      });
    } else if (mobileScrollerRef.current) {
      const scroller = mobileScrollerRef.current;
      const itemEl = scroller.children[clamped] as HTMLElement | undefined;
      if (itemEl) {
        const scrollLeft =
          itemEl.offsetLeft - (scroller.clientWidth - itemEl.clientWidth) * 0.5;
        scroller.scrollTo({
          left: Math.max(0, scrollLeft),
          behavior: galleryStateRef.current.reducedMotion ? "auto" : "smooth",
        });
      }
    }
  }, []);

  // Listen for format selections dispatched from the 3D Hero
  useEffect(() => {
    const onHeroFormatSelect = (e: Event) => {
      const custom = e as CustomEvent<{ title?: string }>;
      const title = custom.detail?.title;
      if (!title) return;
      setSelectedFormatTitle(title);
      const idx = GALLERY_FORMATS.findIndex((f) => f.title === title);
      if (idx !== -1) {
        setTimeout(() => navigateToFormatIndex(idx), 60);
      }
    };
    window.addEventListener("promotion:select-format", onHeroFormatSelect);
    return () => window.removeEventListener("promotion:select-format", onHeroFormatSelect);
  }, [navigateToFormatIndex]);

  // Desktop Oryzo-Style Pinned Horizontal Gallery driven by vertical scroll
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    const section = formatsSectionRef.current;
    if (!section) return;

    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    galleryStateRef.current.reducedMotion = mediaQuery.matches;

    let rafId = 0;
    let isDisposed = false;

    const applySlideTransforms = (continuousIdx: number) => {
      const slides = desktopSlidesRef.current;
      const innerImages = desktopImagesRef.current;
      const vw = window.innerWidth;

      const centerShiftX = vw > 1240 ? vw * 0.115 : vw * 0.085;
      const baseSpacing = vw > 1240 ? vw * 0.43 : vw * 0.46;

      for (let i = 0; i < GALLERY_FORMATS.length; i++) {
        const slideEl = slides[i];
        const imgEl = innerImages[i];
        if (!slideEl) continue;

        const offset = i - continuousIdx;
        const absOffset = Math.abs(offset);

        const proximity = Math.max(0, 1 - Math.min(absOffset, 1.6) / 1.6);
        const easedProximity = proximity * proximity * (3 - 2 * proximity);

        const scale = galleryStateRef.current.reducedMotion
          ? offset === 0
            ? 1
            : 0.68
          : lerp(0.58, 1.0, easedProximity);

        const sign = offset < 0 ? -1 : 1;
        const compressedDist =
          absOffset <= 1
            ? absOffset * baseSpacing
            : (1 + (absOffset - 1) * 0.72) * baseSpacing;

        const translateX = centerShiftX + sign * compressedDist;
        const opacity = lerp(0.38, 1.0, easedProximity);
        const zIndex = Math.round(100 - absOffset * 20);

        slideEl.style.transform = `translate3d(${translateX.toFixed(1)}px, -50%, 0) scale(${scale.toFixed(4)})`;
        slideEl.style.opacity = opacity.toFixed(3);
        slideEl.style.zIndex = String(zIndex);

        if (imgEl && !galleryStateRef.current.reducedMotion) {
          const parallaxX = Math.max(-1, Math.min(1, offset)) * -24;
          imgEl.style.transform = `translate3d(${parallaxX.toFixed(1)}px, 0, 0) scale(1.06)`;
        }
      }
    };

    const mm = gsap.matchMedia();

    mm.add("(min-width: 981px)", () => {
      const totalSteps = GALLERY_FORMATS.length - 1;

      const st = ScrollTrigger.create({
        trigger: section,
        start: "top top",
        end: () => `+=${Math.round(window.innerHeight * 3.8)}`,
        pin: true,
        scrub: 0.5,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        refreshPriority: 0,
        onUpdate: (self) => {
          const idxFloat = self.progress * totalSteps;
          galleryStateRef.current.targetIndex = idxFloat;
          const nearest = Math.round(idxFloat);
          setActiveFormatIndex((prev) => (prev !== nearest ? nearest : prev));
          setSelectedFormatTitle(GALLERY_FORMATS[nearest]?.title ?? null);
        },
      });

      galleryStateRef.current.stInstance = st;
      ScrollTrigger.sort();

      const tick = () => {
        if (isDisposed) return;
        rafId = requestAnimationFrame(tick);
        const stState = galleryStateRef.current;
        const factor = stState.reducedMotion ? 1 : 0.16;
        stState.currentIndex = lerp(stState.currentIndex, stState.targetIndex, factor);
        applySlideTransforms(stState.currentIndex);
      };

      applySlideTransforms(galleryStateRef.current.currentIndex);
      rafId = requestAnimationFrame(tick);

      return () => {
        cancelAnimationFrame(rafId);
        st.kill();
        galleryStateRef.current.stInstance = null;
      };
    });

    const onResize = () => {
      if (window.innerWidth > 980) {
        applySlideTransforms(galleryStateRef.current.currentIndex);
      }
    };
    window.addEventListener("resize", onResize);

    return () => {
      isDisposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      mm.revert();
    };
  }, []);

  // Mobile Horizontal Swipe Scroll-Snap Sync + Web Animations API Fallback for carousel-slide-effects
  useEffect(() => {
    const scroller = mobileScrollerRef.current;
    if (!scroller) return;

    const entries = Array.from(scroller.querySelectorAll<HTMLElement>(".oryzoMobileSlide"));
    const animations = new Map<HTMLElement, Animation>();

    const supportsViewTimeline =
      typeof CSS !== "undefined" &&
      CSS.supports("(animation-timeline: view()) and (animation-range: entry)");
    const prefersMotion = window.matchMedia("(prefers-reduced-motion: no-preference)").matches;

    if (!supportsViewTimeline && prefersMotion) {
      entries.forEach((entry) => {
        const anim = entry.animate(
          {
            transform: ["scale(0.86)", "scale(1)", "scale(0.86)"],
            opacity: [0.55, 1, 0.55],
          },
          {
            duration: 1,
            fill: "both",
          }
        );
        anim.pause();
        animations.set(entry, anim);
      });
    }

    const onMobileScroll = () => {
      if (window.innerWidth > 980) return;
      const scrollerRect = scroller.getBoundingClientRect();
      const scrollerCenter = scrollerRect.left + scrollerRect.width * 0.5;

      let closestIdx = 0;
      let minDistance = Infinity;

      entries.forEach((entry, idx) => {
        const entryRect = entry.getBoundingClientRect();
        const entryCenter = entryRect.left + entryRect.width * 0.5;
        const dist = Math.abs(entryCenter - scrollerCenter);
        if (dist < minDistance) {
          minDistance = dist;
          closestIdx = idx;
        }

        const anim = animations.get(entry);
        if (anim && scrollerRect.width > 0) {
          const progress = Math.max(
            0,
            Math.min(1, (entryCenter - scrollerRect.left) / scrollerRect.width)
          );
          anim.currentTime = progress;
        }
      });

      setActiveFormatIndex((prev) => (prev !== closestIdx ? closestIdx : prev));
      setSelectedFormatTitle(GALLERY_FORMATS[closestIdx]?.title ?? null);
    };

    scroller.addEventListener("scroll", onMobileScroll, { passive: true });
    onMobileScroll();

    return () => {
      scroller.removeEventListener("scroll", onMobileScroll);
      animations.forEach((anim) => anim.cancel());
    };
  }, []);

  // Scroll-activated vertical steps for Section 7 («От задачи до запуска») + Section reveals
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const root = rootRef.current;
    if (!root) return;

    const triggers: ScrollTrigger[] = [];

    // Sequential scroll activation for the vertical process steps
    processStepRefs.current.forEach((stepEl, idx) => {
      if (!stepEl) return;
      const st = ScrollTrigger.create({
        trigger: stepEl,
        start: "top 64%",
        end: "bottom 42%",
        onEnter: () => setActiveProcessStep(idx),
        onEnterBack: () => setActiveProcessStep(idx),
      });
      triggers.push(st);
    });

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!prefersReducedMotion) {
      const revealBlocks = root.querySelectorAll<HTMLElement>("[data-ed-reveal]");
      revealBlocks.forEach((el) => {
        gsap.set(el, { opacity: 0, y: 20 });
        const tween = gsap.to(el, {
          opacity: 1,
          y: 0,
          duration: 0.7,
          ease: "power3.out",
          scrollTrigger: {
            trigger: el,
            start: "top 86%",
            once: true,
          },
        });
        if (tween.scrollTrigger) {
          triggers.push(tween.scrollTrigger);
        }
      });
    }

    return () => {
      triggers.forEach((t) => t.kill());
    };
  }, []);

  const toggleVideoPlay = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play().then(() => setIsVideoPlaying(true)).catch(() => {});
    } else {
      v.pause();
      setIsVideoPlaying(false);
    }
  }, []);

  const toggleVideoMute = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setIsVideoMuted(v.muted);
  }, []);

  const handlePricingTabKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      const nextYear = pricingYear === 2026 ? 2027 : 2026;
      setPricingYear(nextYear);
      if (nextYear === 2026) {
        tab2026Ref.current?.focus();
      } else {
        tab2027Ref.current?.focus();
      }
    }
  };

  return (
    <div ref={rootRef} className="edLanding">
      {/* ====================================================================
          SECTION 1: COMMERCIAL ADVANTAGE (#overview-facts — Background #E8E8E2)
         ==================================================================== */}
      <section
        className="edSection edOverviewSection"
        id="overview-facts"
        aria-labelledby="ed-overview-heading"
      >
        <div className="container edContainer">
          <div className="edOverviewTopSplit" data-ed-reveal>
            <div className="edOverviewHead">
              <h2 id="ed-overview-heading" className="edOverviewStatement">
                Ваша реклама путешествует по Казахстану
              </h2>
              <p className="edOverviewSublead">
                Размещайте рекламу в электронных билетах, внутри поездов и на вагонах. Ваш бренд
                будет сопровождать пассажиров на протяжении всей поездки.
              </p>
            </div>

            <div className="edOverviewHeroPhoto">
              <Image
                src="/cases/astana-esirtkisiz-qala/train-platform.jpeg"
                alt="Пассажирский поезд на вокзале в Казахстане"
                fill
                sizes="(max-width: 980px) 92vw, 44vw"
              />
            </div>
          </div>

          <div className="edOverviewFactsGrid" data-ed-reveal>
            {COMMERCIAL_FACTS.map((fact, idx) => (
              <div
                key={fact.figure}
                className={`edOverviewFactCol ${idx === 0 ? "isPrimaryFact" : ""}`}
              >
                <div className="edOverviewFactFigure">{fact.figure}</div>
                <div className="edOverviewFactUnit">{fact.unit}</div>
                <p className="edOverviewFactCaption">{fact.caption}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ====================================================================
          SECTION 2: ORYZO-STYLE FULLSCREEN SCROLL GALLERY (#formats — Background #D5DCDA)
         ==================================================================== */}
      <section
        ref={formatsSectionRef}
        className="oryzoGallerySection"
        id="formats"
        aria-label="Реклама на каждом этапе поездки — галерея форматов"
      >
        {/* Desktop Fullscreen Pinned Horizontal Sequence */}
        <div className="oryzoDesktopViewport">
          <div className="container oryzoDesktopGrid">
            {/* Left Editorial Column: Fixed Headline & Synchronized Active Format Details */}
            <div className="oryzoLeftColumn">
              <div className="oryzoHeaderBlock">
                <h2 className="oryzoMainTitle">Реклама на каждом этапе поездки</h2>
              </div>

              <div className="oryzoActiveInfo" aria-live="polite">
                <h3 key={activeFormat.title} className="oryzoFormatTitle">
                  {activeFormat.title}
                </h3>
                <p key={activeFormat.description} className="oryzoFormatDesc">
                  {activeFormat.description}
                </p>

                <div className="oryzoActionRow">
                  <a href="#pricing" className="edBtnPrimary">
                    Смотреть тарифы
                  </a>
                  <a href="#contact" className="edTextLink">
                    Обсудить размещение
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Horizontal Sequence Stage (Center image 74vh, side neighbors scaled down & bleeding off edges) */}
          <div className="oryzoSequenceTrack" aria-hidden="false">
            {GALLERY_FORMATS.map((item, idx) => {
              const isCurrent = idx === activeFormatIndex;
              return (
                <div
                  key={item.id}
                  ref={(el) => {
                    desktopSlidesRef.current[idx] = el;
                  }}
                  className={`oryzoSlide ${isCurrent ? "isCenter" : "isSide"}`}
                  data-format={item.icon}
                  onClick={() => {
                    if (idx !== activeFormatIndex) {
                      navigateToFormatIndex(idx);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label={`${item.number} ${item.title}`}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      navigateToFormatIndex(idx);
                    }
                  }}
                >
                  <div className="oryzoSlideFrame">
                    <div
                      ref={(el) => {
                        desktopImagesRef.current[idx] = el;
                      }}
                      className="oryzoSlideImageInner"
                    >
                      <Image
                        src={item.image}
                        alt={item.title}
                        fill
                        priority={idx <= 1}
                        sizes="(max-width: 980px) 85vw, 58vw"
                      />
                    </div>
                    <div className="oryzoSlideVignette" />
                    <div className="oryzoSlideCaptionOverlay">
                      <span>{item.number}</span>
                      <strong>{item.title}</strong>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Mobile Touch-First Horizontal Swipe Gallery with Edge Peeking */}
        <div className="oryzoMobileViewport">
          <div className="container edContainer">
            <h2 className="oryzoMobileHeading">Реклама на каждом этапе поездки</h2>
          </div>

          <ul
            ref={mobileScrollerRef}
            className="oryzoMobileScroller"
            tabIndex={0}
            aria-label="Галерея рекламных форматов"
          >
            {GALLERY_FORMATS.map((item, idx) => {
              const isCurrent = idx === activeFormatIndex;
              return (
                <li
                  key={item.id}
                  className={`oryzoMobileSlide ${isCurrent ? "isActive" : ""}`}
                  data-format={item.icon}
                  onClick={() => navigateToFormatIndex(idx)}
                >
                  <div className="oryzoMobileImageFrame">
                    <Image
                      src={item.image}
                      alt={item.title}
                      fill
                      sizes="84vw"
                    />
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="container edContainer oryzoMobileInfo">
            <h3 className="oryzoMobileTitle">{activeFormat.title}</h3>
            <p className="oryzoMobileDesc">{activeFormat.description}</p>

            <div className="oryzoMobileNavRow">
              <a href="#pricing" className="edTextLink">
                Смотреть тариф
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ====================================================================
          SECTION 3: VIDEO BROADCAST («Видеореклама внутри поездов» — Background #E8E8E2, Left Dark Stage #20343F)
         ==================================================================== */}
      <section className="edSection edVideoSection" aria-labelledby="ed-video-heading">
        <div className="container edContainer">
          <div className="edVideoReverseStage" data-ed-reveal>
            {/* Left Dark Media Stage (#20343F) framing the 9:16 video + ambient monitor preview */}
            <div className="edVideoStageDark">
              <div className="edVideoAmbientMonitor" aria-hidden="true">
                <Image
                  src="/gallery/train-digital-screen.jpeg"
                  alt=""
                  fill
                  sizes="(max-width: 980px) 85vw, 38vw"
                />
              </div>
              <div className="edVideoFrame">
                <video
                  ref={videoRef}
                  controls
                  preload="none"
                  poster="/gallery/train-digital-screen.jpeg"
                  width={720}
                  height={1280}
                  playsInline
                  muted={isVideoMuted}
                  onPlay={() => setIsVideoPlaying(true)}
                  onPause={() => setIsVideoPlaying(false)}
                >
                  <source src={videoExampleHref} type="video/mp4" />
                </video>
              </div>
            </div>

            {/* Right Concise Editorial Typography */}
            <div className="edVideoCopy">
              <h2 id="ed-video-heading" className="edSectionTitle">
                Видеореклама внутри поездов
              </h2>
              <p className="edSectionLead">
                Рекламные ролики на экранах в зоне прямой видимости пассажирского салона.
              </p>
              <p className="edVideoSubcopy">
                Ролик показывает, как бренд встречает пассажира в вагоне и сопровождает его на
                протяжении маршрута с высокой частотой повторного контакта.
              </p>

              <div className="edVideoKeyFact">
                <strong>От 1 месяца</strong>
                <span>Трансляция видеороликов на мониторах в пассажирских составах</span>
              </div>

              <div className="edVideoControlBar">
                <button
                  type="button"
                  className="edBtnPrimary"
                  onClick={toggleVideoPlay}
                >
                  {isVideoPlaying ? "Пауза" : "Воспроизвести ролик"}
                </button>
                <button
                  type="button"
                  className="edBtnOutline"
                  onClick={toggleVideoMute}
                >
                  {isVideoMuted ? "Включить звук" : "Выключить звук"}
                </button>
                <a
                  href={videoExampleHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="edTextLink"
                >
                  Открыть в полном окне
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ====================================================================
          SECTION 4: REALIZED PROJECTS (#case — Background #D5DCDA, Bespoke Layouts)
         ==================================================================== */}
      <section className="edSection edProjectsSection" id="case">
        <div className="container edContainer">
          <header className="edProjectsHeaderRow" data-ed-reveal>
            <h2 className="edSectionTitle">Реализованные проекты</h2>
          </header>

          {/* CASE 01: FULL-WIDTH PANORAMIC EDITORIAL FEATURE («Астана — есірткісіз қала!») */}
          {astanaProject && (
            <article className="edCaseFeatureFull" data-ed-reveal>
              {/* Heroic Panoramic Photograph with integrated dark #20343F editorial caption plate */}
              {astanaProject.cover && (
                <div className="edCaseHeroPanoramaWrap">
                  <div className="edCaseHeroPanorama">
                    <Image
                      src={astanaProject.cover}
                      alt={astanaProject.coverAlt ?? astanaProject.title}
                      width={1800}
                      height={980}
                      sizes="94vw"
                    />
                  </div>

                  <div className="edCaseHeroOverlayPlate">
                    <h3 className="edCaseOverlayTitle">{astanaProject.title}</h3>
                    {astanaProject.subtitle && (
                      <p className="edCaseOverlaySubtitle">{astanaProject.subtitle}</p>
                    )}
                  </div>
                </div>
              )}

              {/* Asymmetric Narrative + 2-Photo Documentary Spread */}
              <div className="edCaseBodySpread">
                <div className="edCaseNarrativeCol">
                  <p className="edProjectDescription">{astanaProject.description}</p>

                  <div className="edCaseCompactDetails">
                    {astanaProject.details.slice(0, 2).map((d) => (
                      <div key={d.label} className="edCaseCompactDetailItem">
                        <h4>{d.label}</h4>
                        <p>{d.text}</p>
                      </div>
                    ))}
                  </div>

                  <div className="edProjectActionRow">
                    <a
                      href={astanaProject.ctaHref}
                      target={astanaProject.ctaTarget}
                      rel={astanaProject.ctaRel}
                      className="edBtnPrimary"
                    >
                      Смотреть фоторепортаж проекта
                    </a>
                  </div>
                </div>

                <div className="edCasePhotoPair">
                  {ASTANA_DOCUMENTARY_PAIR.map((photo, idx) => (
                    <figure
                      key={photo.src}
                      className={`edCasePhotoFigure ${idx === 0 ? "isPrimaryPhoto" : "isSecondaryPhoto"}`}
                    >
                      <div className="edCasePhotoFrame">
                        <Image
                          src={photo.src}
                          alt={photo.alt}
                          fill
                          sizes="(max-width: 980px) 92vw, 34vw"
                        />
                      </div>
                    </figure>
                  ))}
                </div>
              </div>

              {/* Integrated Republic Media Coverage Ribbon («О проекте в СМИ») */}
              <div className="edCasePressBlock" aria-labelledby="ed-media-heading">
                <div className="edCasePressHeader">
                  <h4 id="ed-media-heading" className="edCasePressTitle">
                    О проекте в СМИ
                  </h4>
                  <p className="edCasePressLead">
                    Освещение запуска тематического поезда в республиканских изданиях.
                  </p>
                </div>

                <ul className="edMediaList" aria-label="Публикации о проекте">
                  {mediaCoverage.map((item, idx) => (
                    <li key={item.id} className="edMediaRow">
                      <a
                        href={item.url}
                        target={item.target}
                        rel={item.rel}
                        className="edMediaLink"
                        aria-label={`${item.source}: ${item.title}. Читать публикацию`}
                      >
                        <span className="edMediaIndex">0{idx + 1}</span>
                        <div className="edMediaSourceCol">
                          <strong className="edMediaSourceName">{item.source}</strong>
                          <span className="edMediaSourceType">{item.sourceType}</span>
                        </div>
                        <p className="edMediaArticleTitle">{item.title}</p>
                        <span className="edMediaAction">Читать</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          )}

          {/* CASE 02: CONTRASTING WIDESCREEN VIDEO LEFT + ACCENT SURFACE RIGHT («Kaspi.kz») */}
          {kaspiProject && (
            <article className="edCaseKaspiSplit" data-ed-reveal>
              <div className="edCaseKaspiVideoCol">
                <div className="edProjectMedia">
                  {kaspiProject.video && (
                    <video
                      controls
                      preload="none"
                      poster="/gallery/train-exterior-wrap-astana.jpeg"
                      width={1280}
                      height={720}
                      playsInline
                    >
                      <source src={kaspiProject.video} type="video/mp4" />
                    </video>
                  )}
                </div>
              </div>

              <div className="edCaseKaspiSurfaceCol">
                <h3 className="edProjectTitle">{kaspiProject.title}</h3>
                {kaspiProject.subtitle && (
                  <p className="edProjectSubtitle">{kaspiProject.subtitle}</p>
                )}
                <p className="edProjectDescription">{kaspiProject.description}</p>

                {kaspiProject.tags.length > 0 && (
                  <ul className="edProjectTags" aria-label="Характеристики проекта">
                    {kaspiProject.tags.map((tag) => (
                      <li key={tag}>{tag}</li>
                    ))}
                  </ul>
                )}

                <div className="edProjectActionRow">
                  <a
                    href={kaspiProject.ctaHref}
                    target={kaspiProject.ctaTarget}
                    rel={kaspiProject.ctaRel}
                    className="edTextLink"
                  >
                    Открыть видеоматериал проекта
                  </a>
                </div>
              </div>
            </article>
          )}
        </div>
      </section>

      {/* ====================================================================
          SECTION 5: PRICING (#pricing — Background #E8E8E2, 2026 / 2027 Switcher)
         ==================================================================== */}
      <section className="edSection edPricingSection" id="pricing">
        <span id="pricing-2027" className="edAnchorAlias" aria-hidden="true" />
        <div className="container edContainer">
          <div className="edPricingHeaderRow" data-ed-reveal>
            <div>
              <h2 className="edSectionTitle">Стоимость размещения</h2>
              <p className="edSectionLead">
                Действующие опубликованные тарифы по всем рекламным форматам.
              </p>
            </div>

            <div
              className="edPricingTabs"
              role="tablist"
              aria-label="Период действия тарифов"
              onKeyDown={handlePricingTabKeyDown}
            >
              <button
                ref={tab2026Ref}
                type="button"
                role="tab"
                id="pricing-tab-2026"
                aria-selected={pricingYear === 2026}
                tabIndex={pricingYear === 2026 ? 0 : -1}
                className="edPricingTab"
                onClick={() => setPricingYear(2026)}
              >
                Тарифы 2026
              </button>
              <button
                ref={tab2027Ref}
                type="button"
                role="tab"
                id="pricing-tab-2027"
                aria-selected={pricingYear === 2027}
                tabIndex={pricingYear === 2027 ? 0 : -1}
                className="edPricingTab"
                onClick={() => setPricingYear(2027)}
              >
                Тарифы 2027
              </button>
            </div>
          </div>

          <div className="edPricingPanels" data-ed-reveal>
            {([2026, 2027] as const).map((year) => {
              const items = year === 2026 ? pricing2026 : pricing2027;
              const isSelected = pricingYear === year;
              return (
                <div
                  key={year}
                  role="tabpanel"
                  aria-labelledby={`pricing-tab-${year}`}
                  hidden={!isSelected ? true : undefined}
                  tabIndex={isSelected ? 0 : undefined}
                  className="edPricingPanel"
                >
                  <div className="edPricingTableWrap">
                    <table className="edPricingTable">
                      <thead>
                        <tr>
                          <th>Формат</th>
                          <th>Что входит</th>
                          <th>Срок</th>
                          <th>Стоимость</th>
                        </tr>
                      </thead>
                      <tbody>
                        {items.map((item) => (
                          <tr
                            key={item.format}
                            className={
                              selectedFormatTitle === item.format ? "isHighlightedRow" : ""
                            }
                          >
                            <td className="edPriceFormatCell">{item.format}</td>
                            <td className="edPriceIncludesCell">{item.includes}</td>
                            <td className="edPricePeriodCell">{item.period}</td>
                            <td className="edPriceValueCell">
                              <strong>{item.price}</strong>
                              {year === 2027 && item.price.includes("₸") && (
                                <small className="edPriceVat">без НДС</small>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>

                    {/* Adaptive Mobile Rows */}
                    <div className="edPricingMobileList">
                      {items.map((item) => (
                        <article key={item.format} className="edPricingMobileRow">
                          <div className="edPricingMobileTop">
                            <h3>{item.format}</h3>
                            <div className="edPricingMobilePrice">
                              <strong>{item.price}</strong>
                              {year === 2027 && item.price.includes("₸") && (
                                <small>без НДС</small>
                              )}
                            </div>
                          </div>
                          <p className="edPricingMobileIncludes">{item.includes}</p>
                          <span className="edPricingMobilePeriod">Срок: {item.period}</span>
                        </article>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="edPricingFooter" data-ed-reveal>
            <p className="edPricingNote">
              Все цены указаны без НДС. Индивидуальные условия обсуждаются с менеджером.
            </p>
            <a
              href={whatsappLink(contactWhatsappMessage)}
              target="_blank"
              rel="noopener noreferrer"
              className="edTextLink"
            >
              Уточнить индивидуальные условия в WhatsApp
            </a>
          </div>
        </div>
      </section>

      {/* ====================================================================
          SECTION 6: BENEFITS (#benefits — Accent Surface #B8C9CB, Asymmetric Proportions + Real Photo)
         ==================================================================== */}
      <section className="edSection edBenefitsSection" id="benefits">
        <div className="container edContainer">
          <div className="edBenefitsTopSpread" data-ed-reveal>
            <div className="edBenefitsLeadCol">
              <h2 className="edSectionTitle">Преимущества рекламы в поездах</h2>
              <p className="edBenefitsStatement">
                Пассажиры видят вашу рекламу на протяжении всей поездки.
              </p>
            </div>

            <div className="edBenefitsPhotoCol">
              <div className="edBenefitsPhotoFrame">
                <Image
                  src="/gallery/train-screen-poster.jpeg"
                  alt="Рекламное размещение внутри пассажирского вагона"
                  fill
                  sizes="(max-width: 980px) 92vw, 38vw"
                />
              </div>
            </div>
          </div>

          {/* Asymmetric 3-Column Proportions (1.25fr : 1fr : 0.85fr) with concise high-impact copy */}
          <div className="edBenefitsAsymmetricGrid" data-ed-reveal>
            {CONCISE_BENEFITS.map((item) => (
              <article
                key={item.number}
                className={`edBenefitBlock ${item.proportionClass}`}
              >
                <div className="edBenefitTopMeta">
                  <span className="edBenefitNum">{item.number}</span>
                  <span className="edBenefitMetric">{item.metric}</span>
                </div>
                <h3 className="edBenefitTitle">{item.title}</h3>
                <p className="edBenefitDesc">{item.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ====================================================================
          SECTION 7: PROCESS («От задачи до запуска» — Background #E8E8E2, Left Sticky + Right Scroll-Active Vertical Steps)
         ==================================================================== */}
      <section className="edSection edProcessSection" aria-labelledby="ed-process-heading">
        <div className="container edContainer">
          <div className="edProcessSplit">
            {/* Left Sticky Headline & Short Description */}
            <div className="edProcessLeftSticky" data-ed-reveal>
              <h2 id="ed-process-heading" className="edSectionTitle">
                От задачи до запуска
              </h2>
              <p className="edProcessLead">
                Берём на себя весь цикл: от подбора маршрутов и расчёта медиаплана до монтажа в
                составах и фотоотчёта.
              </p>
            </div>

            {/* Right Vertical Numbered Sequence with Scroll-Driven Active Contrast */}
            <ol className="edProcessVerticalList" aria-label="Этапы запуска рекламы">
              {EDITORIAL_PROCESS.map((step, idx) => {
                const isActive = idx === activeProcessStep;
                return (
                  <li
                    key={step.number}
                    ref={(el) => {
                      processStepRefs.current[idx] = el;
                    }}
                    className={`edProcessVertItem ${isActive ? "isActive" : ""}`}
                    onClick={() => setActiveProcessStep(idx)}
                  >
                    <span className="edProcessVertNum">{step.number}</span>
                    <div className="edProcessVertBody">
                      <h3 className="edProcessVertTitle">{step.title}</h3>
                      <p className="edProcessVertDesc">{step.description}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </section>

      {/* ====================================================================
          SECTION 8: FAQ (#faq — Secondary Surface #D5DCDA, 2-Column Disclosure Grid)
         ==================================================================== */}
      <section className="edSection edFaqSection" id="faq" aria-labelledby="ed-faq-heading">
        <div className="container edContainer">
          <header className="edFaqHeaderBar" data-ed-reveal>
            <h2 id="ed-faq-heading" className="edSectionTitle">
              Частые вопросы
            </h2>
          </header>

          <div className="edFaqTwoColGrid" data-ed-reveal>
            {faq.map((item) => (
              <details key={item.question} className="edFaqItem">
                <summary className="edFaqSummary">{item.question}</summary>
                <div className="edFaqAnswer">
                  <p>{item.answer}</p>
                </div>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ====================================================================
          SECTION 9: FINAL CONTACT SCREEN (#contact — Background #E8E8E2 with #20343F Architectural Block)
         ==================================================================== */}
      <section className="edSection edContactSection" id="contact">
        <div className="container edContainer">
          <div className="edContactDarkBlock" data-ed-reveal>
            <div className="edContactCopyCol">
              <h2 className="edContactTitle">Ваша реклама может отправиться в путь</h2>
              <p className="edContactLead">
                Расскажите, какие маршруты или форматы вас интересуют. Подберём решение и подготовим
                коммерческое предложение.
              </p>

              <div className="edContactPhoneBlock">
                <span className="edContactPhoneCaption">Отдел размещения рекламы</span>
                <a href={`tel:${SITE.phoneHref}`} className="edContactPhoneLink">
                  {SITE.phoneDisplay}
                </a>
              </div>

              <div className="edContactActions">
                <a
                  href={whatsappLink(contactWhatsappMessage)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="edBtnLightOnDark edBtnLarge"
                >
                  Написать в WhatsApp
                </a>
                <a href={`tel:${SITE.phoneHref}`} className="edBtnOutlineOnDark edBtnLarge">
                  Позвонить
                </a>
              </div>
            </div>

            <div className="edContactVisualCol">
              <div className="edContactVisualFrame">
                <Image
                  src="/cases/astana-esirtkisiz-qala/train-wide.jpeg"
                  alt="Пассажирский поезд на маршруте в Казахстане"
                  fill
                  sizes="(max-width: 980px) 94vw, 46vw"
                />
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
