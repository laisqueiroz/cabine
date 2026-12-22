import { useState } from 'react';
import { CabineCameraLivre } from './components/CabineCameraLivre';
import { montarTirinha } from './utils/stripLayout';
import { supabase } from './lib/supabase';

interface ConfirmacaoState {
  previewUrl: string;
  blob: Blob;
}

const MOLDURA_URL = (import.meta.env.VITE_MOLDURA_URL as string | undefined) || undefined;

export default function App() {
  const [confirmacao, setConfirmacao] = useState<ConfirmacaoState | null>(null);
  const [montando, setMontando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [mensagem, setMensagem] = useState<string | null>(null);

  async function handleFotosCompletas(fotos: [string, string, string]) {
    setMensagem(null);
    setMontando(true);
    try {
      const resultado = await montarTirinha(fotos, MOLDURA_URL);
      setConfirmacao(resultado);
    } catch (err) {
      console.error(err);
      setMensagem('Erro ao montar a moldura.');
    } finally {
      setMontando(false);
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
        <CabineCameraLivre onComplete={(fotos) => void handleFotosCompletas(fotos)} />
      )}

      {confirmacao && (
        <div style={{ display: 'grid', gap: 12, justifyItems: 'center' }}>
          <img
            src={confirmacao.previewUrl}
            alt="Prévia da tirinha 50x150mm"
            style={{ width: 220, height: 'auto', borderRadius: 8, border: '1px solid #ddd' }}
          />

          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              disabled={enviando}
              onClick={() => setConfirmacao(null)}
            >
              Refazer fotos
            </button>
            <button
              type="button"
              disabled={enviando}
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
