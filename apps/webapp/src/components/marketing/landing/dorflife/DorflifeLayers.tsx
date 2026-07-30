import { dorflifeContent } from '../../../../content/landing/dorflife-content.js';
import { cn } from '@/lib/cn';

const c = dorflifeContent.de;

/**
 * DorflifeLayers — Visualisiert die 4-Schichten-Architektur.
 * Jede Schicht bekommt eine eigene Karte mit Nummer, Name, Tagline, Icon und Beschreibung.
 */
export function DorflifeLayers() {
  return (
    <section
      id="dorflife-layers"
      className="container mx-auto px-4 py-16 md:py-24"
      data-testid="dorflife-layers"
    >
      <div className="max-w-3xl mx-auto text-center mb-12 space-y-3">
        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold uppercase tracking-wider">
          <span className="material-symbols-outlined text-sm">layers</span>
          Architektur
        </span>
        <h2 className="text-3xl md:text-4xl font-bold tracking-tight">{c.layers.title}</h2>
        <p className="text-muted-foreground">{c.layers.subhead}</p>
      </div>

      <div className="grid md:grid-cols-2 gap-5 max-w-5xl mx-auto">
        {c.layers.items.map((layer) => (
          <LayerCard key={layer.no} layer={layer} />
        ))}
      </div>

      {/* Architektur-Visualisierung: gestapelte Schichten */}
      <div className="mt-12 max-w-3xl mx-auto pixel-edges-corners p-6 bg-card">
        <div className="text-xs font-semibold text-center text-muted-foreground uppercase tracking-wider mb-4">
          Schichten-Stack (von oben nach unten)
        </div>
        <ol className="space-y-2">
          {c.layers.items
            .slice()
            .reverse()
            .map((layer) => (
              <li
                key={layer.no}
                className={cn(
                  'flex items-center gap-3 p-3 rounded-md border-2',
                  layer.accent === 'primary'
                    ? 'border-primary/40 bg-primary/5'
                    : 'border-accent/40 bg-accent/5',
                )}
              >
                <span
                  className={cn(
                    'shrink-0 w-8 h-8 rounded-md flex items-center justify-center font-bold text-sm',
                    layer.accent === 'primary' ? 'bg-primary text-primary-foreground' : 'bg-accent text-accent-foreground',
                  )}
                >
                  {layer.no}
                </span>
                <span className="flex-1 font-medium text-sm">{layer.name}</span>
                <span className="text-xs text-muted-foreground hidden sm:inline">{layer.tagline}</span>
              </li>
            ))}
        </ol>
      </div>
    </section>
  );
}

function LayerCard({ layer }: { layer: (typeof c.layers.items)[number] }) {
  const isAccent = layer.accent === 'accent';
  return (
    <div
      className={cn(
        'group relative p-6 rounded-2xl border-2 bg-card hover:shadow-md transition-shadow',
        isAccent ? 'border-accent/30 hover:border-accent/60' : 'border-primary/30 hover:border-primary/60',
      )}
      data-testid={`dorflife-layer-${layer.no}`}
    >
      <div className="flex items-start gap-4">
        <div
          className={cn(
            'shrink-0 w-12 h-12 rounded-lg flex items-center justify-center',
            isAccent ? 'bg-accent/15 text-accent' : 'bg-primary/15 text-primary',
          )}
        >
          <span className="material-symbols-outlined text-2xl" aria-hidden="true">
            {layer.icon}
          </span>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline gap-2 mb-1">
            <span
              className={cn(
                'text-xs font-bold uppercase tracking-wider',
                isAccent ? 'text-accent' : 'text-primary',
              )}
            >
              Schicht {layer.no}
            </span>
            <span className="text-xs text-muted-foreground">· {layer.tagline}</span>
          </div>
          <h3 className="text-lg font-bold mb-2">{layer.name}</h3>
          <p className="text-sm text-muted-foreground">{layer.desc}</p>
        </div>
      </div>
    </div>
  );
}
