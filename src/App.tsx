import { useRef, useState } from 'react';
import { CabineCameraLivre } from './components/CabineCameraLivre';
import { SeletorMolduras } from './components/SeletorMolduras';
import { MOLDURAS, montarTirinha, type MolduraOption } from './utils/stripLayout';
import { supabase } from './lib/supabase';

interface ConfirmacaoState {
  fotos: [string, string, string];
  previewUrl: string;
  blob: Blob;
}

export default function App() {
  const [molduraId, setMolduraId] = useState<string>(MOLDURAS[0].id);
  const [confirmacao, setConfirmacao] = useState<ConfirmacaoState | null>(null);
  const [montando, setMontando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [mensagem, setMensagem] = useState<{ tipo: 'ok' | 'erro'; texto: string } | null>(null);

  const renderSeqRef = useRef(0);
  const molduraAtual = MOLDURAS.find((m) => m.id === molduraId) ?? MOLDURAS[0];

  async function renderizarComMoldura(
    fotos: [string, string, string],
    moldura: MolduraOption
  ) {
    const seq = ++renderSeqRef.current;
    setMontando(true);
    setMensagem(null);

    try {
      const resultado = await montarTirinha(fotos, moldura.url);
      if (seq !== renderSeqRef.current) return;
      setConfirmacao({ fotos, ...resultado });
    } catch (err) {
      if (seq !== renderSeqRef.current) return;
      console.error(err);
      setMensagem({ tipo: 'erro', texto: 'Não foi possível montar a tirinha com essa moldura.' });
    } finally {
      if (seq === renderSeqRef.current) {
        setMontando(false);
      }
    }
  }

  async function handleFotosCompletas(fotos: [string, string, string]) {
    await renderizarComMoldura(fotos, molduraAtual);
  }

  async function handleSelecionarMoldura(moldura: MolduraOption) {
    if (!confirmacao) {
      setMolduraId(moldura.id);
      return;
    }
    if (moldura.id === molduraId) return;
    setMolduraId(moldura.id);
    await renderizarComMoldura(confirmacao.fotos, moldura);
  }

  async function confirmarEImprimir() {
    if (!confirmacao || !supabase) return;

    setEnviando(true);
    setMensagem(null);

    try {
      const fileName = `tirinha-${crypto.randomUUID()}.png`;
      const { error: uploadError } = await supabase.storage
        .from('tirinhas')
        .upload(fileName, confirmacao.blob, {
          contentType: 'image/png',
          upsert: false,
        });

      if (uploadError) throw uploadError;

      const { data: publicData } = supabase.storage
        .from('tirinhas')
        .getPublicUrl(fileName);

      const { error: insertError } = await supabase
        .from('fila_impressao')
        .insert({
          image_url: publicData.publicUrl,
          status: 'pendente',
        });

      if (insertError) throw insertError;

      setConfirmacao(null);
      setMensagem({
        tipo: 'ok',
        texto: 'Pronto! Sua tirinha foi enviada para a Epson L3250.',
      });
    } catch (err) {
      console.error(err);
      setMensagem({
        tipo: 'erro',
        texto: 'Falha ao enviar para impressão. Tente novamente.',
      });
    } finally {
      setEnviando(false);
    }
  }

  const etapaAtual = confirmacao ? 2 : 1;

  return (
    <div
      style={{
        minHeight: '100dvh',
        background: 'radial-gradient(circle at top, #2a0d12 0%, #12090b 65%, #0b0607 100%)',
        color: '#F9FAFB',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        padding: '20px 16px 36px',
      }}
    >
      <main style={{ maxWidth: 520, margin: '0 auto', display: 'grid', gap: 18 }}>
        <header
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            padding: '14px 16px',
            borderRadius: 16,
            background: 'rgba(255,255,255,0.05)',
            border: '1px solid rgba(251, 191, 36, 0.25)',
          }}
        >
          <div>
            <p style={{ margin: 0, fontSize: 11, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#FBBF24' }}>
              Edição Especial • 50×150 mm
            </p>
            <h1 style={{ margin: '2px 0 0', fontSize: 20, fontWeight: 700 }}>
              Cabine de Fotos — Natal
            </h1>
          </div>

          <div
            style={{
              display: 'flex',
              gap: 6,
              fontSize: 12,
              fontWeight: 600,
            }}
          >
            <span
              style={{
                padding: '6px 10px',
                borderRadius: 999,
                background: etapaAtual === 1 ? '#B91C1C' : 'rgba(255,255,255,0.1)',
                color: '#fff',
              }}
            >
              1. Fotos
            </span>
            <span
              style={{
                padding: '6px 10px',
                borderRadius: 999,
                background: etapaAtual === 2 ? '#B91C1C' : 'rgba(255,255,255,0.1)',
                color: '#fff',
              }}
            >
              2. Moldura
            </span>
          </div>
        </header>

        {mensagem && (
          <div
            role="status"
            style={{
              padding: '12px 14px',
              borderRadius: 12,
              fontSize: 14,
              fontWeight: 500,
              background: mensagem.tipo === 'ok' ? 'rgba(22, 163, 74, 0.18)' : 'rgba(220, 38, 38, 0.2)',
              border: `1px solid ${mensagem.tipo === 'ok' ? 'rgba(74, 222, 128, 0.45)' : 'rgba(248, 113, 113, 0.45)'}`,
              color: mensagem.tipo === 'ok' ? '#BBF7D0' : '#FECACA',
            }}
          >
            {mensagem.texto}
          </div>
        )}

        {montando && (
          <div
            style={{
              padding: 28,
              borderRadius: 18,
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(255,255,255,0.1)',
              textAlign: 'center',
              display: 'grid',
              gap: 8,
            }}
          >
            <strong style={{ fontSize: 15 }}>Aplicando moldura na sua tirinha...</strong>
            <span style={{ fontSize: 13, color: '#D1D5DB' }}>Aguarde alguns segundos.</span>
          </div>
        )}

        {!confirmacao && !montando && (
          <section
            style={{
              padding: 14,
              borderRadius: 20,
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(255,255,255,0.1)',
              boxShadow: '0 18px 40px rgba(0,0,0,0.35)',
            }}
          >
            <CabineCameraLivre onComplete={(fotos) => void handleFotosCompletas(fotos)} />
          </section>
        )}

        {confirmacao && (
          <section style={{ display: 'grid', gap: 16 }}>
            <div
              style={{
                padding: 14,
                borderRadius: 18,
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.1)',
                display: 'grid',
                gap: 10,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <strong style={{ fontSize: 14 }}>Escolha sua moldura</strong>
                <span style={{ fontSize: 12, color: '#FBBF24' }}>{molduraAtual.nome}</span>
              </div>

              <SeletorMolduras
                selecionadaId={molduraId}
                disabled={montando || enviando}
                onSelect={(moldura) => void handleSelecionarMoldura(moldura)}
              />
            </div>

            <div
              style={{
                padding: 16,
                borderRadius: 20,
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.1)',
                display: 'grid',
                gap: 14,
                justifyItems: 'center',
              }}
            >
              <img
                src={confirmacao.previewUrl}
                alt="Prévia da tirinha 50x150mm"
                style={{
                  width: 'min(260px, 72vw)',
                  height: 'auto',
                  objectFit: 'contain',
                  borderRadius: 10,
                  boxShadow: '0 14px 30px rgba(0,0,0,0.55)',
                  background: '#FFFFFF',
                }}
              />

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1.4fr',
                  gap: 10,
                  width: '100%',
                }}
              >
                <button
                  type="button"
                  disabled={enviando || montando}
                  onClick={() => {
                    setConfirmacao(null);
                    setMensagem(null);
                  }}
                  style={{
                    padding: '13px 14px',
                    borderRadius: 12,
                    border: '1px solid rgba(255,255,255,0.2)',
                    background: 'rgba(255,255,255,0.07)',
                    color: '#F9FAFB',
                    fontWeight: 600,
                    fontSize: 14,
                    cursor: enviando || montando ? 'not-allowed' : 'pointer',
                  }}
                >
                  Refazer fotos
                </button>

                <button
                  type="button"
                  disabled={enviando || montando}
                  onClick={() => void confirmarEImprimir()}
                  style={{
                    padding: '13px 16px',
                    borderRadius: 12,
                    border: 'none',
                    background: 'linear-gradient(135deg, #DC2626 0%, #991B1B 100%)',
                    color: '#FFFFFF',
                    fontWeight: 700,
                    fontSize: 14,
                    boxShadow: '0 8px 20px rgba(185, 28, 28, 0.45)',
                    cursor: enviando || montando ? 'not-allowed' : 'pointer',
                  }}
                >
                  {enviando ? 'Enviando...' : 'Confirmar e imprimir'}
                </button>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
