"use client";

import React, { useEffect, useRef } from "react";
import { formats } from "@/data/landing";
import { NAV, SITE, whatsappLink } from "@/data/site";

const calculateMessage = "Здравствуйте! Хочу обсудить размещение рекламы в поездах";
const mediaKitHref = "/media/train-ads-presentation-2026.pdf";

type SiteChromeProps = {
  basePath?: string;
};

function hashHref(href: string, basePath: string) {
  return href.startsWith("#") ? `${basePath}${href}` : href;
}

export function BrandLogo() {
  return (
    <span className="brandMark">
      <img src="/logo/passenger-carrier-new.svg" alt="АО Пассажирские перевозки" />
    </span>
  );
}

export function SiteHeader({ basePath = "/" }: SiteChromeProps) {
  const headerInnerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const headerInner = headerInnerRef.current;
    if (!headerInner) return;

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) return;

    // Fallback for browsers that do not support CSS scroll-driven animations
    if (!CSS.supports("(animation-timeline: scroll()) and (animation-range: 0% 100%)")) {
      const initialHeight = 64;
      const finalHeight = 54;
      const scrollDistance = 120;

      const onScroll = () => {
        const scrollPercent = Math.min(1, Math.max(0, window.scrollY / scrollDistance));
        const newHeight = initialHeight - (initialHeight - finalHeight) * scrollPercent;
        headerInner.style.minHeight = `${newHeight.toFixed(1)}px`;
      };

      window.addEventListener("scroll", onScroll, { passive: true });
      onScroll();
      return () => window.removeEventListener("scroll", onScroll);
    }
  }, []);

  return (
    <header className="header">
      <div ref={headerInnerRef} className="container headerInner">
        <a href={basePath || "#"} className="brand" aria-label="На главную">
          <BrandLogo />
        </a>
        <nav className="nav" aria-label="Основная навигация">
          {NAV.map((item) => (
            <a key={item.href} href={hashHref(item.href, basePath)}>
              {item.label}
            </a>
          ))}
        </nav>
        <div className="headerRight">
          <a className="phone" href={`tel:${SITE.phoneHref}`}>
            <b>{SITE.phoneDisplay}</b>
            <span>Звонок директору</span>
          </a>
          <a className="button primary small" href={mediaKitHref} download>
            Скачать медиакит
          </a>
          <a
            className="waCircle"
            href={whatsappLink(calculateMessage)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="WhatsApp"
          >
            <img src="/icons/whatsapp.svg" alt="" aria-hidden="true" />
          </a>
        </div>
        <details className="mobileMenu">
          <summary aria-label="Открыть меню">
            <span />
            <span />
            <span />
          </summary>
          <div className="mobileMenuPanel">
            {NAV.map((item) => (
              <a key={item.href} href={hashHref(item.href, basePath)}>
                {item.label}
              </a>
            ))}
            <a href={`tel:${SITE.phoneHref}`}>{SITE.phoneDisplay}</a>
            <a className="button primary" href={mediaKitHref} download>
              Скачать медиакит
            </a>
          </div>
        </details>
      </div>
    </header>
  );
}

export function SiteFooter({ basePath = "/" }: SiteChromeProps) {
  return (
    <footer className="footer edFooter">
      <div className="container edContainer edFooterTop">
        <div className="edFooterBrandCol">
          <a href={basePath || "#"} className="edFooterBrandLink" aria-label="АО Пассажирские перевозки">
            <img
              src="/logo/passenger-carrier-new.svg"
              alt="АО Пассажирские перевозки"
              className="edFooterCarrierLogo"
            />
          </a>
          <p className="edFooterDesc">
            Реклама в поездах, вагонах и электронных билетах по всей территории Казахстана.
          </p>
          <div className="edFooterPartnerBadge">
            <img src="/logo/production-911-new.svg" alt="911 Production" />
          </div>
        </div>

        <div className="edFooterNavCol">
          <h3>Навигация</h3>
          <ul>
            {NAV.map((item) => (
              <li key={item.href}>
                <a href={hashHref(item.href, basePath)}>{item.label}</a>
              </li>
            ))}
          </ul>
        </div>

        <div className="edFooterNavCol">
          <h3>Форматы</h3>
          <ul>
            {formats.map((item) => (
              <li key={item.title}>
                <a href={hashHref("#formats", basePath)}>{item.title}</a>
              </li>
            ))}
          </ul>
        </div>

        <div className="edFooterContactCol">
          <h3>Контакты</h3>
          <a href={`tel:${SITE.phoneHref}`} className="edFooterPhone">
            {SITE.phoneDisplay}
          </a>
          <a href={`mailto:${SITE.email}`} className="edFooterEmail">
            {SITE.email}
          </a>
          <div className="edFooterActions">
            <a
              className="edFooterWaBtn"
              href={whatsappLink(calculateMessage)}
              target="_blank"
              rel="noopener noreferrer"
            >
              Написать в WhatsApp
            </a>
            <a className="edFooterKitLink" href={mediaKitHref} download>
              Скачать медиакит (PDF)
            </a>
          </div>
        </div>
      </div>

      <div className="container edContainer edFooterBottom">
        <span>© 2026 Market Radio. Все права защищены.</span>
        <span>Политика конфиденциальности · Договор оферты</span>
      </div>
    </footer>
  );
}

export function MobileSticky({ basePath = "/" }: SiteChromeProps) {
  return (
    <div className="mobileSticky edMobileSticky">
      <a
        className="edMobileStickyPrimary"
        href={whatsappLink(calculateMessage)}
        target="_blank"
        rel="noopener noreferrer"
      >
        WhatsApp
      </a>
      <a className="edMobileStickySecondary" href={`tel:${SITE.phoneHref}`}>
        Позвонить
      </a>
      <a className="edMobileStickySecondary" href={hashHref("#pricing", basePath)}>
        Тарифы
      </a>
    </div>
  );
}
