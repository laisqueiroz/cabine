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
        gap: 8,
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
              gap: 4,
              padding: 6,
              borderRadius: 8,
              cursor: disabled ? 'not-allowed' : 'pointer',
              background: ativa ? '#FEF2F2' : '#FFFFFF',
              border: ativa ? '2px solid #991B1B' : '1px solid #D1D5DB',
              alignItems: 'center',
              justifyItems: 'center',
            }}
          >
            {moldura.url ? (
              <img
                src={moldura.url}
                alt={moldura.nome}
                loading="lazy"
                style={{
                  width: 44,
                  height: 132,
                  objectFit: 'cover',
                  borderRadius: 4,
                  background: '#F3F4F6',
                }}
              />
            ) : (
              <div
                style={{
                  width: 44,
                  height: 132,
                  borderRadius: 4,
                  border: '1px dashed #9CA3AF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 10,
                  color: '#6B7280',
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
                color: ativa ? '#991B1B' : '#111827',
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
