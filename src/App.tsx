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
  const [mensagem, setMensagem] = useState<string | null>(null);

  // Evita que um clique rápido/lento sobrescreva a seleção mais recente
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
      setMensagem('Erro ao montar a moldura.');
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
    if (moldura.id === molduraId && confirmacao) return;
    setMolduraId(moldura.id);

    if (confirmacao) {
      await renderizarComMoldura(confirmacao.fotos, moldura);
    }
  }

  async function confirmarEImprimir() {
    if (!confirmacao) return;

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
      setMensagem('Tirinha enviada para a fila de impressão da Epson L3250!');
    } catch (err) {
      console.error(err);
      setMensagem('Falha ao enviar para impressão. Tente novamente.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <main style={{ fontFamily: 'system-ui, sans-serif', padding: 16, maxWidth: 480, margin: '0 auto' }}>
      <h1>Cabine de Fotos — Natal</h1>

      {mensagem && <p>{mensagem}</p>}
      {montando && <p>Montando moldura 50×150 mm...</p>}

      {!confirmacao && !montando && (
        <div style={{ display: 'grid', gap: 16 }}>
          <SeletorMolduras
            selecionadaId={molduraId}
            disabled={enviando}
            onSelect={(moldura) => void handleSelecionarMoldura(moldura)}
          />
          <CabineCameraLivre onComplete={(fotos) => void handleFotosCompletas(fotos)} />
        </div>
      )}

      {confirmacao && (
        <div style={{ display: 'grid', gap: 12, justifyItems: 'center' }}>
          <SeletorMolduras
            selecionadaId={molduraId}
            disabled={montando || enviando}
            onSelect={(moldura) => void handleSelecionarMoldura(moldura)}
          />

          <img
            src={confirmacao.previewUrl}
            alt="Prévia da tirinha 50x150mm"
            style={{ width: 220, height: 'auto', borderRadius: 8, border: '1px solid #ddd' }}
          />

          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              disabled={enviando || montando}
              onClick={() => setConfirmacao(null)}
            >
              Refazer fotos
            </button>
            <button
              type="button"
              disabled={enviando || montando}
              onClick={() => void confirmarEImprimir()}
            >
              {enviando ? 'Enviando...' : 'Confirmar e imprimir'}
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
