export interface SlotConfig {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface MolduraOption {
  id: string;
  nome: string;
  url?: string;
}

// 50x150 mm em 300 DPI
export const STRIP_WIDTH = 591;
export const STRIP_HEIGHT = 1772;

// 3 fotos de 390px de altura, deixando área livre na base (1300..1772) para a moldura[cite: 4]
export const SLOTS: [SlotConfig, SlotConfig, SlotConfig] = [
  { x: 40, y: 70, w: 511, h: 390 },
  { x: 40, y: 490, w: 511, h: 390 },
  { x: 40, y: 910, w: 511, h: 390 },
];

import { supabase } from '../lib/supabase';

function urlMolduraSupabase(arquivo: string): string | undefined {
  if (!supabase) return undefined;
  return supabase.storage.from('molduras').getPublicUrl(arquivo).data.publicUrl;
}

export const MOLDURAS: MolduraOption[] = [
  { id: 'm1', nome: 'Clássica Natal', url: urlMolduraSupabase('moldura-1.png') },
  { id: 'm2', nome: 'Pinheiros', url: urlMolduraSupabase('moldura-2.png') },
  { id: 'm3', nome: 'Dourada', url: urlMolduraSupabase('moldura-3.png') },
  { id: 'm4', nome: 'Neve', url: urlMolduraSupabase('moldura-4.png') },
  { id: 'm5', nome: 'Minimalista', url: urlMolduraSupabase('moldura-5.png') },
  { id: 'none', nome: 'Sem moldura' },
];

function carregarImagem(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Falha ao carregar imagem: ${src}`));
    img.src = src;
  });
}

function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
): void {
  const imgRatio = img.width / img.height;
  const slotRatio = w / h;

  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;

  if (imgRatio > slotRatio) {
    sw = img.height * slotRatio;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / slotRatio;
    sy = (img.height - sh) / 2;
  }

  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

export async function montarTirinha(
  fotos: [string, string, string],
  molduraPngUrl?: string
): Promise<{ previewUrl: string; blob: Blob }> {
  const canvas = document.createElement('canvas');
  canvas.width = STRIP_WIDTH;
  canvas.height = STRIP_HEIGHT;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Contexto 2D indisponível');
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, STRIP_WIDTH, STRIP_HEIGHT);

  for (let i = 0; i < 3; i += 1) {
    const img = await carregarImagem(fotos[i]);
    const slot = SLOTS[i];
    drawImageCover(ctx, img, slot.x, slot.y, slot.w, slot.h);
  }

  if (molduraPngUrl) {
    const moldura = await carregarImagem(molduraPngUrl);
    ctx.drawImage(moldura, 0, 0, STRIP_WIDTH, STRIP_HEIGHT);
  } else {
    ctx.fillStyle = '#991B1B';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Natal 2026', STRIP_WIDTH / 2, 1550);
  }

  const previewUrl = canvas.toDataURL('image/png');
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => {
      if (!b) {
        reject(new Error('Falha ao gerar PNG da tirinha'));
        return;
      }
      resolve(b);
    }, 'image/png');
  });

  return { previewUrl, blob };
}
