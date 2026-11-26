import type { AdCampaignAudioConfig } from "@/data/adCampaigns";

export interface AudioPlaybackState {
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isDemoMode: boolean;
}

/**
 * Clean, user-initiated audio controller for the 3D cabin PA speaker stage.
 * - Lazily creates & loads an HTMLAudioElement ONLY when campaign.audio.src is set and the user clicks play.
 * - When campaign.audio.src is null (demo concept without a bundled MP3), runs a transparent demo preview:
 *   plays a gentle, realistic 3-note railway PA chime via Web Audio API (respecting user volume) and advances
 *   the script playback timeline cleanly so Play/Pause/Stop/Volume all work without claiming a fake recording.
 */
export class CampaignAudioController {
  private audioEl: HTMLAudioElement | null = null;
  private audioCtx: AudioContext | null = null;
  private chimeGain: GainNode | null = null;
  private currentConfig: AdCampaignAudioConfig | null = null;
  private isPlaying = false;
  private currentTime = 0;
  private duration = 15;
  private volume = 0.72;
  private demoTimerId: number | null = null;
  private lastTickMs = 0;
  private onStateChange: (state: AudioPlaybackState) => void;

  constructor(onStateChange: (state: AudioPlaybackState) => void) {
    this.onStateChange = onStateChange;
  }

  private emit() {
    this.onStateChange({
      isPlaying: this.isPlaying,
      currentTime: this.currentTime,
      duration: this.duration,
      volume: this.volume,
      isDemoMode: !this.currentConfig?.src,
    });
  }

  private clearDemoTimer() {
    if (this.demoTimerId !== null) {
      window.clearInterval(this.demoTimerId);
      this.demoTimerId = null;
    }
  }

  /** Plays a gentle, realistic 3-note passenger train PA announcement chime on demo start */
  private playSoftStationChime() {
    if (typeof window === "undefined") return;
    try {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return;
      if (!this.audioCtx) {
        this.audioCtx = new AudioCtor();
      }
      if (this.audioCtx.state === "suspended") {
        void this.audioCtx.resume();
      }
      const ctx = this.audioCtx;
      const master = ctx.createGain();
      master.gain.value = Math.max(0.0001, this.volume * 0.16);
      master.connect(ctx.destination);
      this.chimeGain = master;

      const notes = [523.25, 659.25, 783.99]; // C5 - E5 - G5 soft railway announcement triad
      const now = ctx.currentTime;
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + i * 0.24);
        env.gain.setValueAtTime(0.0001, now + i * 0.24);
        env.gain.exponentialRampToValueAtTime(1.0, now + i * 0.24 + 0.03);
        env.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.24 + 0.55);
        osc.connect(env);
        env.connect(master);
        osc.start(now + i * 0.24);
        osc.stop(now + i * 0.24 + 0.6);
      });
    } catch {
      // Gracefully ignore if browser audio context is unavailable
    }
  }

  setCampaignAudio(config: AdCampaignAudioConfig) {
    this.stop();
    this.currentConfig = config;
    this.duration = config.durationSec || 15;
    this.currentTime = 0;

    if (this.audioEl) {
      this.audioEl.pause();
      this.audioEl.removeAttribute("src");
      this.audioEl.load();
    }
    this.emit();
  }

  play() {
    if (!this.currentConfig) return;

    if (this.currentConfig.src) {
      // Real MP3/WAV playback — lazily allocated on first user interaction
      if (!this.audioEl) {
        const el = document.createElement("audio");
        el.preload = "none";
        el.volume = this.volume;
        el.addEventListener("timeupdate", () => {
          this.currentTime = el.currentTime || 0;
          if (Number.isFinite(el.duration) && el.duration > 0) {
            this.duration = el.duration;
          }
          this.emit();
        });
        el.addEventListener("ended", () => {
          this.isPlaying = false;
          this.currentTime = 0;
          this.emit();
        });
        this.audioEl = el;
      }

      if (this.audioEl.src !== new URL(this.currentConfig.src, window.location.origin).href) {
        this.audioEl.src = this.currentConfig.src;
      }
      this.audioEl.volume = this.volume;
      this.audioEl
        .play()
        .then(() => {
          this.isPlaying = true;
          this.emit();
        })
        .catch(() => {
          this.isPlaying = false;
          this.emit();
        });
      return;
    }

    // Honest demo preview timeline (when no MP3 file is configured yet)
    if (this.currentTime >= this.duration - 0.1) {
      this.currentTime = 0;
    }
    if (this.currentTime < 0.2) {
      this.playSoftStationChime();
    }
    this.isPlaying = true;
    this.lastTickMs = performance.now();
    this.clearDemoTimer();
    this.demoTimerId = window.setInterval(() => {
      if (!this.isPlaying) return;
      const now = performance.now();
      const dt = (now - this.lastTickMs) / 1000;
      this.lastTickMs = now;
      this.currentTime += dt;
      if (this.currentTime >= this.duration) {
        this.currentTime = 0;
        this.isPlaying = false;
        this.clearDemoTimer();
      }
      this.emit();
    }, 120);
    this.emit();
  }

  pause() {
    if (this.audioEl && !this.audioEl.paused) {
      this.audioEl.pause();
    }
    this.clearDemoTimer();
    this.isPlaying = false;
    this.emit();
  }

  togglePlay() {
    if (this.isPlaying) {
      this.pause();
    } else {
      this.play();
    }
  }

  stop() {
    if (this.audioEl) {
      this.audioEl.pause();
      this.audioEl.currentTime = 0;
    }
    this.clearDemoTimer();
    this.isPlaying = false;
    this.currentTime = 0;
    this.emit();
  }

  setVolume(nextVol: number) {
    this.volume = Math.max(0, Math.min(1, nextVol));
    if (this.audioEl) {
      this.audioEl.volume = this.volume;
    }
    if (this.chimeGain && this.audioCtx) {
      this.chimeGain.gain.setValueAtTime(
        Math.max(0.0001, this.volume * 0.16),
        this.audioCtx.currentTime
      );
    }
    this.emit();
  }

  dispose() {
    this.stop();
    if (this.audioEl) {
      this.audioEl.removeAttribute("src");
      this.audioEl.load();
      this.audioEl = null;
    }
    if (this.audioCtx) {
      void this.audioCtx.close();
      this.audioCtx = null;
      this.chimeGain = null;
    }
  }
}
