import { MOLDURAS, type LayoutModo, type MolduraOption } from '../utils/stripLayout';

interface SeletorMoldurasProps {
  layout: LayoutModo;
  opcoes?: MolduraOption[];
  selecionadaId: string;
  disabled?: boolean;
  onSelect: (moldura: MolduraOption) => void;
}

export function SeletorMolduras({
  layout,
  opcoes,
  selecionadaId,
  disabled = false,
  onSelect,
}: SeletorMoldurasProps) {
  const lista = (opcoes ?? MOLDURAS).filter((m) => m.layouts.includes(layout));

  const isDupla70 = layout === 'dupla70';
  const aspectRatio = isDupla70 ? '3 / 2' : '591 / 1772';
  const columns = isDupla70 ? 'repeat(2, minmax(0, 1fr))' : 'repeat(3, minmax(0, 1fr))';

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: columns,
        gap: 10,
        width: '100%',
      }}
    >
      {lista.map((moldura) => {
        const ativa = moldura.id === selecionadaId;

        return (
          <button
            key={moldura.id}
            type="button"
            disabled={disabled}
            onClick={() => onSelect(moldura)}
            style={{
              display: 'grid',
              gap: 6,
              padding: 8,
              borderRadius: 12,
              cursor: disabled ? 'not-allowed' : 'pointer',
              background: ativa ? 'rgba(220, 38, 38, 0.18)' : 'rgba(255, 255, 255, 0.04)',
              border: ativa ? '2px solid #FBBF24' : '1px solid rgba(255, 255, 255, 0.12)',
              alignItems: 'center',
              justifyItems: 'center',
              transition: 'transform 140ms ease, border-color 140ms ease',
            }}
          >
            {moldura.url ? (
              <img
                src={moldura.url}
                alt={moldura.nome}
                loading="lazy"
                style={{
                  width: isDupla70 ? '100%' : 56,
                  maxWidth: '100%',
                  aspectRatio,
                  height: 'auto',
                  objectFit: 'contain',
                  borderRadius: 6,
                  background: '#FFFFFF',
                }}
              />
            ) : (
              <div
                style={{
                  width: isDupla70 ? '100%' : 56,
                  maxWidth: '100%',
                  aspectRatio,
                  borderRadius: 6,
                  border: '1px dashed rgba(255,255,255,0.35)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 10,
                  color: '#D1D5DB',
                  padding: 4,
                  textAlign: 'center',
                }}
              >
                Sem moldura
              </div>
            )}

            <span
              style={{
                fontSize: 11,
                fontWeight: ativa ? 700 : 500,
                color: ativa ? '#FDE68A' : '#E5E7EB',
                lineHeight: 1.2,
                textAlign: 'center',
              }}
            >
              {moldura.nome}
            </span>
          </button>
        );
      })}
    </div>
  );
}
