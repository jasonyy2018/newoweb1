import * as THREE from 'three';

const UI_FONT =
    '500 28px system-ui, -apple-system, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
const MONO_FONT = '600 38px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

function roundRect(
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
    ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r);
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h);
    ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
}

/** Circular numbered badge drawn to a canvas texture (used on 3D sprites). */
export function createNumberTexture(num: number): THREE.CanvasTexture {
    const size = 96;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx) {
        ctx.beginPath();
        ctx.arc(48, 48, 40, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(8,10,14,0.72)';
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = MONO_FONT;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(num), 48, 50);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
}

/** Rounded pill label drawn to a canvas texture; returns aspect ratio for sizing. */
export function createPillTexture(
    text: string,
    opts?: { dot?: boolean }
): { texture: THREE.CanvasTexture; aspect: number } {
    const fontSize = 28;
    const measureCanvas = document.createElement('canvas');
    const mctx = measureCanvas.getContext('2d');
    let textWidth = text.length * fontSize;
    if (mctx) {
        mctx.font = UI_FONT;
        textWidth = Math.ceil(mctx.measureText(text).width);
    }
    const padX = 22;
    const dotW = opts?.dot ? 18 : 0;
    const height = 56;
    const width = Math.min(720, textWidth + padX * 2 + dotW);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (ctx) {
        roundRect(ctx, 2, 2, width - 4, height - 4, (height - 4) / 2);
        ctx.fillStyle = 'rgba(8,10,14,0.72)';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = 'rgba(255,255,255,0.16)';
        ctx.stroke();

        let tx = padX;
        if (opts?.dot) {
            ctx.beginPath();
            ctx.arc(padX + 5, height / 2, 5, 0, Math.PI * 2);
            ctx.fillStyle = '#ff7a00';
            ctx.fill();
            tx += dotW;
        }
        ctx.font = UI_FONT;
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, tx, height / 2 + 1);
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    return { texture, aspect: width / height };
}
