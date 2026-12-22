import { MOLDURAS, type MolduraOption } from '../utils/stripLayout';

interface SeletorMoldurasProps {
  selecionadaId: string;
  disabled?: boolean;
  onSelect: (moldura: MolduraOption) => void;
}

export function SeletorMolduras({
  selecionadaId,
  disabled = false,
  onSelect,
}: SeletorMoldurasProps) {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
        gap: 10,
        width: '100%',
      }}
    >
      {MOLDURAS.map((moldura) => {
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
                  width: 48,
                  height: 144,
                  objectFit: 'contain',
                  borderRadius: 6,
                  background: '#FFFFFF',
                }}
              />
            ) : (
              <div
                style={{
                  width: 48,
                  height: 144,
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
