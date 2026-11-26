export type AdCampaignId = "finance" | "tourism" | "cosmetics" | "tech" | "coffee";

export interface AdCampaignPalette {
  /** Primary brand surface or hero accent */
  primary: string;
  /** Secondary crisp light or dark background */
  surface: string;
  /** Main typography ink color on surface */
  ink: string;
  /** Secondary/muted ink on surface */
  mutedInk: string;
  /** Text color when placed over primary */
  onPrimary: string;
  /** Accent trim used for exterior nose/skirt/roof stripes & badges */
  accent: string;
  /** Dark contrast anchor */
  deep: string;
  /** Soft secondary card fill */
  tint: string;
}

export interface AdCampaignExteriorConfig {
  brandName: string;
  headline: string;
  subline: string;
  metricBadge: string;
  pattern: "swiss-diagonal" | "mountain-horizon" | "botanical-silk" | "tech-grid" | "roast-ribbon";
}

export interface AdCampaignInteriorPosterConfig {
  wallMain: {
    kicker: string;
    headline: string;
    subline: string;
    metric: string;
    metricLabel: string;
    footer: string;
  };
  coveStrip: {
    badge: string;
    headline: string;
    cta: string;
  };
  wallRight: {
    kicker: string;
    headline: string;
    subline: string;
    footer: string;
  };
}

export interface AdCampaignVideoConfig {
  /** Real 7-second silent 16:9 MP4 motion-graphics reel rendered with AI campaign photography */
  src: string;
  isDemo: boolean;
  durationLabel: string;
  headline: string;
  subline: string;
  badge: string;
}

export interface AdCampaignAudioConfig {
  /** Real synthesized Russian TTS MP3 spot (7.9–8.5s) */
  src: string;
  isDemo: boolean;
  durationSec: number;
  title: string;
  scriptPreview: string;
  statusNote: string;
}

export interface AdCampaignDigitalConfig {
  eticket: {
    kicker: string;
    headline: string;
    offer: string;
    ctaLabel: string;
    promoCode: string;
  };
  webapp: {
    kicker: string;
    bannerTitle: string;
    bannerDesc: string;
    ctaLabel: string;
    stripText: string;
    mobileBannerTitle: string;
    mobileBannerSub: string;
  };
}

export interface AdCampaignConfig {
  id: AdCampaignId;
  shortName: string;
  category: string;
  brandName: string;
  brandNameRu: string;
  slogan: string;
  summary: string;
  /** AI-generated original 16:9 key visual photograph (zero third-party logos) */
  keyVisual: string;
  /** Original custom SVG brand mark */
  logoSvg: string;
  palette: AdCampaignPalette;
  exterior: AdCampaignExteriorConfig;
  interior: AdCampaignInteriorPosterConfig;
  video: AdCampaignVideoConfig;
  audio: AdCampaignAudioConfig;
  digital: AdCampaignDigitalConfig;
}

export const DEFAULT_AD_CAMPAIGN_ID: AdCampaignId = "finance";

/**
 * Five completely fictional, AI-generated demonstration advertising campaigns.
 * None of these brands represent real clients of Promotion Railways.
 */
export const AD_CAMPAIGNS: AdCampaignConfig[] = [
  {
    id: "finance",
    shortName: "Sarmen Pay",
    category: "Финансовый сервис",
    brandName: "SARMEN PAY",
    brandNameRu: "Сармен Пэй",
    slogan: "Свобода расчётов на каждом километре",
    summary: "Финансовый сервис · рубиновый, слоновая кость и швейцарская типографика.",
    keyVisual: "/campaigns/finance-key.webp",
    logoSvg: "/campaigns/logos/sarmen-pay.svg",
    palette: {
      primary: "#B81D2B",
      surface: "#F7F6F2",
      ink: "#161B21",
      mutedInk: "#59626B",
      onPrimary: "#FFFFFF",
      accent: "#D62839",
      deep: "#161B21",
      tint: "#F2E5E7",
    },
    exterior: {
      brandName: "SARMEN PAY",
      headline: "СВОБОДА РАСЧЁТОВ В ПУТИ",
      subline: "ПЕРЕВОДЫ 0% · КЕШБЭК 5% НА Ж/Д БИЛЕТЫ",
      metricBadge: "0%",
      pattern: "swiss-diagonal",
    },
    interior: {
      wallMain: {
        kicker: "SARMEN PAY · КАРТА ПУТЕШЕСТВЕННИКА",
        headline: "Свобода расчётов на каждом километре",
        subline: "Мгновенные переводы без комиссии и кешбэк 5% за покупку железнодорожных билетов",
        metric: "5%",
        metricLabel: "кешбэк на Ж/Д билеты",
        footer: "Демонстрационная рекламная кампания",
      },
      coveStrip: {
        badge: "SARMEN PAY",
        headline: "Переводы 0% · Кешбэк 5% на билеты по Казахстану",
        cta: "Карта онлайн за 2 минуты",
      },
      wallRight: {
        kicker: "ФИНАНСОВЫЙ СЕРВИС",
        headline: "Оплата без границ в каждом городе маршрута",
        subline: "Бесконтактная металлическая карта и поддержка 24/7 в приложении",
        footer: "Демонстрационная рекламная кампания",
      },
    },
    video: {
      src: "/media/campaigns/finance-demo.mp4",
      isDemo: true,
      durationLabel: "0:07",
      headline: "Свобода расчётов на каждом километре",
      subline: "Переводы 0% · Кешбэк 5% на Ж/Д билеты",
      badge: "SARMEN PAY · ДЕМО",
    },
    audio: {
      src: "/media/campaigns/finance-audio.mp3",
      isDemo: true,
      durationSec: 8,
      title: "Sarmen Pay — аудиообъявление",
      scriptPreview:
        "«Сармен Пэй — свобода расчётов в пути. Переводы без комиссии и кешбэк пять процентов за билеты.»",
      statusNote: "Демонстрационная рекламная кампания · синтезированная озвучка (RU)",
    },
    digital: {
      eticket: {
        kicker: "SARMEN PAY · ФИНАНСОВЫЙ СЕРВИС",
        headline: "Кешбэк 5% на следующую поездку",
        offer: "Оформите карту Sarmen Pay онлайн и возвращайте часть стоимости каждого билета.",
        ctaLabel: "Узнать условия",
        promoCode: "SARMEN5",
      },
      webapp: {
        kicker: "SARMEN PAY · ДЕМОНСТРАЦИОННАЯ КАМПАНИЯ",
        bannerTitle: "Переводы 0% и кешбэк 5% за билеты онлайн",
        bannerDesc: "Оплачивайте маршруты картой Sarmen Pay без скрытых комиссий.",
        ctaLabel: "Открыть карту",
        stripText: "SARMEN PAY · Свобода расчётов в пути · Кешбэк 5% на Ж/Д билеты",
        mobileBannerTitle: "Sarmen Pay · 5% кешбэк",
        mobileBannerSub: "Переводы 0% в приложении",
      },
    },
  },
  {
    id: "tourism",
    shortName: "Stepra",
    category: "Туристическая компания",
    brandName: "STEPRA",
    brandNameRu: "Степра",
    slogan: "Маршруты, в которые хочется вернуться",
    summary: "Туристическая компания · хвойный изумруд, тёплый известняк и альпийские пейзажи.",
    keyVisual: "/campaigns/tourism-key.webp",
    logoSvg: "/campaigns/logos/stepra.svg",
    palette: {
      primary: "#1D4B3A",
      surface: "#F2EFE7",
      ink: "#14261E",
      mutedInk: "#4E6359",
      onPrimary: "#F5F3EC",
      accent: "#C6B083",
      deep: "#153428",
      tint: "#E3EBE5",
    },
    exterior: {
      brandName: "STEPRA",
      headline: "МАРШРУТЫ, В КОТОРЫЕ ХОЧЕТСЯ ВЕРНУТЬСЯ",
      subline: "ГОРНЫЕ ОЗЁРА · ЗАПОВЕДНИКИ · АВТОРСКИЕ ТУРЫ ПОЕЗДОМ",
      metricBadge: "14",
      pattern: "mountain-horizon",
    },
    interior: {
      wallMain: {
        kicker: "STEPRA · АВТОРСКИЙ ТУРИЗМ",
        headline: "Маршруты, в которые хочется вернуться",
        subline: "Горные озёра, национальные парки и продуманные уикенд-туры с отправлением поездом",
        metric: "14",
        metricLabel: "природных направлений",
        footer: "Демонстрационная рекламная кампания",
      },
      coveStrip: {
        badge: "STEPRA",
        headline: "Горные озёра и заповедники Казахстана — путешествуйте поездом",
        cta: "Выбрать направление",
      },
      wallRight: {
        kicker: "ТУРИСТИЧЕСКАЯ КОМПАНИЯ",
        headline: "Откройте тишину горных озёр и просторы степи",
        subline: "Готовые программы выходного дня с трансфером от вокзала и гидом",
        footer: "Демонстрационная рекламная кампания",
      },
    },
    video: {
      src: "/media/campaigns/tourism-demo.mp4",
      isDemo: true,
      durationLabel: "0:07",
      headline: "Маршруты, в которые хочется вернуться",
      subline: "Горные озёра и заповедники Казахстана поездом",
      badge: "STEPRA · ДЕМО",
    },
    audio: {
      src: "/media/campaigns/tourism-audio.mp3",
      isDemo: true,
      durationSec: 8,
      title: "Stepra — аудиообъявление",
      scriptPreview:
        "«Степра — маршруты, в которые хочется вернуться. Горные озёра и авторские туры по Казахстану поездом.»",
      statusNote: "Демонстрационная рекламная кампания · синтезированная озвучка (RU)",
    },
    digital: {
      eticket: {
        kicker: "STEPRA · ТУРИСТИЧЕСКАЯ КОМПАНИЯ",
        headline: "Путеводитель по остановкам маршрута",
        offer: "Подборка природных заповедников, эко-отелей и экскурсий рядом со станцией прибытия.",
        ctaLabel: "Смотреть маршруты",
        promoCode: "STEPRA14",
      },
      webapp: {
        kicker: "STEPRA · ДЕМОНСТРАЦИОННАЯ КАМПАНИЯ",
        bannerTitle: "14 природных туров поездом по стране",
        bannerDesc: "Удобные программы на выходные: билеты, трансфер и проверенные маршруты.",
        ctaLabel: "Подобрать тур",
        stripText: "STEPRA · Маршруты, в которые хочется вернуться · 14 направлений",
        mobileBannerTitle: "Stepra · Туры поездом",
        mobileBannerSub: "14 природных маршрутов",
      },
    },
  },
  {
    id: "cosmetics",
    shortName: "Velarin",
    category: "Косметический бренд",
    brandName: "VELARIN",
    brandNameRu: "Веларин",
    slogan: "Чистый ритуал заботы в любой дороге",
    summary: "Косметический бренд · тёплая терракота, жемчужный и ботанические формулы.",
    keyVisual: "/campaigns/cosmetics-key.webp",
    logoSvg: "/campaigns/logos/velarin.svg",
    palette: {
      primary: "#9B564D",
      surface: "#F7F1EB",
      ink: "#2A1E21",
      mutedInk: "#6F5954",
      onPrimary: "#FCF8F4",
      accent: "#C68373",
      deep: "#2A1E21",
      tint: "#EDE1D9",
    },
    exterior: {
      brandName: "VELARIN",
      headline: "ЧИСТЫЙ РИТУАЛ ЗАБОТЫ В ДОРОГЕ",
      subline: "БОТАНИЧЕСКИЕ СЫВОРОТКИ · ДОРОЖНЫЙ УХОД ЗА КОЖЕЙ",
      metricBadge: "98%",
      pattern: "botanical-silk",
    },
    interior: {
      wallMain: {
        kicker: "VELARIN · БОТАНИЧЕСКИЙ УХОД",
        headline: "Чистый ритуал заботы в любой дороге",
        subline: "Увлажняющие сыворотки и невесомые кремы, созданные для комфорта кожи в путешествиях",
        metric: "98%",
        metricLabel: "ингредиентов природного происхождения",
        footer: "Демонстрационная рекламная кампания",
      },
      coveStrip: {
        badge: "VELARIN",
        headline: "Бережное увлажнение и дорожные мини-наборы для комфорта в пути",
        cta: "Открыть коллекцию",
      },
      wallRight: {
        kicker: "КОСМЕТИЧЕСКИЙ БРЕНД",
        headline: "Свежесть и баланс с первой минуты утра",
        subline: "Минималистичные формулы без отдушек в удобном travel-формате",
        footer: "Демонстрационная рекламная кампания",
      },
    },
    video: {
      src: "/media/campaigns/cosmetics-demo.mp4",
      isDemo: true,
      durationLabel: "0:07",
      headline: "Чистый ритуал заботы в любой дороге",
      subline: "Увлажняющие сыворотки и дорожный уход",
      badge: "VELARIN · ДЕМО",
    },
    audio: {
      src: "/media/campaigns/cosmetics-audio.mp3",
      isDemo: true,
      durationSec: 8,
      title: "Velarin — аудиообъявление",
      scriptPreview:
        "«Веларин — чистый ритуал заботы в любой дороге. Лёгкое увлажнение и бережные формулы для кожи в пути.»",
      statusNote: "Демонстрационная рекламная кампания · синтезированная озвучка (RU)",
    },
    digital: {
      eticket: {
        kicker: "VELARIN · КОСМЕТИЧЕСКИЙ БРЕНД",
        headline: "Дорожный набор ухода в подарок к заказу",
        offer: "Соберите персональный travel-сет увлажнения Velarin перед отправлением.",
        ctaLabel: "Выбрать уход",
        promoCode: "VELARIN",
      },
      webapp: {
        kicker: "VELARIN · ДЕМОНСТРАЦИОННАЯ КАМПАНИЯ",
        bannerTitle: "Velarin Travel Set — мягкий уход в дороге",
        bannerDesc: "Увлажняющая сыворотка и восстанавливающий крем в компактных флаконах.",
        ctaLabel: "К коллекции",
        stripText: "VELARIN · Чистый ритуал заботы в любой дороге · Travel-коллекция",
        mobileBannerTitle: "Velarin · Travel-уход",
        mobileBannerSub: "Ботанические сыворотки",
      },
    },
  },
  {
    id: "tech",
    shortName: "Zirvion",
    category: "Технологическая компания",
    brandName: "ZIRVION",
    brandNameRu: "Зирвион",
    slogan: "Облачная скорость для бизнеса в движении",
    summary: "Технологическая компания · глубокий графит, кобальт и инженерная архитектура.",
    keyVisual: "/campaigns/tech-key.webp",
    logoSvg: "/campaigns/logos/zirvion.svg",
    palette: {
      primary: "#1F5FE8",
      surface: "#141C26",
      ink: "#F0F5FA",
      mutedInk: "#9FB2C7",
      onPrimary: "#FFFFFF",
      accent: "#5EA8FF",
      deep: "#0E141B",
      tint: "#1F2B3A",
    },
    exterior: {
      brandName: "ZIRVION",
      headline: "ОБЛАЧНАЯ СКОРОСТЬ ДЛЯ БИЗНЕСА",
      subline: "DATA CENTER TIER III · АНАЛИТИКА · SLA 99.98%",
      metricBadge: "99.9%",
      pattern: "tech-grid",
    },
    interior: {
      wallMain: {
        kicker: "ZIRVION · ОБЛАЧНАЯ ПЛАТФОРМА",
        headline: "Облачная скорость для бизнеса в движении",
        subline: "Отказоустойчивые серверы и корпоративная аналитика в локальных дата-центрах",
        metric: "99.98%",
        metricLabel: "гарантированный уровень SLA",
        footer: "Демонстрационная рекламная кампания",
      },
      coveStrip: {
        badge: "ZIRVION",
        headline: "Локальные облачные серверы Tier III и защита корпоративных данных",
        cta: "Тестовый доступ 30 дней",
      },
      wallRight: {
        kicker: "ТЕХНОЛОГИЧЕСКАЯ КОМПАНИЯ",
        headline: "Надёжная инфраструктура без простоев",
        subline: "Масштабирование вычислений и круглосуточный мониторинг инженеров",
        footer: "Демонстрационная рекламная кампания",
      },
    },
    video: {
      src: "/media/campaigns/tech-demo.mp4",
      isDemo: true,
      durationLabel: "0:07",
      headline: "Облачная скорость для бизнеса в движении",
      subline: "Локальные дата-центры · SLA 99.98%",
      badge: "ZIRVION · ДЕМО",
    },
    audio: {
      src: "/media/campaigns/tech-audio.mp3",
      isDemo: true,
      durationSec: 8,
      title: "Zirvion — аудиообъявление",
      scriptPreview:
        "«Зирвион — облачная скорость для бизнеса в движении. Надёжные серверы и аналитика по всей стране.»",
      statusNote: "Демонстрационная рекламная кампания · синтезированная озвучка (RU)",
    },
    digital: {
      eticket: {
        kicker: "ZIRVION · ТЕХНОЛОГИЧЕСКАЯ КОМПАНИЯ",
        headline: "30 дней облачного кластера для команды",
        offer: "Разверните корпоративные сервисы в локальном дата-центре Tier III за 15 минут.",
        ctaLabel: "Запросить тест",
        promoCode: "ZIRVION30",
      },
      webapp: {
        kicker: "ZIRVION · ДЕМОНСТРАЦИОННАЯ КАМПАНИЯ",
        bannerTitle: "Zirvion Cloud — инфраструктура Tier III",
        bannerDesc: "Высоконагруженные серверы, резервирование и аналитика для компаний.",
        ctaLabel: "Запустить кластер",
        stripText: "ZIRVION · Облачная скорость для бизнеса в движении · SLA 99.98%",
        mobileBannerTitle: "Zirvion Cloud · Tier III",
        mobileBannerSub: "30 дней тестового кластера",
      },
    },
  },
  {
    id: "coffee",
    shortName: "Brumela",
    category: "Кофе и напитки",
    brandName: "BRUMELA",
    brandNameRu: "Брумела",
    slogan: "Тёплый аромат свежего обжига в пути",
    summary: "Бренд кофе и напитков · тёмный эспрессо, карамельная медь и кремовый овёс.",
    keyVisual: "/campaigns/coffee-key.webp",
    logoSvg: "/campaigns/logos/brumela.svg",
    palette: {
      primary: "#B95A2B",
      surface: "#F9F2E8",
      ink: "#2B1B14",
      mutedInk: "#6F5343",
      onPrimary: "#FFFBF5",
      accent: "#DF963C",
      deep: "#2B1B14",
      tint: "#EFE2D1",
    },
    exterior: {
      brandName: "BRUMELA",
      headline: "АРОМАТ СВЕЖЕГО ОБЖИГА В ПУТИ",
      subline: "100% АРАБИКА · ЭСПРЕССО · ХОЛОДНЫЙ БРЮ",
      metricBadge: "100%",
      pattern: "roast-ribbon",
    },
    interior: {
      wallMain: {
        kicker: "BRUMELA · ОБЖАРОЧНАЯ КОФЕЙНЯ",
        headline: "Тёплый аромат свежего обжига в пути",
        subline: "Отборные зёрна 100% арабики, нежный латте и освежающий холодный брю в дорогу",
        metric: "100%",
        metricLabel: "отборная арабика свежего обжига",
        footer: "Демонстрационная рекламная кампания",
      },
      coveStrip: {
        badge: "BRUMELA",
        headline: "Свежеобжаренный кофе, авторский латте и холодный брю к отправлению поезда",
        cta: "Кофе с собой со скидкой 15%",
      },
      wallRight: {
        kicker: "КОФЕ И НАПИТКИ",
        headline: "Начните путешествие с чашки идеального кофе",
        subline: "Уютные кофейные корнеры и наборы дрип-пакетов для поездок",
        footer: "Демонстрационная рекламная кампания",
      },
    },
    video: {
      src: "/media/campaigns/coffee-demo.mp4",
      isDemo: true,
      durationLabel: "0:07",
      headline: "Тёплый аромат свежего обжига в пути",
      subline: "Отборный эспрессо, латте и холодный брю",
      badge: "BRUMELA · ДЕМО",
    },
    audio: {
      src: "/media/campaigns/coffee-audio.mp3",
      isDemo: true,
      durationSec: 8,
      title: "Brumela — аудиообъявление",
      scriptPreview:
        "«Брумела — тёплый аромат свежего обжига в пути. Отборный эспрессо и прохладные кофейные напитки.»",
      statusNote: "Демонстрационная рекламная кампания · синтезированная озвучка (RU)",
    },
    digital: {
      eticket: {
        kicker: "BRUMELA · КОФЕ И НАПИТКИ",
        headline: "Скидка 15% на кофе перед посадкой",
        offer: "Покажите электронный билет в кофейне Brumela или закажите дрип-набор в дорогу.",
        ctaLabel: "Получить скидку",
        promoCode: "BRUMELA15",
      },
      webapp: {
        kicker: "BRUMELA · ДЕМОНСТРАЦИОННАЯ КАМПАНИЯ",
        bannerTitle: "Brumela Coffee — тёплый спутник поездки",
        bannerDesc: "Зёрна свежего обжига, холодный брю и дорожные дрип-наборы для пассажиров.",
        ctaLabel: "Смотреть меню",
        stripText: "BRUMELA · Тёплый аромат свежего обжига в пути · Скидка 15% по билету",
        mobileBannerTitle: "Brumela · Кофе в путь",
        mobileBannerSub: "-15% по билету на поезд",
      },
    },
  },
];

export function getAdCampaignById(id: AdCampaignId): AdCampaignConfig {
  return AD_CAMPAIGNS.find((c) => c.id === id) ?? AD_CAMPAIGNS[0];
}
