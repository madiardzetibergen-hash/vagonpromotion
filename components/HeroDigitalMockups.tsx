"use client";

import React from "react";
import type { AdCampaignConfig } from "@/data/adCampaigns";

interface HeroDigitalMockupProps {
  campaign: AdCampaignConfig;
}

/**
 * Synchronized Electronic Railway Ticket Smartphone Preview (Stage 06).
 * Displays a realistic passenger eTicket with the brand's AI key visual, SVG logo, and native ad block.
 */
export function HeroETicketMockup({ campaign }: HeroDigitalMockupProps) {
  const { palette, digital } = campaign;
  const isDarkSurface = campaign.id === "tech";

  return (
    <div className="hero3dPhoneMockup">
      <div className="hero3dPhoneNotch" aria-hidden="true" />
      <div className="hero3dPhoneScreen hero3dPhoneScreenLive">
        {/* Authentic railway eTicket header */}
        <div className="hero3dEticketHeader">
          <span className="hero3dEticketBrand">ҚТЖ · Электронный билет</span>
          <span className="hero3dEticketNum">№ 003Т · Вагон 07</span>
        </div>

        {/* Route summary */}
        <div className="hero3dEticketRoute">
          <div className="hero3dEticketCity">
            <strong>Астана</strong>
            <span>20:40</span>
          </div>
          <div className="hero3dEticketLine" aria-hidden="true">
            <span />
          </div>
          <div className="hero3dEticketCity isRight">
            <strong>Алматы-2</strong>
            <span>08:55</span>
          </div>
        </div>

        <div className="hero3dEticketMeta">
          <div>
            <span>Место</span>
            <strong>14 · Купе</strong>
          </div>
          <div>
            <span>Посадка</span>
            <strong>Путь 2</strong>
          </div>
          <div>
            <span>Статус</span>
            <strong>Оплачен</strong>
          </div>
        </div>

        {/* Campaign-synchronized native ad placement with AI key visual & original SVG logo */}
        <div
          className="hero3dEticketAdCard"
          style={{
            backgroundColor: palette.surface,
            color: palette.ink,
            borderColor: palette.primary,
          }}
        >
          <div className="hero3dEticketAdMedia">
            <img
              src={campaign.keyVisual}
              alt={`${campaign.brandName} — демонстрационный баннер в электронном билете`}
            />
            <div className="hero3dEticketAdBrandPill">
              <img src={campaign.logoSvg} alt="" aria-hidden="true" />
              <span>{campaign.brandName}</span>
            </div>
          </div>

          <div className="hero3dEticketAdBody">
            <div
              className="hero3dEticketAdKicker"
              style={{ color: isDarkSurface ? palette.accent : palette.primary }}
            >
              {digital.eticket.kicker}
            </div>
            <div className="hero3dEticketAdTitle" style={{ color: palette.ink }}>
              {digital.eticket.headline}
            </div>
            <p className="hero3dEticketAdOffer" style={{ color: palette.mutedInk }}>
              {digital.eticket.offer}
            </p>
            <div className="hero3dEticketAdFoot">
              <span
                className="hero3dEticketAdPromo"
                style={{
                  backgroundColor: palette.tint,
                  color: palette.ink,
                }}
              >
                {digital.eticket.promoCode}
              </span>
              <span
                className="hero3dEticketAdBtn"
                style={{
                  backgroundColor: palette.primary,
                  color: palette.onPrimary,
                }}
              >
                {digital.eticket.ctaLabel}
              </span>
            </div>
          </div>
        </div>

        {/* Minimal ticket barcode + legal demo transparency line */}
        <div className="hero3dEticketBarcode" aria-hidden="true">
          <div className="hero3dBarcodeBars" />
          <span>Демонстрационная рекламная кампания</span>
        </div>
      </div>
    </div>
  );
}

/**
 * Synchronized bilet.railways.kz Website & Mobile App Preview (Stage 07).
 * Shows the web banner, AI campaign visual, SVG logo, and mobile app ad strip in one cohesive system.
 */
export function HeroWebAppMockup({ campaign }: HeroDigitalMockupProps) {
  const { palette, digital } = campaign;
  const isDarkSurface = campaign.id === "tech";

  return (
    <div className="hero3dBrowserMockup">
      <div className="hero3dBrowserTopBar" aria-hidden="true">
        <span className="hero3dBrowserDots">
          <i />
          <i />
          <i />
        </span>
        <span className="hero3dBrowserUrl">bilet.railways.kz</span>
        <span className="hero3dBrowserDemoTag">Демонстрационная кампания</span>
      </div>

      <div className="hero3dBrowserScreen hero3dBrowserScreenLive">
        {/* Top promotional ribbon inside bilet.railways.kz */}
        <div
          className="hero3dWebTopStrip"
          style={{
            backgroundColor: palette.primary,
            color: palette.onPrimary,
          }}
        >
          <span>{digital.webapp.stripText}</span>
        </div>

        {/* Simulated booking search header */}
        <div className="hero3dWebSearchBar">
          <div className="hero3dWebSearchField">
            <span>Откуда</span>
            <strong>Астана</strong>
          </div>
          <div className="hero3dWebSearchField">
            <span>Куда</span>
            <strong>Алматы</strong>
          </div>
          <div className="hero3dWebSearchField">
            <span>Дата</span>
            <strong>Завтра</strong>
          </div>
          <div className="hero3dWebSearchSubmit">Найти билеты</div>
        </div>

        {/* Main synchronized digital campaign banner with real AI key visual */}
        <div
          className="hero3dWebCampaignBanner"
          style={{
            backgroundColor: palette.surface,
            color: palette.ink,
            borderColor: isDarkSurface ? "rgba(94, 168, 255, 0.35)" : "rgba(32, 52, 63, 0.14)",
          }}
        >
          <div className="hero3dWebBannerCopy">
            <div className="hero3dWebBrandLockup">
              <img src={campaign.logoSvg} alt="" aria-hidden="true" />
              <span
                className="hero3dWebBannerKicker"
                style={{ color: isDarkSurface ? palette.accent : palette.primary }}
              >
                {campaign.brandName} · {campaign.category}
              </span>
            </div>
            <h3 className="hero3dWebBannerTitle" style={{ color: palette.ink }}>
              {digital.webapp.bannerTitle}
            </h3>
            <p className="hero3dWebBannerDesc" style={{ color: palette.mutedInk }}>
              {digital.webapp.bannerDesc}
            </p>
            <span
              className="hero3dWebBannerCta"
              style={{
                backgroundColor: palette.primary,
                color: palette.onPrimary,
              }}
            >
              {digital.webapp.ctaLabel}
            </span>
          </div>

          <div className="hero3dWebBannerPhotoCol">
            <img
              src={campaign.keyVisual}
              alt={`${campaign.brandName} — демонстрационный баннер для сайта`}
            />
          </div>
        </div>

        {/* Mobile app in-feed banner format preview + train schedule row */}
        <div className="hero3dWebScheduleRows">
          <div
            className="hero3dWebMobileAdStrip"
            style={{
              backgroundColor: palette.deep,
              color: "#FFFFFF",
              borderLeftColor: palette.accent,
            }}
          >
            <img src={campaign.logoSvg} alt="" aria-hidden="true" />
            <div className="hero3dWebMobileAdText">
              <strong>{digital.webapp.mobileBannerTitle}</strong>
              <span>{digital.webapp.mobileBannerSub}</span>
            </div>
            <span className="hero3dWebMobileAdTag">Мобильный формат</span>
          </div>

          <div className="hero3dWebScheduleRow" aria-hidden="true">
            <strong>003Т · Тальго</strong>
            <span>20:40 — 08:55</span>
            <span className="hero3dWebRowPrice">от 14 200 ₸</span>
          </div>
        </div>
      </div>
    </div>
  );
}
