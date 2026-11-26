import type { AdCampaignConfig, AdCampaignId } from "@/data/adCampaigns";

const loadedImageCache = new Map<string, HTMLImageElement>();
const loadingPromises = new Map<string, Promise<HTMLImageElement | null>>();

export function getCachedCampaignImage(src: string): HTMLImageElement | null {
  return loadedImageCache.get(src) ?? null;
}

export function loadCampaignImage(src: string): Promise<HTMLImageElement | null> {
  if (typeof window === "undefined" || !src) return Promise.resolve(null);
  const existing = loadedImageCache.get(src);
  if (existing) return Promise.resolve(existing);

  const pending = loadingPromises.get(src);
  if (pending) return pending;

  const p = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      loadedImageCache.set(src, img);
      loadingPromises.delete(src);
      resolve(img);
    };
    img.onerror = () => {
      loadingPromises.delete(src);
      resolve(null);
    };
    img.src = src;
  });

  loadingPromises.set(src, p);
  return p;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  focusX = 0.5,
  focusY = 0.5
) {
  const imgRatio = img.width / Math.max(img.height, 1);
  const boxRatio = w / Math.max(h, 1);
  let drawW = w;
  let drawH = h;
  if (imgRatio > boxRatio) {
    drawW = h * imgRatio;
  } else {
    drawH = w / imgRatio;
  }
  const drawX = x - (drawW - w) * focusX;
  const drawY = y - (drawH - h) * focusY;
  ctx.drawImage(img, drawX, drawY, drawW, drawH);
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 4
): number {
  const words = text.split(/\s+/);
  let line = "";
  let currentY = y;
  let lineCount = 0;

  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, currentY);
      line = words[i];
      currentY += lineHeight;
      lineCount += 1;
      if (lineCount >= maxLines - 1) {
        break;
      }
    } else {
      line = testLine;
    }
  }
  if (line && lineCount < maxLines) {
    ctx.fillText(line, x, currentY);
    currentY += lineHeight;
  }
  return currentY;
}

/**
 * Draws the original custom geometric brand mark matching each brand's SVG logo
 * directly onto any Canvas2D surface (exterior body, interior posters, standby screen).
 */
export function drawCampaignEmblem(
  ctx: CanvasRenderingContext2D,
  id: AdCampaignId,
  cx: number,
  cy: number,
  r: number,
  accent: string,
  light: string
) {
  ctx.save();
  if (id === "finance") {
    // Sarmen Pay: split geometric diamond vault
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(cx - r, cy);
    ctx.lineTo(cx - r * 0.1, cy - r);
    ctx.lineTo(cx - r * 0.1, cy + r);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.moveTo(cx + r, cy);
    ctx.lineTo(cx + r * 0.1, cy - r);
    ctx.lineTo(cx + r * 0.1, cy + r);
    ctx.closePath();
    ctx.fill();
  } else if (id === "tourism") {
    // Stepra: layered mountain arch in circle
    ctx.strokeStyle = light;
    ctx.lineWidth = Math.max(1.8, r * 0.13);
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.92, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.72, cy + r * 0.45);
    ctx.lineTo(cx - r * 0.1, cy - r * 0.48);
    ctx.lineTo(cx + r * 0.52, cy + r * 0.45);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.05, cy + r * 0.45);
    ctx.lineTo(cx + r * 0.34, cy - r * 0.16);
    ctx.lineTo(cx + r * 0.74, cy + r * 0.45);
    ctx.closePath();
    ctx.fill();
  } else if (id === "cosmetics") {
    // Velarin: botanical droplet-halo
    ctx.strokeStyle = accent;
    ctx.lineWidth = Math.max(1.5, r * 0.11);
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.92, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(cx, cy - r * 0.72);
    ctx.bezierCurveTo(cx + r * 0.65, cy - r * 0.05, cx + r * 0.52, cy + r * 0.68, cx, cy + r * 0.68);
    ctx.bezierCurveTo(cx - r * 0.52, cy + r * 0.68, cx - r * 0.65, cy - r * 0.05, cx, cy - r * 0.72);
    ctx.fill();
  } else if (id === "tech") {
    // Zirvion: isometric modular prism
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx + r * 0.88, cy - r * 0.48);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx - r * 0.88, cy - r * 0.48);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.88, cy - r * 0.38);
    ctx.lineTo(cx - r * 0.06, cy + r * 0.08);
    ctx.lineTo(cx - r * 0.06, cy + r);
    ctx.lineTo(cx - r * 0.88, cy + r * 0.5);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#1F5FE8";
    ctx.beginPath();
    ctx.moveTo(cx + r * 0.88, cy - r * 0.38);
    ctx.lineTo(cx + r * 0.06, cy + r * 0.08);
    ctx.lineTo(cx + r * 0.06, cy + r);
    ctx.lineTo(cx + r * 0.88, cy + r * 0.5);
    ctx.closePath();
    ctx.fill();
  } else {
    // Brumela: roasted bean & cup-ring emblem
    ctx.strokeStyle = accent;
    ctx.lineWidth = Math.max(1.8, r * 0.13);
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.9, 0, Math.PI * 2);
    ctx.stroke();

    ctx.translate(cx, cy);
    ctx.rotate(-0.3);
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.45, r * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = light;
    ctx.lineWidth = Math.max(1.5, r * 0.1);
    ctx.beginPath();
    ctx.moveTo(-r * 0.06, -r * 0.52);
    ctx.quadraticCurveTo(r * 0.14, 0, -r * 0.06, r * 0.52);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Composites a campaign's side flank wrap onto the exact UV region of Body_1 or Body_2,
 * integrating the AI key visual photograph cleanly along solid hull panels while keeping
 * typography strictly on the continuous lower waist belt below the windows.
 */
function drawCampaignSideFlankArtwork(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  campaign: AdCampaignConfig,
  keyImg: HTMLImageElement | null,
  mirrorDirection: boolean
) {
  const { palette, exterior } = campaign;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  // Base hull surface coat
  ctx.fillStyle = palette.surface;
  ctx.fillRect(x, y, w, h);

  // Integrate AI-generated campaign photography softly along the upper & rear flank piers
  if (keyImg) {
    ctx.save();
    ctx.globalAlpha = campaign.id === "tech" ? 0.65 : 0.44;
    const photoX = mirrorDirection ? x : x + w * 0.36;
    const photoW = w * 0.64;
    drawCoverImage(ctx, keyImg, photoX, y, photoW, h * 0.72, 0.65, 0.5);
    ctx.restore();

    // Smooth blend gradient so photograph merges seamlessly into the solid brand hull
    const fadeG = ctx.createLinearGradient(
      mirrorDirection ? x + w * 0.65 : x + w * 0.34,
      0,
      mirrorDirection ? x + w * 0.34 : x + w * 0.65,
      0
    );
    fadeG.addColorStop(0, palette.surface);
    fadeG.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = fadeG;
    ctx.fillRect(x, y, w, h * 0.72);
  }

  // Bespoke brand architectural geometry
  if (exterior.pattern === "swiss-diagonal") {
    ctx.fillStyle = palette.primary;
    ctx.beginPath();
    if (!mirrorDirection) {
      ctx.moveTo(x + w * 0.6, y);
      ctx.lineTo(x + w, y);
      ctx.lineTo(x + w, y + h);
      ctx.lineTo(x + w * 0.5, y + h);
    } else {
      ctx.moveTo(x, y);
      ctx.lineTo(x + w * 0.4, y);
      ctx.lineTo(x + w * 0.5, y + h);
      ctx.lineTo(x, y + h);
    }
    ctx.closePath();
    ctx.globalAlpha = 0.86;
    ctx.fill();
    ctx.globalAlpha = 1;
  } else if (exterior.pattern === "botanical-silk") {
    // Velarin: warm clay architectural accent curve
    ctx.fillStyle = palette.primary;
    ctx.globalAlpha = 0.88;
    ctx.beginPath();
    if (!mirrorDirection) {
      ctx.moveTo(x + w * 0.68, y);
      ctx.quadraticCurveTo(x + w * 0.56, y + h * 0.5, x + w * 0.64, y + h);
      ctx.lineTo(x + w, y + h);
      ctx.lineTo(x + w, y);
    } else {
      ctx.moveTo(x, y);
      ctx.lineTo(x + w * 0.32, y);
      ctx.quadraticCurveTo(x + w * 0.44, y + h * 0.5, x + w * 0.36, y + h);
      ctx.lineTo(x, y + h);
    }
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  } else if (exterior.pattern === "tech-grid") {
    ctx.strokeStyle = "rgba(94, 168, 255, 0.16)";
    ctx.lineWidth = Math.max(1, h * 0.008);
    const step = h * 0.2;
    for (let gx = x; gx < x + w; gx += step) {
      ctx.beginPath();
      ctx.moveTo(gx, y);
      ctx.lineTo(gx, y + h);
      ctx.stroke();
    }
  } else if (exterior.pattern === "roast-ribbon") {
    ctx.fillStyle = palette.accent;
    const chevX = mirrorDirection ? x + w * 0.08 : x + w * 0.76;
    for (let i = 0; i < 2; i++) {
      const cx = chevX + i * w * 0.048;
      ctx.beginPath();
      ctx.moveTo(cx, y + h * 0.12);
      ctx.lineTo(cx + w * 0.026, y + h * 0.12);
      ctx.lineTo(cx + w * 0.004, y + h * 0.6);
      ctx.lineTo(cx - w * 0.022, y + h * 0.6);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Top roof-line brand accent strip
  ctx.fillStyle = palette.primary;
  ctx.fillRect(x, y, w, h * 0.11);

  // Continuous high-contrast solid waist belt below the windows (zero window intersections!)
  ctx.fillStyle = palette.deep;
  ctx.fillRect(x, y + h * 0.61, w, h * 0.29);
  ctx.fillStyle = palette.accent;
  ctx.fillRect(x, y + h * 0.585, w, h * 0.028);
  ctx.fillRect(x, y + h * 0.9, w, h * 0.1);

  // Original brand emblem + bold typography strictly inside the solid waist belt
  const waistY = y + h * 0.625;
  const waistH = h * 0.26;
  const emblemR = waistH * 0.34;
  const emblemCx = mirrorDirection ? x + w * 0.16 : x + w * 0.22;
  drawCampaignEmblem(
    ctx,
    campaign.id,
    emblemCx,
    waistY + waistH * 0.5,
    emblemR,
    palette.accent,
    "#FFFFFF"
  );

  const textX = emblemCx + emblemR + w * 0.018;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `800 ${Math.round(waistH * 0.44)}px Inter, "Segoe UI", Arial, sans-serif`;
  ctx.fillText(exterior.brandName, textX, waistY + waistH * 0.34);

  ctx.fillStyle = "rgba(255, 255, 255, 0.86)";
  ctx.font = `600 ${Math.round(waistH * 0.28)}px Inter, "Segoe UI", Arial, sans-serif`;
  ctx.fillText(exterior.headline, textX, waistY + waistH * 0.72);

  const subX = textX + w * 0.33;
  if (subX < x + w * 0.78) {
    ctx.fillStyle = "rgba(255, 255, 255, 0.78)";
    ctx.font = `600 ${Math.round(waistH * 0.25)}px Inter, "Segoe UI", Arial, sans-serif`;
    ctx.fillText(exterior.subline, subX, waistY + waistH * 0.52);
  }

  // Realistic vertical hull curvature shading
  const bodyGrad = ctx.createLinearGradient(x, y, x, y + h);
  bodyGrad.addColorStop(0.0, "rgba(255,255,255,0.12)");
  bodyGrad.addColorStop(0.45, "rgba(255,255,255,0)");
  bodyGrad.addColorStop(0.86, "rgba(0,0,0,0.08)");
  bodyGrad.addColorStop(1.0, "rgba(0,0,0,0.22)");
  ctx.fillStyle = bodyGrad;
  ctx.fillRect(x, y, w, h);

  ctx.restore();
}

/**
 * Composites a complete Body_PBR 2D UV atlas for the chosen campaign directly on top of the
 * original P3010 baseColor texture. Preserves windows, glass, cab windshields, roof HVAC,
 * bogies, couplers, seams, and normal/roughness/AO maps — ZERO z-fighting or floating planes.
 */
export function renderExteriorCampaignAtlas(
  baseImage: CanvasImageSource,
  campaign: AdCampaignConfig,
  atlasSize = 2048,
  keyImg: HTMLImageElement | null = null
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = atlasSize;
  canvas.height = atlasSize;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return canvas;

  const s = atlasSize / 2048;

  // 1. Start from the authentic P3010 baseColor atlas
  ctx.drawImage(baseImage, 0, 0, atlasSize, atlasSize);

  // 2. Recolor factory yellow trim pixels (front nose bumper, cheek trim, skirt accents)
  //    into the campaign's signature accent color while preserving original shading
  const [ar, ag, ab] = hexToRgb(campaign.palette.accent);
  const imgData = ctx.getImageData(0, 0, atlasSize, atlasSize);
  const d = imgData.data;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    if (r > 165 && g > 165 && b < 130 && r + g - 2 * b > 155) {
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 225;
      const factor = Math.max(0.45, Math.min(1.12, lum));
      d[i] = Math.min(255, Math.round(ar * factor));
      d[i + 1] = Math.min(255, Math.round(ag * factor));
      d[i + 2] = Math.min(255, Math.round(ab * factor));
    }
  }
  ctx.putImageData(imgData, 0, 0);

  // 3. Paint Body_1 (+X camera-facing flank) on LOWER_SIDE (u: 106..1196, v: 1552..1776)
  drawCampaignSideFlankArtwork(
    ctx,
    106 * s,
    1552 * s,
    (1196 - 106) * s,
    (1776 - 1552) * s,
    campaign,
    keyImg,
    false
  );

  // 4. Paint Body_2 (+X camera-facing flank) & Body_1 (-X flank) on UPPER_SIDE (u: 4..1092, v: 1312..1534)
  drawCampaignSideFlankArtwork(
    ctx,
    4 * s,
    1312 * s,
    (1092 - 4) * s,
    (1534 - 1312) * s,
    campaign,
    keyImg,
    true
  );

  // 5. Roof Frieze Banners
  const drawRoofBanner = (rx: number, ry: number, rw: number, rh: number, upsideDown: boolean) => {
    ctx.save();
    ctx.translate(rx + rw * 0.5, ry + rh * 0.5);
    if (upsideDown) ctx.rotate(Math.PI);

    ctx.fillStyle = campaign.palette.deep;
    ctx.fillRect(-rw * 0.5, -rh * 0.5, rw, rh);

    ctx.fillStyle = campaign.palette.accent;
    ctx.fillRect(-rw * 0.5, rh * 0.34, rw, rh * 0.16);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = `800 ${Math.round(rh * 0.42)}px Inter, "Segoe UI", Arial, sans-serif`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(
      `${campaign.exterior.brandName}   ·   ${campaign.slogan.toUpperCase()}`,
      -rw * 0.42,
      -rh * 0.04
    );
    ctx.restore();
  };

  drawRoofBanner(4 * s, 1142 * s, 1092 * s, 56 * s, false);
  drawRoofBanner(4 * s, 1078 * s, 1088 * s, 58 * s, true);

  // 6. Cohesive waist accent on center articulation & lower door panels (clear of glass)
  ctx.save();
  ctx.fillStyle = campaign.palette.primary;
  ctx.globalAlpha = 0.85;
  ctx.fillRect(624 * s, 90 * s, 204 * s, 214 * s);
  ctx.globalAlpha = 1;
  ctx.fillStyle = campaign.palette.accent;
  ctx.fillRect(624 * s, 260 * s, 204 * s, 26 * s);

  ctx.fillStyle = campaign.palette.deep;
  ctx.fillRect(1752 * s, 1620 * s, 180 * s, 152 * s);
  ctx.fillStyle = campaign.palette.accent;
  ctx.fillRect(1752 * s, 1742 * s, 180 * s, 30 * s);
  ctx.restore();

  return canvas;
}

/**
 * Draws a crisp, print-grade interior cabin poster featuring the brand's real AI photography,
 * original vector emblem, typography, and subtle demonstration transparency footer.
 */
export function drawInteriorPosterCanvas(
  canvas: HTMLCanvasElement,
  campaign: AdCampaignConfig,
  slot: "wallMain" | "coveStrip" | "wallRight",
  keyImg: HTMLImageElement | null = null
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  const { palette, interior } = campaign;
  const pad = Math.round(Math.min(w, h) * 0.04);

  // Clean paper mat frame
  ctx.fillStyle = "#EAEAE3";
  ctx.fillRect(0, 0, w, h);

  const ix = pad;
  const iy = pad;
  const iw = w - pad * 2;
  const ih = h - pad * 2;

  ctx.save();
  ctx.beginPath();
  ctx.rect(ix, iy, iw, ih);
  ctx.clip();

  ctx.fillStyle = palette.surface;
  ctx.fillRect(ix, iy, iw, ih);

  if (slot === "coveStrip") {
    // Wide upper window cove panel with AI photo accent on the right
    if (keyImg) {
      drawCoverImage(ctx, keyImg, ix + iw * 0.68, iy, iw * 0.32, ih, 0.55, 0.5);
      const g = ctx.createLinearGradient(ix + iw * 0.65, 0, ix + iw * 0.84, 0);
      g.addColorStop(0, palette.surface);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(ix + iw * 0.64, iy, iw * 0.36, ih);
    }

    ctx.fillStyle = palette.deep;
    ctx.fillRect(ix, iy, iw * 0.26, ih);
    ctx.fillStyle = palette.accent;
    ctx.fillRect(ix + iw * 0.26, iy, Math.max(8, iw * 0.008), ih);

    drawCampaignEmblem(
      ctx,
      campaign.id,
      ix + iw * 0.048,
      iy + ih * 0.5,
      ih * 0.22,
      palette.accent,
      "#FFFFFF"
    );

    ctx.fillStyle = "#FFFFFF";
    ctx.font = `800 ${Math.round(ih * 0.2)}px Inter, "Segoe UI", Arial, sans-serif`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(interior.coveStrip.badge, ix + iw * 0.086, iy + ih * 0.5);

    ctx.fillStyle = palette.ink;
    ctx.font = `700 ${Math.round(ih * 0.175)}px Inter, "Segoe UI", Arial, sans-serif`;
    ctx.fillText(interior.coveStrip.headline, ix + iw * 0.295, iy + ih * 0.39, iw * 0.65);

    ctx.fillStyle = palette.mutedInk;
    ctx.font = `600 ${Math.round(ih * 0.125)}px Inter, "Segoe UI", Arial, sans-serif`;
    ctx.fillText(
      `${interior.coveStrip.cta}  ·  Демонстрационная кампания`,
      ix + iw * 0.295,
      iy + ih * 0.72,
      iw * 0.65
    );
  } else {
    // Portrait wall poster (wallMain or wallRight) with real AI photography in top visual bay
    const isMain = slot === "wallMain";
    const photoH = ih * (isMain ? 0.47 : 0.44);

    ctx.fillStyle = palette.deep;
    ctx.fillRect(ix, iy, iw, photoH);

    if (keyImg) {
      drawCoverImage(ctx, keyImg, ix, iy, iw, photoH, 0.62, 0.5);
    }

    // Subtle top brand lockup gradient over photo
    const topG = ctx.createLinearGradient(0, iy, 0, iy + photoH * 0.55);
    topG.addColorStop(0, "rgba(14, 20, 26, 0.78)");
    topG.addColorStop(1, "rgba(14, 20, 26, 0)");
    ctx.fillStyle = topG;
    ctx.fillRect(ix, iy, iw, photoH * 0.55);

    // Bottom edge accent rule under photo
    ctx.fillStyle = palette.accent;
    ctx.fillRect(ix, iy + photoH - Math.max(6, ih * 0.008), iw, Math.max(6, ih * 0.008));

    // Brand emblem + name over top-left of photo
    const embR = iw * 0.044;
    drawCampaignEmblem(
      ctx,
      campaign.id,
      ix + iw * 0.08 + embR,
      iy + iw * 0.08 + embR,
      embR,
      palette.accent,
      "#FFFFFF"
    );

    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#FFFFFF";
    ctx.font = `800 ${Math.round(iw * 0.052)}px Inter, "Segoe UI", Arial, sans-serif`;
    ctx.fillText(campaign.brandName, ix + iw * 0.1 + embR * 2.2, iy + iw * 0.08 + embR);

    // Metric pill on bottom-left of photo (main poster)
    if (isMain) {
      const pillW = iw * 0.42;
      const pillH = ih * 0.078;
      ctx.fillStyle = "rgba(18, 24, 30, 0.86)";
      ctx.fillRect(ix + iw * 0.07, iy + photoH - pillH - ih * 0.03, pillW, pillH);
      ctx.fillStyle = palette.accent;
      ctx.fillRect(ix + iw * 0.07, iy + photoH - pillH - ih * 0.03, 6, pillH);

      ctx.fillStyle = "#FFFFFF";
      ctx.font = `800 ${Math.round(iw * 0.068)}px Inter, "Segoe UI", Arial, sans-serif`;
      ctx.textBaseline = "middle";
      ctx.fillText(
        interior.wallMain.metric,
        ix + iw * 0.1,
        iy + photoH - pillH * 0.55 - ih * 0.03
      );
      ctx.fillStyle = "rgba(255,255,255,0.82)";
      ctx.font = `600 ${Math.round(iw * 0.028)}px Inter, "Segoe UI", Arial, sans-serif`;
      ctx.fillText(
        interior.wallMain.metricLabel,
        ix + iw * 0.1,
        iy + photoH - pillH * 0.2 - ih * 0.03
      );
    }

    // Lower editorial typography
    const bodyX = ix + iw * 0.075;
    const bodyW = iw * 0.85;
    let cursorY = iy + photoH + ih * 0.055;
    ctx.textBaseline = "top";

    const kicker = isMain ? interior.wallMain.kicker : interior.wallRight.kicker;
    const headline = isMain ? interior.wallMain.headline : interior.wallRight.headline;
    const subline = isMain ? interior.wallMain.subline : interior.wallRight.subline;
    const footer = isMain ? interior.wallMain.footer : interior.wallRight.footer;

    ctx.fillStyle = campaign.id === "tech" ? palette.accent : palette.primary;
    ctx.font = `700 ${Math.round(iw * 0.034)}px Inter, "Segoe UI", Arial, sans-serif`;
    cursorY = drawWrappedText(ctx, kicker, bodyX, cursorY, bodyW, Math.round(iw * 0.046), 2);

    cursorY += ih * 0.018;
    ctx.fillStyle = palette.ink;
    ctx.font = `800 ${Math.round(iw * 0.075)}px Inter, "Segoe UI", Arial, sans-serif`;
    cursorY = drawWrappedText(ctx, headline, bodyX, cursorY, bodyW, Math.round(iw * 0.09), 3);

    cursorY += ih * 0.022;
    ctx.fillStyle = palette.mutedInk;
    ctx.font = `500 ${Math.round(iw * 0.042)}px Inter, "Segoe UI", Arial, sans-serif`;
    drawWrappedText(ctx, subline, bodyX, cursorY, bodyW, Math.round(iw * 0.058), 3);

    // Legal transparency footer strip
    const footH = ih * 0.082;
    const footY = iy + ih - footH;
    ctx.fillStyle = palette.tint;
    ctx.fillRect(ix, footY, iw, footH);
    ctx.fillStyle = palette.mutedInk;
    ctx.textBaseline = "middle";
    ctx.font = `600 ${Math.round(iw * 0.031)}px Inter, "Segoe UI", Arial, sans-serif`;
    ctx.fillText(footer, bodyX, footY + footH * 0.5);
  }

  ctx.restore();
}

/**
 * Draws the 16:9 standby broadcast screen for the 3D cabin monitor when video is paused/idle,
 * incorporating the AI key visual photograph + brand mark + play cue.
 */
export function drawVideoStandbyCanvas(
  canvas: HTMLCanvasElement,
  campaign: AdCampaignConfig,
  keyImg: HTMLImageElement | null = null
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  const { palette, video } = campaign;

  ctx.fillStyle = palette.deep;
  ctx.fillRect(0, 0, w, h);

  if (keyImg) {
    drawCoverImage(ctx, keyImg, 0, 0, w, h, 0.58, 0.5);
  }

  // Smooth editorial left gradient scrim
  const scrim = ctx.createLinearGradient(0, 0, w * 0.78, 0);
  scrim.addColorStop(0, "rgba(16, 22, 28, 0.92)");
  scrim.addColorStop(0.55, "rgba(16, 22, 28, 0.78)");
  scrim.addColorStop(1, "rgba(16, 22, 28, 0.08)");
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, w, h);

  // Top railway broadcast bar
  ctx.fillStyle = "rgba(16, 24, 30, 0.92)";
  ctx.fillRect(0, 0, w, Math.round(h * 0.085));
  ctx.fillStyle = palette.accent;
  ctx.fillRect(0, Math.round(h * 0.085), w, 4);

  ctx.fillStyle = "#C6D3D7";
  ctx.font = `600 ${Math.round(h * 0.03)}px Inter, "Segoe UI", Arial, sans-serif`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText("ҚТЖ · ВИДЕОЭФИР В САЛОНЕ", Math.round(w * 0.03), Math.round(h * 0.044));

  ctx.textAlign = "right";
  ctx.fillStyle = palette.accent;
  ctx.fillText("Демонстрационная рекламная кампания", Math.round(w * 0.97), Math.round(h * 0.044));

  // Brand emblem + title
  const lx = Math.round(w * 0.048);
  const embR = Math.round(h * 0.034);
  drawCampaignEmblem(ctx, campaign.id, lx + embR, Math.round(h * 0.2), embR, palette.accent, "#FFFFFF");

  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `800 ${Math.round(h * 0.046)}px Inter, "Segoe UI", Arial, sans-serif`;
  ctx.fillText(campaign.brandName, lx + embR * 2.5, Math.round(h * 0.2));

  // Headline & subline
  ctx.textBaseline = "top";
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `800 ${Math.round(h * 0.084)}px Inter, "Segoe UI", Arial, sans-serif`;
  drawWrappedText(ctx, video.headline, lx, Math.round(h * 0.28), Math.round(w * 0.52), Math.round(h * 0.1), 3);

  ctx.fillStyle = "rgba(235, 240, 244, 0.84)";
  ctx.font = `500 ${Math.round(h * 0.038)}px Inter, "Segoe UI", Arial, sans-serif`;
  drawWrappedText(ctx, video.subline, lx, Math.round(h * 0.61), Math.round(w * 0.48), Math.round(h * 0.052), 2);

  // Subtle play instruction badge
  ctx.fillStyle = palette.accent;
  ctx.fillRect(lx, Math.round(h * 0.78), Math.round(w * 0.34), Math.round(h * 0.085));
  ctx.fillStyle = "#FFFFFF";
  ctx.textBaseline = "middle";
  ctx.font = `700 ${Math.round(h * 0.032)}px Inter, "Segoe UI", Arial, sans-serif`;
  ctx.fillText("НАЖМИТЕ «ВОСПРОИЗВЕСТИ»", lx + Math.round(w * 0.02), Math.round(h * 0.823));
}

export function createPosterPreviewDataUrl(
  campaign: AdCampaignConfig,
  keyImg: HTMLImageElement | null = null
): string {
  if (typeof document === "undefined") return "";
  const c = document.createElement("canvas");
  c.width = 480;
  c.height = 600;
  drawInteriorPosterCanvas(c, campaign, "wallMain", keyImg);
  return c.toDataURL("image/jpeg", 0.88);
}
