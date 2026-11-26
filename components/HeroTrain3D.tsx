"use client";

import React, { useEffect, useRef, useState, useCallback, useMemo } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { formats } from "@/data/landing";
import {
  DEFAULT_AD_CAMPAIGN_ID,
  getAdCampaignById,
  type AdCampaignId,
} from "@/data/adCampaigns";
import {
  createPosterPreviewDataUrl,
  getCachedCampaignImage,
  loadCampaignImage,
} from "@/lib/trainCampaignTextures";
import {
  CampaignAudioController,
  type AudioPlaybackState,
} from "@/lib/campaignAudioController";
import type {
  EngineHotspotSpec,
  HeroSceneController,
  HotspotId,
  RouteStepId,
  SharedSceneState,
  ViewMode,
} from "@/lib/heroTrainSceneEngine";
import { CampaignSelectorMenu } from "@/components/CampaignSelectorMenu";

interface RouteStepConfig {
  id: RouteStepId;
  number: string;
  label: string;
  targetProgress: number;
  range: [number, number];
}

interface HotspotConfig extends EngineHotspotSpec {
  categoryLabel: string;
  shortLabel: string;
  title: string;
  description: string;
  image: string;
  href: string;
}

const ROUTE_STEPS: RouteStepConfig[] = [
  { id: "exterior", number: "01", label: "Экстерьер", targetProgress: 0.19, range: [0.0, 0.25] },
  { id: "entry", number: "02", label: "Вход в вагон", targetProgress: 0.36, range: [0.25, 0.45] },
  { id: "interior", number: "03", label: "Интерьер", targetProgress: 0.52, range: [0.45, 0.6] },
  { id: "video", number: "04", label: "Видеоэфир", targetProgress: 0.65, range: [0.6, 0.7] },
  { id: "audio", number: "05", label: "Аудиоэфир", targetProgress: 0.75, range: [0.7, 0.8] },
  { id: "eticket", number: "06", label: "Электронный билет", targetProgress: 0.85, range: [0.8, 0.9] },
  { id: "webapp", number: "07", label: "Сайт и приложение", targetProgress: 0.95, range: [0.9, 1.0] },
];

function getFormatData(
  iconName: string,
  fallbackTitle: string,
  fallbackDesc: string,
  fallbackImg: string
) {
  const f = formats.find((item) => item.icon === iconName);
  return {
    title: f?.title ?? fallbackTitle,
    description: f?.description ?? fallbackDesc,
    image: f?.image ?? fallbackImg,
  };
}

const extData = getFormatData(
  "train",
  "Экстерьер вагонов",
  "Оклейка наружных поверхностей и окон для заметного контакта на маршрутах и станциях.",
  "/gallery/train-exterior-wrap-astana.jpeg"
);
const intData = getFormatData(
  "poster",
  "Интерьер вагонов",
  "Постеры, стикеры и бренд-зоны внутри вагонов, где пассажир проводит часы в пути.",
  "/gallery/train-screen-poster.jpeg"
);
const videoData = getFormatData(
  "video",
  "Видео эфир",
  "Трансляция видеороликов на внутренних экранах в вагонах с повторяемым контактом.",
  "/gallery/train-digital-screen.jpeg"
);
const audioData = getFormatData(
  "audio",
  "Аудиореклама в пути",
  "Рекламные аудиоролики внутри вагонов на выбранных направлениях и периодах.",
  "/gallery/train-audio-speaker.jpg"
);
const ticketData = getFormatData(
  "ticket",
  "Электронный билет",
  "Ваш бренд появляется в билете до поездки и остается у пассажира в важный момент планирования.",
  "/gallery/ticket-phone-ad-final.webp"
);
const appData = getFormatData(
  "app",
  "Сайт и приложение",
  "Pop-up, строки, баннеры и интеграции на bilet.railways.kz и в мобильном приложении.",
  "/gallery/railway-web-ad.jpeg"
);

const HOTSPOTS: HotspotConfig[] = [
  {
    id: "exterior",
    routeStep: "exterior",
    scene: "exterior",
    categoryLabel: "01 · Наружное брендирование",
    shortLabel: "Экстерьер вагона",
    title: extData.title,
    description: extData.description,
    image: extData.image,
    href: "#formats",
    targetProgress: 0.19,
    position3D: [1.47, 1.74, 8.15],
    normal3D: [1, 0, 0],
  },
  {
    id: "interior-poster",
    routeStep: "interior",
    scene: "interior",
    categoryLabel: "03 · Интерьер вагона",
    shortLabel: "Постеры в салоне",
    title: intData.title,
    description: intData.description,
    image: intData.image,
    href: "#formats",
    targetProgress: 0.52,
    position3D: [-1.235, 2.38, 8.62],
    normal3D: [1, 0, 0],
  },
  {
    id: "video",
    routeStep: "video",
    scene: "interior",
    categoryLabel: "04 · Внутренний экран",
    shortLabel: "Видеоэфир",
    title: videoData.title,
    description: videoData.description,
    image: videoData.image,
    href: "#formats",
    targetProgress: 0.65,
    position3D: [0.0, 2.91, 4.17],
    normal3D: [0, 0, 1],
  },
  {
    id: "audio",
    routeStep: "audio",
    scene: "interior",
    categoryLabel: "05 · Аудиосистема салона",
    shortLabel: "Аудиореклама в пути",
    title: "Аудиореклама в пути",
    description: audioData.description,
    image: audioData.image,
    href: "#formats",
    targetProgress: 0.75,
    position3D: [0.0, 3.37, 5.42],
    normal3D: [0, -1, 0],
  },
  {
    id: "eticket",
    routeStep: "eticket",
    scene: "digital",
    categoryLabel: "06 · Цифровой носитель",
    shortLabel: "Электронный билет",
    title: ticketData.title,
    description: ticketData.description,
    image: ticketData.image,
    href: "#formats",
    targetProgress: 0.85,
    position3D: [0, 2.2, 5.0],
    normal3D: [0, 0, 1],
  },
  {
    id: "webapp",
    routeStep: "webapp",
    scene: "digital",
    categoryLabel: "07 · Цифровая экосистема",
    shortLabel: "Сайт и приложение",
    title: appData.title,
    description: appData.description,
    image: appData.image,
    href: "#formats",
    targetProgress: 0.95,
    position3D: [0, 2.2, 5.0],
    normal3D: [0, 0, 1],
  },
];

function getActiveHotspotIdForProgress(p: number): HotspotId | null {
  if (p < 0.12) return null;
  if (p < 0.25) return "exterior";
  if (p < 0.45) return null;
  if (p < 0.6) return "interior-poster";
  if (p < 0.7) return "video";
  if (p < 0.8) return "audio";
  if (p < 0.9) return "eticket";
  return "webapp";
}

function getActiveRouteStepForProgress(p: number): RouteStepId {
  if (p < 0.25) return "exterior";
  if (p < 0.45) return "entry";
  if (p < 0.6) return "interior";
  if (p < 0.7) return "video";
  if (p < 0.8) return "audio";
  if (p < 0.9) return "eticket";
  return "webapp";
}

function getViewModeForProgress(p: number): ViewMode {
  if (p >= 0.8) return "digital";
  if (p >= 0.44) return "interior";
  return "exterior";
}

function formatTimeMmSs(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

export function HeroTrain3D() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasWrapRef = useRef<HTMLDivElement | null>(null);
  const heroCopyRef = useRef<HTMLDivElement | null>(null);
  const hotspotElsRef = useRef<Record<HotspotId, HTMLButtonElement | null>>({
    exterior: null,
    "interior-poster": null,
    video: null,
    audio: null,
    eticket: null,
    webapp: null,
  });

  const [isLoaded, setIsLoaded] = useState<boolean>(false);
  const [webglError, setWebglError] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<ViewMode>("exterior");
  const [activeRouteStep, setActiveRouteStep] = useState<RouteStepId>("exterior");
  const [activeHotspotId, setActiveHotspotId] = useState<HotspotId | null>(null);
  const [hoveredHotspotId, setHoveredHotspotId] = useState<HotspotId | null>(null);
  const [cardDismissedForStep, setCardDismissedForStep] = useState<HotspotId | null>(null);

  const [activeCampaignId, setActiveCampaignId] = useState<AdCampaignId>(DEFAULT_AD_CAMPAIGN_ID);
  const [hasSwitchedCampaign, setHasSwitchedCampaign] = useState<boolean>(false);
  const [showReplayPrompt, setShowReplayPrompt] = useState<boolean>(false);

  const [posterFocusOpen, setPosterFocusOpen] = useState<boolean>(false);
  const [posterPreviewUrl, setPosterPreviewUrl] = useState<string>("");

  const [isCabinVideoPlaying, setIsCabinVideoPlaying] = useState<boolean>(false);
  const [hasCabinVideoStarted, setHasCabinVideoStarted] = useState<boolean>(false);

  const [audioPanelOpen, setAudioPanelOpen] = useState<boolean>(false);
  const [audioState, setAudioState] = useState<AudioPlaybackState>({
    isPlaying: false,
    currentTime: 0,
    duration: 8,
    volume: 0.72,
    isDemoMode: false,
  });

  const activeCampaign = useMemo(() => getAdCampaignById(activeCampaignId), [activeCampaignId]);

  const sceneStateRef = useRef<SharedSceneState>({
    scrollProgress: 0,
    smoothedProgress: 0,
    isScrollTriggerActive: true,
    travelDistance: 0,
    introOffset: { x: 1.15, y: 0.18, z: 2.0 },
    pointerParallax: { x: 0, y: 0, targetX: 0, targetY: 0 },
    isMobile: false,
    reducedMotion: false,
    hoveredHotspotId: null,
    activeHotspotId: null,
    activeCampaignId: DEFAULT_AD_CAMPAIGN_ID,
    posterZoom: 0,
    targetPosterZoom: 0,
    isCabinVideoPlaying: false,
    viewportW: 1280,
    viewportH: 720,
  });

  const scrollTriggerRef = useRef<ScrollTrigger | null>(null);
  const sceneControllerRef = useRef<HeroSceneController | null>(null);
  const audioControllerRef = useRef<CampaignAudioController | null>(null);
  const carrierClickRef = useRef<(id: HotspotId) => void>(() => {});

  const activeDigitalFormat =
    activeRouteStep === "eticket"
      ? HOTSPOTS.find((h) => h.id === "eticket") ?? null
      : activeRouteStep === "webapp"
      ? HOTSPOTS.find((h) => h.id === "webapp") ?? null
      : null;

  const stopCabinVideo = useCallback(() => {
    sceneControllerRef.current?.stopCabinVideo();
    setIsCabinVideoPlaying(false);
    setHasCabinVideoStarted(false);
  }, []);

  const handleToggleCabinVideo = useCallback(() => {
    const ctrl = sceneControllerRef.current;
    if (!ctrl) return;
    if (isCabinVideoPlaying) {
      ctrl.pauseCabinVideo();
      setIsCabinVideoPlaying(false);
      return;
    }
    void ctrl.playCabinVideo(activeCampaign.video.src, false).then((ok) => {
      if (ok) {
        setIsCabinVideoPlaying(true);
        setHasCabinVideoStarted(true);
      }
    });
  }, [activeCampaign.video.src, isCabinVideoPlaying]);

  const handleReplayCabinVideo = useCallback(() => {
    const ctrl = sceneControllerRef.current;
    if (!ctrl) return;
    void ctrl.playCabinVideo(activeCampaign.video.src, true).then((ok) => {
      if (ok) {
        setIsCabinVideoPlaying(true);
        setHasCabinVideoStarted(true);
      }
    });
  }, [activeCampaign.video.src]);

  const handleToggleCabinAudio = useCallback(() => {
    const ctrl = audioControllerRef.current;
    if (!ctrl) return;
    setAudioPanelOpen(true);
    ctrl.togglePlay();
  }, []);

  const handleStopCabinAudio = useCallback(() => {
    audioControllerRef.current?.stop();
  }, []);

  const handleVolumeChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    audioControllerRef.current?.setVolume(parseFloat(e.target.value));
  }, []);

  const scrollToJourneyProgress = useCallback((targetProgress: number) => {
    setCardDismissedForStep(null);
    const st = scrollTriggerRef.current;
    if (!st) return;
    const clamped = Math.max(0, Math.min(1, targetProgress));
    const targetY = st.start + (st.end - st.start) * clamped;
    window.scrollTo({
      top: targetY,
      behavior: sceneStateRef.current.reducedMotion ? "auto" : "smooth",
    });
    sceneControllerRef.current?.notifyScrollActivity();
  }, []);

  const handleReplayJourney = useCallback(() => {
    stopCabinVideo();
    audioControllerRef.current?.stop();
    setAudioPanelOpen(false);
    setPosterFocusOpen(false);
    sceneStateRef.current.targetPosterZoom = 0;
    setShowReplayPrompt(false);
    setCardDismissedForStep(null);
    setActiveRouteStep("exterior");
    setActiveHotspotId(null);
    sceneStateRef.current.activeHotspotId = null;
    scrollToJourneyProgress(0.0);
  }, [scrollToJourneyProgress, stopCabinVideo]);

  const handleSelectCampaign = useCallback(
    (nextId: AdCampaignId, replayAfter = false) => {
      const nextCampaign = getAdCampaignById(nextId);
      setActiveCampaignId(nextId);
      sceneStateRef.current.activeCampaignId = nextId;
      setHasSwitchedCampaign(true);

      sceneControllerRef.current?.applyCampaign(nextCampaign, true);
      audioControllerRef.current?.setCampaignAudio(nextCampaign.audio);

      if (activeRouteStep === "video" && !replayAfter) {
        if (isCabinVideoPlaying) {
          void sceneControllerRef.current
            ?.playCabinVideo(nextCampaign.video.src, true)
            .then((ok) => {
              setIsCabinVideoPlaying(Boolean(ok));
              setHasCabinVideoStarted(Boolean(ok));
            });
        } else {
          stopCabinVideo();
        }
      } else {
        stopCabinVideo();
      }

      if (replayAfter) {
        handleReplayJourney();
      } else if (sceneStateRef.current.scrollProgress > 0.06) {
        setShowReplayPrompt(true);
      }
    },
    [activeRouteStep, handleReplayJourney, isCabinVideoPlaying, stopCabinVideo]
  );

  const handleSkipHero = useCallback(() => {
    const nextSection = document.querySelector("#overview-facts, #formats");
    if (nextSection) {
      nextSection.scrollIntoView({
        behavior: sceneStateRef.current.reducedMotion ? "auto" : "smooth",
      });
    }
  }, []);

  const handleSelectHotspot = useCallback(
    (id: HotspotId) => {
      const hs = HOTSPOTS.find((h) => h.id === id);
      if (!hs) return;
      setCardDismissedForStep(null);
      setActiveHotspotId(id);
      sceneStateRef.current.activeHotspotId = id;
      setActiveRouteStep(hs.routeStep);
      if (id === "interior-poster") {
        setPosterFocusOpen(true);
        sceneStateRef.current.targetPosterZoom = 1;
      } else {
        setPosterFocusOpen(false);
        sceneStateRef.current.targetPosterZoom = 0;
      }
      scrollToJourneyProgress(hs.targetProgress);
    },
    [scrollToJourneyProgress]
  );

  const handleSelectRouteStep = useCallback(
    (stepId: RouteStepId) => {
      const step = ROUTE_STEPS.find((s) => s.id === stepId);
      if (!step) return;
      setCardDismissedForStep(null);
      setActiveRouteStep(stepId);
      if (stepId !== "interior") {
        setPosterFocusOpen(false);
        sceneStateRef.current.targetPosterZoom = 0;
      }
      scrollToJourneyProgress(step.targetProgress);
    },
    [scrollToJourneyProgress]
  );

  const handleClosePanel = useCallback(() => {
    if (posterFocusOpen) {
      setPosterFocusOpen(false);
      sceneStateRef.current.targetPosterZoom = 0;
    }
    if (activeHotspotId) {
      setCardDismissedForStep(activeHotspotId);
    }
  }, [activeHotspotId, posterFocusOpen]);

  const handleAnchorClick = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>, targetSelector: string) => {
      const el = document.querySelector(targetSelector);
      if (el) {
        e.preventDefault();
        el.scrollIntoView({ behavior: sceneStateRef.current.reducedMotion ? "auto" : "smooth" });
      }
    },
    []
  );

  useEffect(() => {
    carrierClickRef.current = (hitId: HotspotId) => {
      const hs = HOTSPOTS.find((h) => h.id === hitId);
      if (!hs) return;
      const pNow = sceneStateRef.current.scrollProgress;

      setCardDismissedForStep(null);
      setActiveHotspotId(hs.id);
      sceneStateRef.current.activeHotspotId = hs.id;
      setActiveRouteStep(hs.routeStep);

      if (hitId === "interior-poster") {
        setPosterFocusOpen((prev) => {
          const next = !prev;
          sceneStateRef.current.targetPosterZoom = next ? 1 : 0;
          return next;
        });
      } else if (hitId === "video" && pNow >= 0.6 && pNow < 0.7) {
        handleToggleCabinVideo();
        return;
      } else if (hitId === "audio" && pNow >= 0.7 && pNow < 0.8) {
        handleToggleCabinAudio();
        return;
      }

      scrollToJourneyProgress(hs.targetProgress);
    };
  }, [handleToggleCabinAudio, handleToggleCabinVideo, scrollToJourneyProgress]);

  useEffect(() => {
    const ctrl = new CampaignAudioController((nextState) => {
      setAudioState(nextState);
    });
    ctrl.setCampaignAudio(getAdCampaignById(sceneStateRef.current.activeCampaignId).audio);
    audioControllerRef.current = ctrl;
    return () => {
      ctrl.dispose();
      audioControllerRef.current = null;
    };
  }, []);

  useEffect(() => {
    sceneStateRef.current.isCabinVideoPlaying = isCabinVideoPlaying;
  }, [isCabinVideoPlaying]);

  useEffect(() => {
    let active = true;
    const cached = getCachedCampaignImage(activeCampaign.keyVisual);
    setPosterPreviewUrl(createPosterPreviewDataUrl(activeCampaign, cached));
    if (!cached) {
      void loadCampaignImage(activeCampaign.keyVisual).then((img) => {
        if (!active || !img) return;
        setPosterPreviewUrl(createPosterPreviewDataUrl(activeCampaign, img));
      });
    }
    return () => {
      active = false;
    };
  }, [activeCampaign]);

  useEffect(() => {
    if (activeRouteStep !== "video") {
      stopCabinVideo();
    }
    if (activeRouteStep !== "audio") {
      audioControllerRef.current?.stop();
      setAudioPanelOpen(false);
    }
    if (activeRouteStep !== "interior") {
      setPosterFocusOpen(false);
      sceneStateRef.current.targetPosterZoom = 0;
    }
  }, [activeRouteStep, stopCabinVideo]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && (activeHotspotId || posterFocusOpen)) {
        handleClosePanel();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeHotspotId, handleClosePanel, posterFocusOpen]);

  // Authoritative synchronous ScrollTrigger for the complete 3D scroll journey.
  // Created synchronously before downstream pinned sections (#formats) so GSAP's
  // pin-spacer order and scroll bounds never collide or release prematurely.
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    gsap.registerPlugin(ScrollTrigger);

    let lastViewMode: ViewMode = "exterior";
    let lastRouteStep: RouteStepId = "exterior";
    let lastActiveHotspot: HotspotId | null = null;

    const syncFromScrollTrigger = (self: ScrollTrigger, snapSmoothed = false) => {
      const p = self.progress;
      const stState = sceneStateRef.current;
      stState.scrollProgress = p;
      if (snapSmoothed) {
        stState.smoothedProgress = p;
      }
      stState.isScrollTriggerActive = self.isActive || window.scrollY <= self.start + 2;

      const nextMode = getViewModeForProgress(p);
      if (nextMode !== lastViewMode) {
        lastViewMode = nextMode;
        setViewMode(nextMode);
      }

      const nextStep = getActiveRouteStepForProgress(p);
      if (nextStep !== lastRouteStep) {
        lastRouteStep = nextStep;
        setActiveRouteStep(nextStep);
      }

      const nextHs = getActiveHotspotIdForProgress(p);
      if (nextHs !== lastActiveHotspot) {
        lastActiveHotspot = nextHs;
        stState.activeHotspotId = nextHs;
        setActiveHotspotId(nextHs);
      }

      // If the user begins scrolling before the async 3D engine resolves, still fade Hero copy cleanly
      if (!sceneControllerRef.current && heroCopyRef.current) {
        const t = Math.max(0, Math.min(1, (p - 0.08) / 0.08));
        const smooth = t * t * (3 - 2 * t);
        const copyFade = 1 - smooth;
        heroCopyRef.current.style.opacity = copyFade.toFixed(3);
        heroCopyRef.current.style.transform = `translate3d(0, ${(-smooth * 20).toFixed(1)}px, 0)`;
        heroCopyRef.current.style.pointerEvents = copyFade < 0.25 ? "none" : "auto";
      }

      sceneControllerRef.current?.notifyScrollActivity();
    };

    const st = ScrollTrigger.create({
      trigger: section,
      start: "top top",
      end: () => `+=${Math.round(window.innerHeight * (window.innerWidth <= 980 ? 5.6 : 6.8))}`,
      pin: true,
      pinSpacing: true,
      scrub: 0.55,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      refreshPriority: 10,
      onUpdate: (self) => syncFromScrollTrigger(self),
      onEnter: (self) => syncFromScrollTrigger(self),
      onEnterBack: (self) => syncFromScrollTrigger(self),
      onLeave: (self) => syncFromScrollTrigger(self),
      onLeaveBack: (self) => syncFromScrollTrigger(self),
    });

    scrollTriggerRef.current = st;
    ScrollTrigger.sort();
    ScrollTrigger.refresh();
    syncFromScrollTrigger(st, true);

    return () => {
      st.kill();
      if (scrollTriggerRef.current === st) {
        scrollTriggerRef.current = null;
      }
    };
  }, []);

  // Code-split Three.js + GLTFLoader + MeshoptDecoder into an async chunk after first paint
  useEffect(() => {
    const container = canvasWrapRef.current;
    const section = sectionRef.current;
    if (!container || !section) return;

    let cancelled = false;
    let mountedController: HeroSceneController | null = null;

    void import("@/lib/heroTrainSceneEngine")
      .then(({ mountHeroTrainScene }) => {
        if (cancelled) return;
        const controller = mountHeroTrainScene({
          section,
          container,
          heroCopyEl: heroCopyRef.current,
          hotspotEls: hotspotElsRef.current,
          hotspots: HOTSPOTS,
          sceneState: sceneStateRef.current,
          onLoaded: () => {
            setIsLoaded(true);
            ScrollTrigger.refresh();
          },
          onWebglError: () => setWebglError(true),
          onHoverHotspotChange: (id) => setHoveredHotspotId(id),
          onCarrierClick: (id) => carrierClickRef.current(id),
          onSceneHiddenPause: () => {
            setIsCabinVideoPlaying(false);
            audioControllerRef.current?.pause();
          },
        });
        mountedController = controller;
        sceneControllerRef.current = controller;
        controller?.notifyScrollActivity();
      })
      .catch((err) => {
        console.error("Failed to initialize 3D scene engine:", err);
        if (!cancelled) setWebglError(true);
      });

    return () => {
      cancelled = true;
      if (mountedController) {
        mountedController.dispose();
        mountedController = null;
      }
      sceneControllerRef.current = null;
    };
  }, []);

  const showExteriorDock =
    activeRouteStep === "exterior" &&
    activeHotspotId === "exterior" &&
    cardDismissedForStep !== "exterior";
  const showInteriorDock = activeRouteStep === "interior";
  const showVideoDock = activeRouteStep === "video";
  const showAudioDock = activeRouteStep === "audio";
  const audioProgressPct =
    audioState.duration > 0 ? Math.min(100, (audioState.currentTime / audioState.duration) * 100) : 0;

  return (
    <section
      ref={sectionRef}
      className={`hero3dSection isDaylightSteppe ${isLoaded ? "isLoaded" : "isLoading"} ${
        viewMode === "digital"
          ? "isDigitalView"
          : viewMode === "interior"
          ? "isInteriorView"
          : "isExteriorView"
      }`}
      aria-label="Казахстан в движении — интерактивный 3D-обзор рекламных возможностей"
    >
      {/* WebGL 3D Stage */}
      <div className="hero3dStage" aria-hidden="true">
        {!webglError ? (
          <div ref={canvasWrapRef} className="hero3dCanvasWrap" />
        ) : (
          <div className="hero3dFallback">
            <img
              src="/images/hero-block-img.webp"
              alt="Пассажирский поезд на маршруте в Казахстане"
              className="hero3dFallbackImg"
            />
          </div>
        )}
        <div className="hero3dVignette" />
      </div>

      {/* Interactive 3D Projected Hotspots Overlay */}
      <div
        className="hero3dHotspotsLayer isVisible"
        aria-label="Интерактивные рекламные зоны поезда"
      >
        {HOTSPOTS.map((hs, index) => {
          const isSelected = activeHotspotId === hs.id || hoveredHotspotId === hs.id;
          return (
            <button
              key={hs.id}
              ref={(el) => {
                hotspotElsRef.current[hs.id] = el;
              }}
              type="button"
              className={`hero3dHotspot ${isSelected ? "isActive" : ""} ${
                webglError ? `fallbackPos-${index % 3}` : ""
              }`}
              onClick={() => {
                if (hs.id === "interior-poster") {
                  setPosterFocusOpen(true);
                  sceneStateRef.current.targetPosterZoom = 1;
                } else if (hs.id === "video") {
                  handleToggleCabinVideo();
                } else if (hs.id === "audio") {
                  handleToggleCabinAudio();
                } else {
                  handleSelectHotspot(hs.id);
                }
              }}
              onMouseEnter={() => {
                setHoveredHotspotId(hs.id);
                sceneStateRef.current.hoveredHotspotId = hs.id;
              }}
              onMouseLeave={() => {
                setHoveredHotspotId(null);
                sceneStateRef.current.hoveredHotspotId = null;
              }}
              aria-label={`Рекламный формат: ${hs.shortLabel}`}
            >
              <span className="hero3dHotspotTag">{hs.shortLabel}</span>
            </button>
          );
        })}
      </div>

      {/* Main Content Container */}
      <div className="container hero3dContainer">
        {/* Top Bar Inside Hero */}
        <div className="hero3dTopControls">
          <div
            className={`hero3dInteriorBar ${
              viewMode === "interior" || viewMode === "digital" ? "isVisible" : ""
            }`}
          >
            <button type="button" className="hero3dBackBtn" onClick={handleReplayJourney}>
              К обзору поезда
            </button>
            <div
              className="hero3dInteriorSubNav"
              role="group"
              aria-label="Рекламные форматы в салоне и digital"
            >
              {HOTSPOTS.filter((h) => h.scene !== "exterior").map((h) => (
                <button
                  key={h.id}
                  type="button"
                  className={`hero3dInteriorChip ${activeHotspotId === h.id ? "isActive" : ""}`}
                  onClick={() => handleSelectHotspot(h.id)}
                >
                  {h.shortLabel}
                </button>
              ))}
            </div>
          </div>

          <div className="hero3dTopRightActions">
            <CampaignSelectorMenu
              activeCampaignId={activeCampaignId}
              onSelectCampaign={(id) => handleSelectCampaign(id, true)}
              onReplayJourney={handleReplayJourney}
              showReplayAction={hasSwitchedCampaign || viewMode !== "exterior"}
              align="right"
              direction="down"
            />

            {(showReplayPrompt || viewMode === "digital") && (
              <button type="button" className="hero3dReplayPillBtn" onClick={handleReplayJourney}>
                Посмотреть заново
              </button>
            )}

            <button
              type="button"
              className="hero3dSkipBtn"
              onClick={handleSkipHero}
              aria-label="Пропустить 3D-обзор и перейти к разделам сайта"
            >
              К разделам сайта
            </button>
          </div>
        </div>

        {/* Main Hero Typography (Immediate T=0 LCP Render) */}
        <div ref={heroCopyRef} className="hero3dCopy">
          <h1 className="hero3dTitle">Разместите рекламу в поездах Казахстана</h1>
          <p className="hero3dDescription">
            Вашу рекламу увидят пассажиры в вагонах, на поездах и в электронных билетах. Подберём
            подходящий формат под ваш бюджет.
          </p>
          <div className="hero3dActions">
            <a
              className="hero3dBtnPrimary"
              href="#contact"
              onClick={(e) => handleAnchorClick(e, "#contact")}
            >
              Получить медиаплан
            </a>
            <a
              className="hero3dBtnSecondary"
              href="#formats"
              onClick={(e) => handleAnchorClick(e, "#formats")}
            >
              Посмотреть форматы
            </a>
          </div>
        </div>

        {/* Dedicated Digital Presentation Stage (Stages 06 & 07) */}
        <div
          className={`hero3dDigitalStage ${activeDigitalFormat ? "isOpen" : ""}`}
          aria-hidden={!activeDigitalFormat}
        >
          {activeDigitalFormat && (
            <div className="hero3dDigitalShowcase">
              <div className="hero3dDigitalCopy">
                <div className="hero3dDigitalTopRow">
                  <div className="hero3dDigitalSwitcher" role="group" aria-label="Digital-носители">
                    <button
                      type="button"
                      className={`hero3dDigitalTab ${
                        activeDigitalFormat.id === "eticket" ? "isActive" : ""
                      }`}
                      onClick={() => handleSelectHotspot("eticket")}
                    >
                      06 · Электронный билет
                    </button>
                    <button
                      type="button"
                      className={`hero3dDigitalTab ${
                        activeDigitalFormat.id === "webapp" ? "isActive" : ""
                      }`}
                      onClick={() => handleSelectHotspot("webapp")}
                    >
                      07 · Сайт и приложение
                    </button>
                  </div>
                </div>

                <h2 className="hero3dDigitalTitle">{activeDigitalFormat.title}</h2>
                <p className="hero3dDigitalDesc">{activeDigitalFormat.description}</p>

                <div className="hero3dDigitalHighlightNote">
                  {activeDigitalFormat.id === "eticket" ? (
                    <>
                      <strong>Рекламный блок в электронном билете</strong>
                      <span>
                        160 000–250 000 электронных билетов ежемесячно. Контакт с брендом при
                        покупке, сохранении и проверке билета при посадке.
                      </span>
                    </>
                  ) : (
                    <>
                      <strong>Интеграции на bilet.railways.kz и в приложении</strong>
                      <span>
                        Присутствие бренда на этапе поиска маршрута, выбора вагона и оформления
                        поездки на сайте и в мобильном приложении.
                      </span>
                    </>
                  )}
                </div>

                <div className="hero3dDigitalActions">
                  <button
                    type="button"
                    className="hero3dDigitalReplayBtn"
                    onClick={handleReplayJourney}
                  >
                    Посмотреть заново
                  </button>
                  <a
                    href="#contact"
                    className="hero3dFormatCta"
                    onClick={(e) => {
                      window.dispatchEvent(
                        new CustomEvent("promotion:select-format", {
                          detail: { title: activeDigitalFormat.title },
                        })
                      );
                      handleAnchorClick(e, "#contact");
                    }}
                  >
                    Получить медиаплан
                  </a>
                </div>
              </div>

              <div className="hero3dDigitalDeviceCol">
                {activeDigitalFormat.id === "eticket" ? (
                  <div className="hero3dPhoneMockup">
                    <div className="hero3dPhoneNotch" aria-hidden="true" />
                    <div className="hero3dPhoneScreen">
                      <img
                        src={activeDigitalFormat.image}
                        alt={activeDigitalFormat.title}
                        loading="eager"
                      />
                      <span className="hero3dAdCalloutTag">Рекламный блок в билете</span>
                    </div>
                  </div>
                ) : (
                  <div className="hero3dBrowserMockup">
                    <div className="hero3dBrowserTopBar" aria-hidden="true">
                      <span className="hero3dBrowserDots">
                        <i />
                        <i />
                        <i />
                      </span>
                      <span className="hero3dBrowserUrl">bilet.railways.kz</span>
                    </div>
                    <div className="hero3dBrowserScreen">
                      <img
                        src={activeDigitalFormat.image}
                        alt={activeDigitalFormat.title}
                        loading="eager"
                      />
                      <span className="hero3dAdCalloutTag">Интеграция на сайте и в приложении</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* STAGE 01 EXTERIOR DOCK */}
        {showExteriorDock && (
          <div className="hero3dStageDock isExteriorDock" role="region" aria-label="Оформление кузова">
            <div className="hero3dStageDockInfo">
              <span className="hero3dStageKicker">
                01 · Экстерьер вагона · Демонстрационная рекламная кампания
              </span>
              <strong className="hero3dStageTitle">
                {activeCampaign.shortName} · {activeCampaign.category}
              </strong>
              <span className="hero3dStageMeta">{activeCampaign.slogan}</span>
            </div>
            <div className="hero3dStageDockControls">
              <CampaignSelectorMenu
                activeCampaignId={activeCampaignId}
                onSelectCampaign={(id) => handleSelectCampaign(id, true)}
                onReplayJourney={handleReplayJourney}
                showReplayAction
                align="right"
                direction="up"
                variant="dark"
              />
              {hasSwitchedCampaign && (
                <button type="button" className="hero3dDockGhostBtn" onClick={handleReplayJourney}>
                  Посмотреть заново
                </button>
              )}
            </div>
          </div>
        )}

        {/* STAGE 03 INTERIOR POSTERS DOCK */}
        {showInteriorDock && (
          <div
            className={`hero3dStageDock isInteriorDock ${posterFocusOpen ? "isExpanded" : ""}`}
            role="region"
            aria-label="Интерьерные постеры в салоне"
          >
            {posterFocusOpen && posterPreviewUrl && (
              <div className="hero3dPosterThumbWrap">
                <img
                  src={posterPreviewUrl}
                  alt={`Постер кампании «${activeCampaign.shortName}»`}
                  className="hero3dPosterThumb"
                />
              </div>
            )}
            <div className="hero3dStageDockInfo">
              <span className="hero3dStageKicker">
                03 · Интерьерный постер · Демонстрационная рекламная кампания
              </span>
              <strong className="hero3dStageTitle">
                {activeCampaign.shortName} · {activeCampaign.interior.wallMain.headline}
              </strong>
              <span className="hero3dStageMeta">
                {posterFocusOpen
                  ? activeCampaign.interior.wallMain.subline
                  : "Нажмите на постер на стене вагона, чтобы приблизить поверхность"}
              </span>
            </div>
            <div className="hero3dStageDockControls">
              <button
                type="button"
                className="hero3dDockPrimaryBtn"
                onClick={() => {
                  setPosterFocusOpen((prev) => {
                    const next = !prev;
                    sceneStateRef.current.targetPosterZoom = next ? 1 : 0;
                    return next;
                  });
                }}
              >
                {posterFocusOpen ? "Отдалить" : "Приблизить постер"}
              </button>
              <CampaignSelectorMenu
                activeCampaignId={activeCampaignId}
                onSelectCampaign={(id) => handleSelectCampaign(id, false)}
                onReplayJourney={handleReplayJourney}
                showReplayAction
                align="right"
                direction="up"
                variant="dark"
                compact
              />
            </div>
          </div>
        )}

        {/* STAGE 04 VIDEO MONITOR DOCK */}
        {showVideoDock && (
          <div
            className="hero3dStageDock isVideoDock"
            role="region"
            aria-label="Управление видеоэфиром на 3D-мониторе"
          >
            <div className="hero3dStageDockInfo">
              <span className="hero3dStageKicker">
                04 · Внутренний 3D-экран · Без звука · Демонстрационная рекламная кампания
              </span>
              <strong className="hero3dStageTitle">
                {activeCampaign.shortName} · {activeCampaign.video.headline}
              </strong>
              <span className="hero3dStageMeta">{activeCampaign.video.subline}</span>
            </div>
            <div className="hero3dStageDockControls">
              <button type="button" className="hero3dDockPrimaryBtn" onClick={handleToggleCabinVideo}>
                {isCabinVideoPlaying ? "Пауза" : "Воспроизвести"}
              </button>
              {hasCabinVideoStarted && (
                <button type="button" className="hero3dDockGhostBtn" onClick={handleReplayCabinVideo}>
                  Повторить
                </button>
              )}
              <CampaignSelectorMenu
                activeCampaignId={activeCampaignId}
                onSelectCampaign={(id) => handleSelectCampaign(id, false)}
                onReplayJourney={handleReplayJourney}
                showReplayAction
                align="right"
                direction="up"
                variant="dark"
                compact
              />
            </div>
          </div>
        )}

        {/* STAGE 05 AUDIO SPEAKER DOCK */}
        {showAudioDock && (
          <div
            className={`hero3dStageDock isAudioDock ${audioPanelOpen ? "isExpanded" : ""}`}
            role="region"
            aria-label="Аудиореклама через потолочный динамик"
          >
            <div className="hero3dStageDockInfo">
              <span className="hero3dStageKicker">
                05 · Потолочный динамик салона · Демонстрационная рекламная кампания
              </span>
              <strong className="hero3dStageTitle">{activeCampaign.audio.title}</strong>
              {!audioPanelOpen ? (
                <span className="hero3dStageMeta">
                  Синтезированный аудиоролик (RU) · нажмите, чтобы прослушать объявление в вагоне.
                </span>
              ) : (
                <div className="hero3dAudioInlineDetail">
                  <p className="hero3dAudioScript">{activeCampaign.audio.scriptPreview}</p>
                  <div className="hero3dAudioProgressRow">
                    <div className="hero3dAudioProgressTrack" aria-hidden="true">
                      <div
                        className="hero3dAudioProgressFill"
                        style={{ width: `${audioProgressPct}%` }}
                      />
                    </div>
                    <span className="hero3dAudioTime">
                      {formatTimeMmSs(audioState.currentTime)} /{" "}
                      {formatTimeMmSs(audioState.duration)}
                    </span>
                  </div>
                  <span className="hero3dAudioDemoNote">{activeCampaign.audio.statusNote}</span>
                </div>
              )}
            </div>

            <div className="hero3dStageDockControls isAudioControls">
              <button type="button" className="hero3dDockPrimaryBtn" onClick={handleToggleCabinAudio}>
                {audioState.isPlaying
                  ? "Пауза"
                  : audioPanelOpen
                  ? "Воспроизвести"
                  : "Послушать рекламу"}
              </button>

              {audioPanelOpen && (
                <>
                  <button type="button" className="hero3dDockGhostBtn" onClick={handleStopCabinAudio}>
                    Стоп
                  </button>
                  <label className="hero3dAudioVolume">
                    <span className="srOnly">Громкость аудиорекламы</span>
                    <span className="hero3dAudioVolLabel" aria-hidden="true">
                      Громкость
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={audioState.volume}
                      onChange={handleVolumeChange}
                      aria-label="Громкость аудиорекламы"
                    />
                  </label>
                </>
              )}

              <CampaignSelectorMenu
                activeCampaignId={activeCampaignId}
                onSelectCampaign={(id) => handleSelectCampaign(id, false)}
                onReplayJourney={handleReplayJourney}
                showReplayAction
                align="right"
                direction="up"
                variant="dark"
                compact
              />
            </div>
          </div>
        )}

        {/* Bottom 7-Chapter Editorial Route Navigation (01 .. 07) */}
        <nav className="hero3dRouteNav" aria-label="Этапы 3D-путешествия по поезду">
          {ROUTE_STEPS.map((step) => {
            const isActive = activeRouteStep === step.id;
            return (
              <button
                key={step.id}
                type="button"
                className={`hero3dRouteItem ${isActive ? "isActive" : ""}`}
                onClick={() => handleSelectRouteStep(step.id)}
                aria-current={isActive ? "step" : undefined}
              >
                <span className="hero3dRouteNum">{step.number}</span>
                <span className="hero3dRouteLabel">{step.label}</span>
                <span className="hero3dRouteLine" aria-hidden="true" />
              </button>
            );
          })}
        </nav>
      </div>
    </section>
  );
}
