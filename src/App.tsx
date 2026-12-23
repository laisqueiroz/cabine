import { useRef, useState } from 'react';
import { CabineCameraLivre } from './components/CabineCameraLivre';
import { SeletorMolduras } from './components/SeletorMolduras';
import {
  LAYOUTS,
  MOLDURAS,
  montarLayout,
  type LayoutModo,
  type MolduraOption,
} from './utils/stripLayout';
import { supabase } from './lib/supabase';

interface ConfirmacaoState {
  layout: LayoutModo;
  fotos: string[];
  previewUrl: string;
  blob: Blob;
}

export default function App() {
  const [layout, setLayout] = useState<LayoutModo>('tirinha');
  const [molduraId, setMolduraId] = useState<string>(LAYOUTS.tirinha.defaultMolduraId);
  const [confirmacao, setConfirmacao] = useState<ConfirmacaoState | null>(null);
  const [montando, setMontando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [mensagem, setMensagem] = useState<{ tipo: 'ok' | 'erro'; texto: string } | null>(null);

  const renderSeqRef = useRef(0);

  const layoutConfig = LAYOUTS[layout];
  const moldurasDoLayout = MOLDURAS.filter((m) => m.layouts.includes(layout));
  const molduraAtual =
    moldurasDoLayout.find((m) => m.id === molduraId) ?? moldurasDoLayout[0];

  async function renderizarComMoldura(
    modo: LayoutModo,
    fotos: string[],
    moldura: MolduraOption
  ) {
    const seq = ++renderSeqRef.current;
    setMontando(true);
    setMensagem(null);

    try {
      const resultado = await montarLayout(modo, fotos, moldura.url);
      if (seq !== renderSeqRef.current) return;
      setConfirmacao({ layout: modo, fotos, ...resultado });
    } catch (err) {
      if (seq !== renderSeqRef.current) return;
      console.error(err);
      setMensagem({ tipo: 'erro', texto: 'Não foi possível montar a composição com essa moldura.' });
    } finally {
      if (seq === renderSeqRef.current) {
        setMontando(false);
      }
    }
  }

  function handleTrocarLayout(novoLayout: LayoutModo) {
    if (novoLayout === layout || montando || enviando) return;
    renderSeqRef.current += 1;
    setLayout(novoLayout);
    setMolduraId(LAYOUTS[novoLayout].defaultMolduraId);
    setConfirmacao(null);
    setMensagem(null);
  }

  async function handleFotosCompletas(fotos: string[]) {
    await renderizarComMoldura(layout, fotos, molduraAtual);
  }

  async function handleSelecionarMoldura(moldura: MolduraOption) {
    if (!confirmacao) {
      setMolduraId(moldura.id);
      return;
    }
    if (moldura.id === molduraId) return;

    setMolduraId(moldura.id);
    await renderizarComMoldura(confirmacao.layout, confirmacao.fotos, moldura);
  }

  async function confirmarEImprimir() {
    if (!confirmacao || !supabase) return;

    setEnviando(true);
    setMensagem(null);

    try {
      const prefixo = confirmacao.layout === 'dupla70' ? 'dupla70' : 'tirinha';
      const fileName = `${prefixo}-${crypto.randomUUID()}.png`;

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
        texto:
          confirmacao.layout === 'dupla70'
            ? 'Pronto! Sua composição 70×70 mm entrou na fila de impressão.'
            : 'Pronto! Sua tirinha 50×150 mm entrou na fila de impressão.',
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
      <main style={{ maxWidth: 540, margin: '0 auto', display: 'grid', gap: 18 }}>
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
              {layout === 'dupla70' ? 'Dupla 70×70 mm • 2 fotos' : 'Tirinha 50×150 mm • 3 fotos'}
            </p>
            <h1 style={{ margin: '2px 0 0', fontSize: 20, fontWeight: 700 }}>
              Cabine de Fotos
            </h1>
          </div>

          <div style={{ display: 'flex', gap: 6, fontSize: 12, fontWeight: 600 }}>
            <span
              style={{
                padding: '6px 10px',
                borderRadius: 999,
                background: etapaAtual === 1 ? '#B91C1C' : 'rgba(255,255,255,0.1)',
              }}
            >
              1. Fotos
            </span>
            <span
              style={{
                padding: '6px 10px',
                borderRadius: 999,
                background: etapaAtual === 2 ? '#B91C1C' : 'rgba(255,255,255,0.1)',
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
            <strong style={{ fontSize: 15 }}>Montando {layoutConfig.label}...</strong>
            <span style={{ fontSize: 13, color: '#D1D5DB' }}>Aguarde alguns segundos.</span>
          </div>
        )}

        {!confirmacao && !montando && (
          <section style={{ display: 'grid', gap: 14 }}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 10,
                padding: 6,
                borderRadius: 16,
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.1)',
              }}
            >
              {(['tirinha', 'dupla70'] as LayoutModo[]).map((modo) => {
                const ativo = layout === modo;
                return (
                  <button
                    key={modo}
                    type="button"
                    disabled={enviando}
                    onClick={() => handleTrocarLayout(modo)}
                    style={{
                      padding: '12px 10px',
                      borderRadius: 12,
                      border: ativo ? '2px solid #FBBF24' : '1px solid transparent',
                      background: ativo ? 'rgba(220, 38, 38, 0.24)' : 'transparent',
                      color: ativo ? '#FDE68A' : '#E5E7EB',
                      fontWeight: 700,
                      fontSize: 13,
                      cursor: enviando ? 'not-allowed' : 'pointer',
                    }}
                  >
                    {modo === 'tirinha' ? 'Tirinha (3 fotos)' : 'Dupla 70×70 (2 fotos)'}
                  </button>
                );
              })}
            </div>

            <div
              style={{
                padding: 14,
                borderRadius: 20,
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.1)',
                boxShadow: '0 18px 40px rgba(0,0,0,0.35)',
              }}
            >
              <CabineCameraLivre
                photoCount={layoutConfig.photoCount}
                onComplete={(fotos) => void handleFotosCompletas(fotos)}
              />
            </div>
          </section>
        )}

        {confirmacao && (() => {
          const moldurasConfirmacao = MOLDURAS.filter((m) =>
            m.layouts.includes(confirmacao.layout)
          );
          const molduraConfirmacaoAtual =
            moldurasConfirmacao.find((m) => m.id === molduraId) ?? moldurasConfirmacao[0];

          return (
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
                <span style={{ fontSize: 12, color: '#FBBF24' }}>{molduraConfirmacaoAtual.nome}</span>
              </div>

              <SeletorMolduras
                layout={confirmacao.layout}
                opcoes={moldurasDoLayout}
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
                alt={`Prévia ${LAYOUTS[confirmacao.layout].label}`}
                style={{
                  width: confirmacao.layout === 'dupla70' ? 'min(440px, 92vw)' : 'min(260px, 72vw)',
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
          );
        })()}
      </main>
    </div>
  );
}
