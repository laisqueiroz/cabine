import { useEffect, useRef, useState } from 'react';

interface CabineCameraLivreProps {
  photoCount: 2 | 3;
  onComplete: (fotos: string[]) => void;
}

export function CabineCameraLivre({ photoCount, onComplete }: CabineCameraLivreProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [fotos, setFotos] = useState<string[]>([]);
  const [erroCamera, setErroCamera] = useState<string | null>(null);
  const [flash, setFlash] = useState(false);

  // Reseta a captura se o usuário trocar entre Tirinha (3) e Dupla 70x70 (2)
  useEffect(() => {
    setFotos([]);
  }, [photoCount]);

  useEffect(() => {
    let ativo = true;

    async function iniciarCamera() {
      setErroCamera(null);
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: 'user',
            width: { ideal: 1280 },
            height: { ideal: 1280 },
          },
          audio: false,
        });

        if (!ativo) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
      } catch (err) {
        console.error(err);
        if (ativo) {
          setErroCamera('Não foi possível acessar a câmera. Verifique a permissão do navegador.');
        }
      }
    }

    void iniciarCamera();

    return () => {
      ativo = false;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, []);

  function capturarFrame(): string | null {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.videoWidth === 0 || video.videoHeight === 0) {
      return null;
    }

    const targetRatio = photoCount === 2 ? 1 : 511 / 390;
    const srcW = video.videoWidth;
    const srcH = video.videoHeight;
    const srcRatio = srcW / srcH;

    // Recorta o vídeo na proporção exata do slot antes de salvar
    let sx = 0;
    let sy = 0;
    let sw = srcW;
    let sh = srcH;

    if (srcRatio > targetRatio) {
      sw = srcH * targetRatio;
      sx = (srcW - sw) / 2;
    } else {
      sh = srcW / targetRatio;
      sy = (srcH - sh) / 2;
    }

    const outW = photoCount === 2 ? 1080 : 1022;
    const outH = Math.round(outW / targetRatio);

    canvas.width = outW;
    canvas.height = outH;

    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    // Espelha horizontalmente para combinar com o preview frontal
    ctx.translate(outW, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, sx, sy, sw, sh, 0, 0, outW, outH);

    return canvas.toDataURL('image/jpeg', 0.92);
  }

  function tirarFotoManual() {
    if (fotos.length >= photoCount || erroCamera) return;

    const dataUrl = capturarFrame();
    if (!dataUrl) {
      setErroCamera('Não foi possível capturar o frame da câmera. Tente novamente.');
      return;
    }

    setFlash(true);
    window.setTimeout(() => setFlash(false), 140);

    const atualizadas = [...fotos, dataUrl];
    setFotos(atualizadas);

    if (atualizadas.length === photoCount) {
      onComplete(atualizadas);
    }
  }

  function limparFotos() {
    setFotos([]);
  }

  function removerUltimaFoto() {
    setFotos((prev) => prev.slice(0, -1));
  }

  const aspectSlot = photoCount === 2 ? '1 / 1' : '511 / 390';
  const fotoAtual = Math.min(fotos.length + 1, photoCount);

  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
        <span style={{ color: '#FBBF24', fontWeight: 600 }}>
          {photoCount === 2 ? 'Enquadramento 1:1 (70×70 mm)' : 'Enquadramento da tirinha (50×150 mm)'}
        </span>
        <span style={{ color: '#D1D5DB' }}>
          {fotos.length}/{photoCount} feitas
        </span>
      </div>

      <div
        style={{
          position: 'relative',
          borderRadius: 16,
          overflow: 'hidden',
          background: '#000',
          aspectRatio: aspectSlot,
          width: '100%',
          border: '1px solid rgba(251, 191, 36, 0.25)',
        }}
      >
        {erroCamera ? (
          <div style={{ padding: 20, textAlign: 'center', color: '#FECACA', fontSize: 14 }}>
            {erroCamera}
          </div>
        ) : (
          <video
            ref={videoRef}
            playsInline
            muted
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              transform: 'scaleX(-1)',
              display: 'block',
            }}
          />
        )}

        {flash && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: '#FFFFFF',
              opacity: 0.75,
              pointerEvents: 'none',
            }}
          />
        )}
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${photoCount}, minmax(0, 1fr))`,
          gap: 8,
        }}
      >
        {Array.from({ length: photoCount }).map((_, idx) => {
          const foto = fotos[idx];
          return (
            <div
              key={idx}
              style={{
                aspectRatio: aspectSlot,
                borderRadius: 10,
                overflow: 'hidden',
                border: foto ? '2px solid #FBBF24' : '1px dashed rgba(255,255,255,0.25)',
                background: 'rgba(255,255,255,0.04)',
                display: 'grid',
                placeItems: 'center',
                fontSize: 12,
                color: '#9CA3AF',
              }}
            >
              {foto ? (
                <img
                  src={foto}
                  alt={`Foto ${idx + 1}`}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : (
                `Foto ${idx + 1}`
              )}
            </div>
          );
        })}
      </div>

      <div style={{ display: 'flex', gap: 8 }}>
        {fotos.length > 0 && (
          <>
            <button
              type="button"
              onClick={removerUltimaFoto}
              style={{
                padding: '12px 12px',
                borderRadius: 12,
                border: '1px solid rgba(255,255,255,0.2)',
                background: 'rgba(255,255,255,0.07)',
                color: '#F9FAFB',
                fontWeight: 600,
                fontSize: 13,
                cursor: 'pointer',
              }}
            >
              Desfazer
            </button>
            <button
              type="button"
              onClick={limparFotos}
              style={{
                padding: '12px 12px',
                borderRadius: 12,
                border: '1px solid rgba(255,255,255,0.2)',
                background: 'rgba(255,255,255,0.07)',
                color: '#F9FAFB',
                fontWeight: 600,
                fontSize: 13,
                cursor: 'pointer',
              }}
            >
              Limpar
            </button>
          </>
        )}

        <button
          type="button"
          disabled={Boolean(erroCamera)}
          onClick={tirarFotoManual}
          style={{
            flex: 1,
            padding: '13px 16px',
            borderRadius: 12,
            border: 'none',
            background: 'linear-gradient(135deg, #DC2626 0%, #991B1B 100%)',
            color: '#FFFFFF',
            fontWeight: 700,
            fontSize: 14,
            cursor: erroCamera ? 'not-allowed' : 'pointer',
          }}
        >
          Tirar foto {fotoAtual} de {photoCount}
        </button>
      </div>

      <canvas ref={canvasRef} style={{ display: 'none' }} />
    </div>
  );
}
