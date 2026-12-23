import { supabase } from '../lib/supabase';

export interface SlotConfig {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type LayoutModo = 'tirinha' | 'dupla70';

export interface MolduraOption {
  id: string;
  nome: string;
  layouts: LayoutModo[];
  url?: string;
}

export interface LayoutConfig {
  id: LayoutModo;
  label: string;
  width: number;
  height: number;
  photoCount: 2 | 3;
  slots: SlotConfig[];
  defaultMolduraId: string;
  fallbackText: string;
  fallbackTextY: number;
}

// 50x150 mm em 300 DPI
export const STRIP_WIDTH = 591;
export const STRIP_HEIGHT = 1772;

// 150x100 mm (4x6 paisagem) em 300 DPI para 2 fotos de 70x70 mm + rodapé
export const DUPLA_70_WIDTH = 1800;
export const DUPLA_70_HEIGHT = 1200;

export const SLOTS: [SlotConfig, SlotConfig, SlotConfig] = [
  { x: 32, y: 70, w: 530, h: 400 },
  { x: 32, y: 490, w: 530, h: 400 },
  { x: 32, y: 910, w: 530, h: 400 },
];

export const SLOTS_DUPLA_70: [SlotConfig, SlotConfig] = [
  { x: 40, y: 55, w: 850, h: 850 },
  { x: 940, y: 55, w: 850, h: 850 },
];

function urlMolduraSupabase(arquivo: string): string | undefined {
  if (!supabase) return undefined;
  return supabase.storage.from('molduras').getPublicUrl(arquivo).data.publicUrl;
}

export const MOLDURAS: MolduraOption[] = [
  { id: 'm1', nome: 'Clássica Natal - Vermelha', layouts: ['tirinha'], url: urlMolduraSupabase('moldura-tirinha-1.png') },
  { id: 'm2', nome: 'Clássica Natal - Verde', layouts: ['tirinha'], url: urlMolduraSupabase('moldura-tirinha-2.png') },
  { id: 'm3', nome: 'Clássica Natal - Branca', layouts: ['tirinha'], url: urlMolduraSupabase('moldura-tirinha-3.png') },
  { id: 'm4', nome: 'Simples', layouts: ['tirinha'], url: urlMolduraSupabase('moldura-tirinha-4.png') },
  { id: 'm5', nome: 'Simples - Nascimento Jesus', layouts: ['tirinha'], url: urlMolduraSupabase('moldura-tirinha-5.png') },
  { id: 'd1', nome: 'Clássica Natal - Vermelha', layouts: ['dupla70'], url: urlMolduraSupabase('moldura-dupla-1.png') },
  { id: 'd2', nome: 'Clássica Natal - Verde', layouts: ['dupla70'], url: urlMolduraSupabase('moldura-dupla-2.png') },
  { id: 'd3', nome: 'Simples - Nascimento Jesus', layouts: ['dupla70'], url: urlMolduraSupabase('moldura-dupla-3.png') },
  { id: 'none', nome: 'Sem moldura', layouts: ['tirinha'] },
];

export const LAYOUTS: Record<LayoutModo, LayoutConfig> = {
  tirinha: {
    id: 'tirinha',
    label: 'Tirinha 50×150 mm (3 fotos)',
    width: STRIP_WIDTH,
    height: STRIP_HEIGHT,
    photoCount: 3,
    slots: SLOTS,
    defaultMolduraId: 'm1',
    fallbackText: 'Natal 2026',
    fallbackTextY: 1550,
  },
  
  dupla70: {
    id: 'dupla70',
    label: 'Dupla 70×70 mm (2 fotos)',
    width: DUPLA_70_WIDTH,
    height: DUPLA_70_HEIGHT,
    photoCount: 2,
    slots: SLOTS_DUPLA_70,
    defaultMolduraId: 'd1',
    fallbackText: 'Feliz Natal 2026',
    fallbackTextY: 1065,
  },
};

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

export async function montarLayout(
  layout: LayoutModo,
  fotos: string[],
  molduraPngUrl?: string
): Promise<{ previewUrl: string; blob: Blob }> {
  const config = LAYOUTS[layout];

  if (fotos.length !== config.photoCount) {
    throw new Error(`Layout ${layout} exige ${config.photoCount} fotos, recebeu ${fotos.length}.`);
  }

  const canvas = document.createElement('canvas');
  canvas.width = config.width;
  canvas.height = config.height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Contexto 2D indisponível');
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, config.width, config.height);

  for (let i = 0; i < config.slots.length; i += 1) {
    const img = await carregarImagem(fotos[i]);
    const slot = config.slots[i];
    drawImageCover(ctx, img, slot.x, slot.y, slot.w, slot.h);
  }

  if (molduraPngUrl) {
    const moldura = await carregarImagem(molduraPngUrl);
    ctx.drawImage(moldura, 0, 0, config.width, config.height);
  } else {
    ctx.fillStyle = '#991B1B';
    ctx.font = layout === 'dupla70' ? 'bold 54px sans-serif' : 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(config.fallbackText, config.width / 2, config.fallbackTextY);
  }

  const previewUrl = canvas.toDataURL('image/png');
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => {
      if (!b) {
        reject(new Error('Falha ao gerar PNG da composição'));
        return;
      }
      resolve(b);
    }, 'image/png');
  });

  return { previewUrl, blob };
}

export async function montarTirinha(
  fotos: [string, string, string],
  molduraPngUrl?: string
): Promise<{ previewUrl: string; blob: Blob }> {
  return montarLayout('tirinha', fotos, molduraPngUrl);
}
