"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { AD_CAMPAIGNS, type AdCampaignId } from "@/data/adCampaigns";

interface CampaignSelectorMenuProps {
  activeCampaignId: AdCampaignId;
  onSelectCampaign: (id: AdCampaignId) => void;
  onReplayJourney?: () => void;
  showReplayAction?: boolean;
  align?: "left" | "right";
  direction?: "down" | "up";
  triggerLabel?: string;
  compact?: boolean;
  variant?: "light" | "dark";
}

/**
 * Compact, accessible 5-brand selector menu ("Выбрать рекламу").
 * Implements keyboard arrow navigation, Home/End, Escape focus restoration,
 * outside-click dismiss, and menuitemradio checked states.
 */
export function CampaignSelectorMenu({
  activeCampaignId,
  onSelectCampaign,
  onReplayJourney,
  showReplayAction = false,
  align = "right",
  direction = "down",
  triggerLabel = "Выбрать рекламу",
  compact = false,
  variant = "light",
}: CampaignSelectorMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const openFromKeyboardRef = useRef(false);

  const triggerId = useId();
  const menuId = useId();

  const activeCampaign =
    AD_CAMPAIGNS.find((c) => c.id === activeCampaignId) ?? AD_CAMPAIGNS[0];

  useEffect(() => {
    if (!isOpen) return;

    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    const onFocusIn = (e: FocusEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("keydown", onKeyDown);

    if (openFromKeyboardRef.current && menuRef.current) {
      const firstItem = menuRef.current.querySelector<HTMLButtonElement>("button:not(:disabled)");
      firstItem?.focus({ preventScroll: true });
      openFromKeyboardRef.current = false;
    }

    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen]);

  const handleTriggerKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      openFromKeyboardRef.current = true;
      setIsOpen(true);
    } else if (e.key === "Enter" || e.key === " ") {
      openFromKeyboardRef.current = true;
    }
  };

  const handleMenuKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
    const menu = menuRef.current;
    if (!menu) return;
    const items = Array.from(menu.querySelectorAll<HTMLButtonElement>("button:not(:disabled)"));
    if (items.length === 0) return;

    const currentIndex = items.indexOf(document.activeElement as HTMLButtonElement);
    let nextIndex = 0;
    if (e.key === "Home") {
      nextIndex = 0;
    } else if (e.key === "End") {
      nextIndex = items.length - 1;
    } else if (e.key === "ArrowDown") {
      nextIndex = currentIndex < 0 ? 0 : (currentIndex + 1) % items.length;
    } else if (e.key === "ArrowUp") {
      nextIndex = currentIndex <= 0 ? items.length - 1 : currentIndex - 1;
    }

    e.preventDefault();
    items[nextIndex]?.focus({ preventScroll: true });
  };

  const handleChoose = (id: AdCampaignId, fromKeyboard: boolean) => {
    onSelectCampaign(id);
    setIsOpen(false);
    if (fromKeyboard) {
      triggerRef.current?.focus();
    }
  };

  return (
    <div
      ref={rootRef}
      className={`hero3dCampaignSelector isAlign-${align} isDir-${direction} isVariant-${variant} ${
        compact ? "isCompact" : ""
      }`}
    >
      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        className={`hero3dCampaignTrigger ${isOpen ? "isOpen" : ""}`}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={menuId}
        onClick={() => setIsOpen((prev) => !prev)}
        onKeyDown={handleTriggerKeyDown}
      >
        <img
          src={activeCampaign.logoSvg}
          alt=""
          className="hero3dCampaignTriggerLogo"
          aria-hidden="true"
        />
        <span className="hero3dCampaignTriggerText">{triggerLabel}</span>
        {!compact && (
          <span className="hero3dCampaignActiveTag">{activeCampaign.shortName}</span>
        )}
      </button>

      {isOpen && (
        <div
          ref={menuRef}
          id={menuId}
          role="menu"
          aria-labelledby={triggerId}
          className="hero3dCampaignMenu"
          onKeyDown={handleMenuKeyDown}
        >
          <div className="hero3dCampaignMenuHeader">
            <span>Демонстрационная рекламная кампания</span>
          </div>
          <div role="group" aria-label="Выбор демонстрационной рекламной кампании">
            {AD_CAMPAIGNS.map((campaign) => {
              const checked = campaign.id === activeCampaignId;
              return (
                <button
                  key={campaign.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={checked}
                  className={`hero3dCampaignOption ${checked ? "isChecked" : ""}`}
                  onClick={(e) => handleChoose(campaign.id, e.detail === 0)}
                >
                  <img
                    src={campaign.logoSvg}
                    alt=""
                    className="hero3dCampaignOptionLogo"
                    aria-hidden="true"
                  />
                  <span className="hero3dCampaignOptionMeta">
                    <strong>{campaign.shortName}</strong>
                    <small>{campaign.category}</small>
                  </span>
                </button>
              );
            })}
          </div>
          {showReplayAction && onReplayJourney && (
            <>
              <hr className="hero3dCampaignDivider" />
              <button
                type="button"
                role="menuitem"
                className="hero3dCampaignReplayItem"
                onClick={() => {
                  setIsOpen(false);
                  onReplayJourney();
                }}
              >
                Посмотреть заново
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
