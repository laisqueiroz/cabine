import { useEffect, useRef, useState } from 'react';
import { SLOTS } from '../utils/stripLayout';

interface Props {
  onComplete: (fotos: [string, string, string]) => void;
}

export function CabineCameraLivre({ onComplete }: Props) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [fotos, setFotos] = useState<(string | null)[]>([null, null, null]);
  const [slotAtivo, setSlotAtivo] = useState<number>(0);
  const [erroCamera, setErroCamera] = useState<string | null>(null);

  useEffect(() => {
    let stream: MediaStream | null = null;

    async function iniciarCamera() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: 'user',
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
      } catch {
        setErroCamera('Não foi possível acessar a câmera. Permita o acesso no navegador.');
      }
    }

    void iniciarCamera();

    return () => {
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  function capturarSlot() {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;

    const slot = SLOTS[slotAtivo];
    const targetRatio = slot.w / slot.h;
    const vw = video.videoWidth;
    const vh = video.videoHeight;
    const videoRatio = vw / vh;

    let sx = 0;
    let sy = 0;
    let sw = vw;
    let sh = vh;

    if (videoRatio > targetRatio) {
      sw = vh * targetRatio;
      sx = (vw - sw) / 2;
    } else {
      sh = vw / targetRatio;
      sy = (vh - sh) / 2;
    }

    const canvas = document.createElement('canvas');
    canvas.width = slot.w;
    canvas.height = slot.h;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, sx, sy, sw, sh, 0, 0, slot.w, slot.h);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    const proximoEstado = fotos.map((f, idx) => (idx === slotAtivo ? dataUrl : f));
    setFotos(proximoEstado);

    const proximoVazio = proximoEstado.findIndex((f, idx) => idx !== slotAtivo && f === null);
    if (proximoVazio !== -1) {
      setSlotAtivo(proximoVazio);
    }
  }

  if (erroCamera) {
    return <p>{erroCamera}</p>;
  }

  const slotAtual = SLOTS[slotAtivo];
  const todasProntas = fotos.every((f): f is string => f !== null);

  return (
    <div style={{ maxWidth: 420, margin: '0 auto', display: 'grid', gap: 12 }}>
      <div>
        <strong>Foto {slotAtivo + 1} de 3</strong> — tire no seu tempo
      </div>

      <div
        style={{
          position: 'relative',
          width: '100%',
          aspectRatio: `${slotAtual.w} / ${slotAtual.h}`,
          overflow: 'hidden',
          borderRadius: 12,
          background: '#111',
        }}
      >
        <video
          ref={videoRef}
          playsInline
          muted
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transform: 'scaleX(-1)',
          }}
        />
        <div
          style={{
            position: 'absolute',
            inset: '8%',
            border: '1px dashed rgba(255, 255, 255, 0.7)',
            borderRadius: 8,
            pointerEvents: 'none',
          }}
        />
      </div>

      <button type="button" onClick={capturarSlot}>
        {fotos[slotAtivo] ? `Refazer foto ${slotAtivo + 1}` : `Tirar foto ${slotAtivo + 1}`}
      </button>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
        {fotos.map((src, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => setSlotAtivo(idx)}
            style={{
              aspectRatio: `${SLOTS[idx].w} / ${SLOTS[idx].h}`,
              padding: 0,
              overflow: 'hidden',
              border: idx === slotAtivo ? '2px solid #b91c1c' : '1px solid #ccc',
              borderRadius: 8,
              background: '#f3f4f6',
            }}
          >
            {src ? (
              <img
                src={src}
                alt={`Foto ${idx + 1}`}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : (
              <span>Slot {idx + 1}</span>
            )}
          </button>
        ))}
      </div>

      {todasProntas && (
        <button type="button" onClick={() => onComplete(fotos as [string, string, string])}>
          Montar moldura e confirmar
        </button>
      )}
    </div>
  );
}
