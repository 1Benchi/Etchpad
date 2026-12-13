/**
 * Client-side 1600x900 HTML5 Canvas PNG generator for EtchPad X Unlock Cards.
 * Styled to match the EtchPad fiery grainy bookend card, verbatim uploaded logo,
 * and obsidian telemetry bar.
 */

import { RarityGrade } from "../runes/rarity";

export interface UnlockCardPayload {
  cleanName: string;
  formattedName: string;
  unlockBlock: number;
  currentHeight: number;
  status: "TAKEN" | "UNLOCKED" | "LOCKED";
  grade: RarityGrade;
  countdownLabel: string;
  estimatedDateLabel: string;
  etchCostUsd: number;
  etchCostSats: number;
  etchCostSol?: number | null;
  feeRateSatVb: number;
  solanaSourceTicker?: string | null; // e.g. "$PNUT"
  goldEdition?: boolean; // $ETCHPAD Pro Holder Gold Card
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export async function downloadUnlockCardPng(payload: UnlockCardPayload): Promise<void> {
  if (typeof document === "undefined") return;

  const W = 1600;
  const H = 900;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // 1. Obsidian outer canvas (#0B0A0C)
  ctx.fillStyle = "#0B0A0C";
  ctx.fillRect(0, 0, W, H);

  // Subtle architectural outer hairline
  ctx.strokeStyle = "#221F20";
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, W - 48, H - 48);

  // 2. Fiery Bookend Inner Card (inset 44px, radius 36px)
  const cardX = 44;
  const cardY = 44;
  const cardW = W - 88;
  const cardH = H - 88;

  ctx.save();
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 36);
  ctx.clip();

  // Fiery gradient: linear-gradient(125deg, #FF3819 0%, #F7641A 44%, #FFA84C 86%, #FF5852 100%)
  const grad = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + cardH);
  grad.addColorStop(0, "#FF3819");
  grad.addColorStop(0.44, "#F7641A");
  grad.addColorStop(0.86, "#FFA84C");
  grad.addColorStop(1, "#FF5852");
  ctx.fillStyle = grad;
  ctx.fillRect(cardX, cardY, cardW, cardH);

  // Bottom-center warm apricot-white bloom
  const bloom = ctx.createRadialGradient(
    W / 2,
    cardY + cardH * 0.96,
    30,
    W / 2,
    cardY + cardH * 0.96,
    680
  );
  bloom.addColorStop(0, "rgba(255, 240, 214, 0.55)");
  bloom.addColorStop(0.45, "rgba(255, 189, 118, 0.22)");
  bloom.addColorStop(1, "rgba(255, 74, 28, 0)");
  ctx.fillStyle = bloom;
  ctx.fillRect(cardX, cardY, cardW, cardH);

  // Subtle procedural film grain overlay (opacity ~0.06)
  const grainCanvas = document.createElement("canvas");
  grainCanvas.width = 160;
  grainCanvas.height = 160;
  const gCtx = grainCanvas.getContext("2d");
  if (gCtx) {
    const imgData = gCtx.createImageData(160, 160);
    for (let i = 0; i < imgData.data.length; i += 4) {
      const v = Math.floor(Math.random() * 255);
      imgData.data[i] = v;
      imgData.data[i + 1] = v;
      imgData.data[i + 2] = v;
      imgData.data[i + 3] = 16;
    }
    gCtx.putImageData(imgData, 0, 0);
    const pattern = ctx.createPattern(grainCanvas, "repeat");
    if (pattern) {
      ctx.fillStyle = pattern;
      ctx.fillRect(cardX, cardY, cardW, cardH);
    }
  }

  // Top bar: Uploaded EtchPad Logo + Wordmark + Status Pill
  const logoImg = await loadImage("/images/etchpad-logo.png");
  const topY = 104;
  const leftX = 112;

  if (logoImg) {
    ctx.save();
    drawRoundedRect(ctx, leftX, topY, 56, 56, 14);
    ctx.clip();
    ctx.drawImage(logoImg, leftX, topY, 56, 56);
    ctx.restore();
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.lineWidth = 1.5;
    drawRoundedRect(ctx, leftX, topY, 56, 56, 14);
    ctx.stroke();
  }

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "700 34px Geist, Inter, system-ui, sans-serif";
  ctx.textBaseline = "middle";
  ctx.fillText("EtchPad", leftX + 74, topY + 29);

  // Top-right Rarity Grade / Gold Holder Pill
  const gradeText = payload.goldEdition
    ? `★ GOLD HOLDER · GRADE ${payload.grade}`
    : `RARITY GRADE: ${payload.grade}`;
  ctx.font = "700 22px 'Geist Mono', ui-monospace, monospace";
  const gradeMetrics = ctx.measureText(gradeText);
  const pillW = gradeMetrics.width + 52;
  const pillX = W - 112 - pillW;
  drawRoundedRect(ctx, pillX, topY + 4, pillW, 48, 24);
  ctx.fillStyle = payload.goldEdition ? "rgba(25, 18, 6, 0.88)" : "rgba(11, 10, 12, 0.78)";
  ctx.fill();
  ctx.strokeStyle = payload.goldEdition
    ? "rgba(255, 215, 102, 0.85)"
    : "rgba(255, 255, 255, 0.28)";
  ctx.lineWidth = payload.goldEdition ? 2 : 1.5;
  ctx.stroke();

  ctx.fillStyle = payload.goldEdition || payload.grade === "S" ? "#FFD278" : "#FFFFFF";
  ctx.fillText(gradeText, pillX + 26, topY + 29);

  // Center Eyebrow Pill (stamps SOLANA TICKER $PNUT -> BITCOIN BLOCK #U when checked from Solana!)
  const cleanSolTicker = payload.solanaSourceTicker
    ? `$${payload.solanaSourceTicker.replace(/^\$/, "").toUpperCase()}`
    : null;

  const statusHeadline = cleanSolTicker
    ? `SOLANA TICKER ${cleanSolTicker} -> BITCOIN BLOCK #${payload.unlockBlock.toLocaleString()}`
    : payload.status === "TAKEN"
      ? `ALREADY CLAIMED ON BITCOIN · BLOCK #${payload.unlockBlock.toLocaleString()}`
      : payload.status === "UNLOCKED"
        ? `AVAILABLE NOW ON BITCOIN · BLOCK #${payload.unlockBlock.toLocaleString()}`
        : `UNLOCKS AT BLOCK #${payload.unlockBlock.toLocaleString()}`;

  ctx.font = "600 24px 'Geist Mono', ui-monospace, monospace";
  const eyebrowW = ctx.measureText(statusHeadline).width + 64;
  const eyebrowX = (W - eyebrowW) / 2;
  const eyebrowY = 248;
  drawRoundedRect(ctx, eyebrowX, eyebrowY, eyebrowW, 52, 26);
  ctx.fillStyle = "rgba(11, 10, 12, 0.42)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.34)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = "#FFFFFF";
  ctx.textAlign = "center";
  ctx.fillText(statusHeadline, W / 2, eyebrowY + 27);

  // Giant Geist Mono Rune Name (e.g. Z•E•R•O)
  const displayRune =
    payload.formattedName.includes("•") || payload.cleanName.length > 6
      ? payload.formattedName
      : payload.cleanName.split("").join("•");

  const fontSize = displayRune.length <= 9 ? 148 : displayRune.length <= 15 ? 104 : 72;
  ctx.font = `800 ${fontSize}px 'Geist Mono', ui-monospace, monospace`;
  ctx.fillStyle = "#FFFFFF";
  ctx.shadowColor = "rgba(11, 10, 12, 0.28)";
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 8;
  ctx.fillText(displayRune, W / 2, 430);
  ctx.shadowColor = "transparent";
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  // Subtitle
  ctx.font = "500 26px Geist, Inter, system-ui, sans-serif";
  ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
  ctx.fillText(
    "One-of-a-Kind 4-Letter Bitcoin Name · Protected Against Sniper Bots",
    W / 2,
    538
  );

  // Bottom Obsidian Telemetry Dock
  const dockX = 112;
  const dockY = 636;
  const dockW = W - 224;
  const dockH = 148;
  drawRoundedRect(ctx, dockX, dockY, dockW, dockH, 24);
  ctx.fillStyle = "rgba(11, 10, 12, 0.88)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.18)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const cols = [
    {
      label: "UNLOCK BLOCK",
      value: `#${payload.unlockBlock.toLocaleString()}`,
    },
    {
      label: "TIME LEFT",
      value: payload.countdownLabel,
    },
    {
      label: "COST TO CLAIM",
      value: payload.etchCostSol
        ? `~${payload.etchCostSol} SOL (~$${payload.etchCostUsd.toFixed(2)})`
        : `~$${payload.etchCostUsd.toFixed(2)} (${payload.etchCostSats.toLocaleString()} sats)`,
    },
    {
      label: "LAUNCHPAD",
      value: "etchpad.vercel.app · $ETCHPAD",
    },
  ];

  const colW = dockW / cols.length;
  ctx.textAlign = "left";
  cols.forEach((col, idx) => {
    const cx = dockX + idx * colW + 34;
    if (idx > 0) {
      ctx.beginPath();
      ctx.moveTo(dockX + idx * colW, dockY + 26);
      ctx.lineTo(dockX + idx * colW, dockY + dockH - 26);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.fillStyle = "#A19B99";
    ctx.font = "600 16px 'Geist Mono', ui-monospace, monospace";
    ctx.fillText(col.label, cx, dockY + 50);

    ctx.fillStyle = idx === 3 ? "#FFB56B" : "#FFFFFF";
    ctx.font = "700 25px 'Geist Mono', ui-monospace, monospace";
    ctx.fillText(col.value, cx, dockY + 95);
  });

  ctx.restore();

  // Export PNG
  const dataUrl = canvas.toDataURL("image/png");
  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = `etchpad-${payload.cleanName}-${payload.unlockBlock}.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
