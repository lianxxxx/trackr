import { copy } from "@/lib/copy";
import type { Receipt } from "@/lib/resibo";

// Draws the receipt as a picture. A plain canvas, so there is no extra package
// and nothing is sent anywhere. The colors are fixed: paper is white at night too.

const WIDTH = 540;
/** Phones show two or three real pixels for one, so draw it bigger. */
const SCALE = 2;
const PAPER = { left: 36, width: WIDTH - 72, top: 40 };
const PAD = 34;
const INK = "#0f172a";
const SOFT = "#526077";
const BLUE = "#155dfc";
const TOOTH = 12;

const MARK =
  "M8 16H9Q10 16 10 17V22A8 8 0 0 1 2 30H1Q0 30 0 29V24A8 8 0 0 1 8 16ZM20 8H21Q22 8 22 9V22A8 8 0 0 1 14 30H13Q12 30 12 29V16A8 8 0 0 1 20 8ZM32 0H33Q34 0 34 1V22A8 8 0 0 1 26 30H25Q24 30 24 29V8A8 8 0 0 1 32 0Z";

export async function drawReceipt(canvas: HTMLCanvasElement, receipt: Receipt) {
  const css = getComputedStyle(document.body);
  const sans = css.getPropertyValue("--font-dm-sans").trim() || "sans-serif";
  const serif = css.getPropertyValue("--font-dm-serif").trim() || "serif";
  await Promise.all([
    document.fonts.load(`600 20px ${sans}`),
    document.fonts.load(`500 16px ${sans}`),
    document.fonts.load(`40px ${serif}`),
  ]).catch(() => {});
  const ctx = canvas.getContext("2d")!;
  const left = PAPER.left + PAD;
  const right = PAPER.left + PAPER.width - PAD;
  const middle = WIDTH / 2;

  /** Runs twice: once to learn the height, once to draw. */
  const content = (draw: boolean): number => {
    let y = PAPER.top + 40;
    const text = (value: string, x: number, font: string, color = INK, align: CanvasTextAlign = "left") => {
      if (!draw) return;
      ctx.font = font;
      ctx.fillStyle = color;
      ctx.textAlign = align;
      ctx.fillText(value, x, y);
    };
    const dashes = () => {
      y += 22;
      if (draw) {
        ctx.strokeStyle = "#94a3b8";
        ctx.lineWidth = 2;
        ctx.setLineDash([7, 6]);
        ctx.beginPath();
        ctx.moveTo(left, y);
        ctx.lineTo(right, y);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      y += 12;
    };

    if (draw) {
      ctx.save();
      ctx.translate(middle - 26, y - 14);
      ctx.scale(1.55, 1.55);
      ctx.fillStyle = BLUE;
      ctx.fill(new Path2D(MARK));
      ctx.restore();
    }
    y += 78;
    text(copy.resibo.title, middle, `40px ${serif}`, INK, "center");
    y += 32;
    text(receipt.period, middle, `500 18px ${sans}`, SOFT, "center");
    dashes();
    for (const item of receipt.items) {
      y += 32;
      ctx.font = `600 20px ${sans}`;
      const price = ctx.measureText(item.amount).width;
      text(item.amount, right, ctx.font, INK, "right");
      for (const line of wrap(ctx, item.name, right - left - price - 20)) {
        text(line, left, `600 20px ${sans}`);
        y += 24;
      }
      text(item.detail, left, `500 16px ${sans}`, SOFT);
    }
    dashes();
    y += 38;
    text(copy.resibo.total, left, `32px ${serif}`);
    text(receipt.total, right, `700 30px ${sans}`, BLUE, "right");
    y += 8;
    for (const fact of receipt.facts) {
      y += 25;
      text(fact, left, `500 16px ${sans}`, SOFT);
    }
    dashes();
    y += 10;
    for (const line of receipt.thanks) {
      y += 27;
      text(line, middle, `600 19px ${sans}`, INK, "center");
    }
    y += 26;
    if (draw) barcode(ctx, left, y, right - left);
    y += 58 + 26;
    text(copy.resibo.fine, middle, `500 14px ${sans}`, SOFT, "center");
    y += 21;
    text(copy.resibo.made, middle, `500 14px ${sans}`, SOFT, "center");
    return y + 30;
  };

  const bottom = content(false);
  canvas.width = WIDTH * SCALE;
  canvas.height = (bottom + PAPER.top + TOOTH) * SCALE;
  ctx.scale(SCALE, SCALE);
  ctx.fillStyle = BLUE;
  ctx.fillRect(0, 0, WIDTH, bottom + PAPER.top + TOOTH);
  ctx.fillStyle = "#0f3fae";
  paper(ctx, bottom, 8);
  ctx.fillStyle = "#ffffff";
  paper(ctx, bottom, 0);
  content(true);
}

function wrap(ctx: CanvasRenderingContext2D, value: string, width: number): string[] {
  const lines = [""];
  for (const word of value.split(" ")) {
    const longer = `${lines.at(-1)} ${word}`.trim();
    if (ctx.measureText(longer).width <= width || lines.at(-1) === "") lines[lines.length - 1] = longer;
    else lines.push(word);
  }
  return lines;
}

/** Torn at the top and the bottom. */
function paper(ctx: CanvasRenderingContext2D, bottom: number, down: number) {
  const { left, width, top } = PAPER;
  const teeth = Math.round(width / (TOOTH * 2));
  const step = width / teeth;
  ctx.beginPath();
  ctx.moveTo(left, top + down);
  for (let i = 0; i < teeth; i++) {
    ctx.lineTo(left + step * (i + 0.5), top - TOOTH * 0.7 + down);
    ctx.lineTo(left + step * (i + 1), top + down);
  }
  ctx.lineTo(left + width, bottom + down);
  for (let i = teeth; i > 0; i--) {
    ctx.lineTo(left + step * (i - 0.5), bottom + TOOTH * 0.7 + down);
    ctx.lineTo(left + step * (i - 1), bottom + down);
  }
  ctx.fill();
}

/** Only a picture of a barcode. It holds no data. */
function barcode(ctx: CanvasRenderingContext2D, x: number, y: number, width: number) {
  ctx.fillStyle = INK;
  const bars = [3, 1, 2, 1, 1, 3, 1, 2, 4, 1, 1, 2, 3, 1, 1, 1, 2, 2, 1, 4, 1, 3, 2, 1, 1, 2, 1, 3, 3, 1, 2, 1, 4, 2, 1, 1, 1, 2, 3];
  const unit = width / bars.reduce((sum, b) => sum + b, 0);
  let at = x;
  bars.forEach((bar, i) => {
    if (i % 2 === 0) ctx.fillRect(at, y, bar * unit, 58);
    at += bar * unit;
  });
}
