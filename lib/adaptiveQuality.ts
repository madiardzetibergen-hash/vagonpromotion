export type QualityTier = "high" | "medium" | "low";

export interface QualityProfile {
  tier: QualityTier;
  maxDpr: number;
  shadowsEnabled: boolean;
  shadowMapSize: number;
  grassVisible: boolean;
  exteriorAtlasSize: number;
  anisotropyCap: number;
}

export function getInitialQualityTier(isMobile: boolean): QualityTier {
  if (typeof window === "undefined") return isMobile ? "medium" : "high";
  const cores = navigator.hardwareConcurrency || 4;
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory || 4;

  if (isMobile) {
    if (cores <= 4 && mem <= 3) return "low";
    return "medium";
  }
  if (cores <= 2 || mem <= 2) return "medium";
  return "high";
}

export function getQualityProfile(tier: QualityTier, isMobile: boolean): QualityProfile {
  if (tier === "low") {
    return {
      tier: "low",
      maxDpr: 1.0,
      shadowsEnabled: false,
      shadowMapSize: 512,
      grassVisible: false,
      exteriorAtlasSize: 1024,
      anisotropyCap: 4,
    };
  }
  if (tier === "medium") {
    return {
      tier: "medium",
      maxDpr: isMobile ? 1.25 : 1.25,
      shadowsEnabled: true,
      shadowMapSize: 1024,
      grassVisible: !isMobile,
      exteriorAtlasSize: isMobile ? 1024 : 2048,
      anisotropyCap: 8,
    };
  }
  return {
    tier: "high",
    maxDpr: isMobile ? 1.4 : 1.5,
    shadowsEnabled: true,
    shadowMapSize: isMobile ? 1024 : 1536,
    grassVisible: true,
    exteriorAtlasSize: isMobile ? 1024 : 2048,
    anisotropyCap: 16,
  };
}

/**
 * Hysteresis-stabilized adaptive quality monitor.
 * Samples frame times over 90-frame windows after a warmup period so initial model/texture
 * compilation never causes false downgrades, and requires consecutive windows before tier shifts.
 */
export class AdaptiveQualityMonitor {
  private tier: QualityTier;
  private isMobile: boolean;
  private startTimeMs = 0;
  private lastChangeMs = 0;
  private frameCount = 0;
  private frameTimeSumMs = 0;
  private lowStreak = 0;
  private highStreak = 0;
  private onTierChange: (profile: QualityProfile) => void;

  private static readonly WARMUP_MS = 3200;
  private static readonly COOLDOWN_MS = 6000;
  private static readonly WINDOW_FRAMES = 90;

  constructor(isMobile: boolean, onTierChange: (profile: QualityProfile) => void) {
    this.isMobile = isMobile;
    this.tier = getInitialQualityTier(isMobile);
    this.onTierChange = onTierChange;
  }

  getProfile(): QualityProfile {
    return getQualityProfile(this.tier, this.isMobile);
  }

  resetWindow() {
    this.frameCount = 0;
    this.frameTimeSumMs = 0;
  }

  recordFrame(dtSeconds: number, nowMs: number) {
    if (this.startTimeMs === 0) {
      this.startTimeMs = nowMs;
      return;
    }
    if (nowMs - this.startTimeMs < AdaptiveQualityMonitor.WARMUP_MS) return;

    // Ignore tab-switch pauses or huge one-off stalls (> 250ms)
    const dtMs = dtSeconds * 1000;
    if (dtMs <= 0 || dtMs > 250) return;

    this.frameCount += 1;
    this.frameTimeSumMs += dtMs;

    if (this.frameCount < AdaptiveQualityMonitor.WINDOW_FRAMES) return;

    const avgMs = this.frameTimeSumMs / this.frameCount;
    const avgFps = 1000 / Math.max(avgMs, 1);
    this.frameCount = 0;
    this.frameTimeSumMs = 0;

    if (nowMs - this.lastChangeMs < AdaptiveQualityMonitor.COOLDOWN_MS) return;

    const downThreshold = this.isMobile ? 27 : 36;
    const upThreshold = this.isMobile ? 54 : 56;

    if (avgFps < downThreshold) {
      this.lowStreak += 1;
      this.highStreak = 0;
      if (this.lowStreak >= 2 && this.tier !== "low") {
        this.tier = this.tier === "high" ? "medium" : "low";
        this.lowStreak = 0;
        this.lastChangeMs = nowMs;
        this.onTierChange(this.getProfile());
      }
    } else if (avgFps >= upThreshold) {
      this.highStreak += 1;
      this.lowStreak = 0;
      if (this.highStreak >= 3 && this.tier !== "high") {
        this.tier = this.tier === "low" ? "medium" : "high";
        this.highStreak = 0;
        this.lastChangeMs = nowMs;
        this.onTierChange(this.getProfile());
      }
    } else {
      this.lowStreak = 0;
      this.highStreak = 0;
    }
  }
}
