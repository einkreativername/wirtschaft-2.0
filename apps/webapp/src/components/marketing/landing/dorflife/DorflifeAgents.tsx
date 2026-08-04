import { dorflifeContent } from '../../../../content/landing/dorflife-content.js';
import { cn } from '@/lib/cn';

const c = dorflifeContent.de;

/**
 * DorflifeAgents — Visualisiert das 7-Dorf-Agenten-Cluster.
 * Inspiriert vom Pixel-Art-Diorama mit grünen Roboter-Agenten.
 */
export function DorflifeAgents() {
  return (
    <section
      className="relative overflow-hidden bg-muted/30 pixel-grid py-16 md:py-24"
      data-testid="dorflife-agents"
    >
      <div className="container mx-auto px-4">
        <div className="max-w-3xl mx-auto text-center mb-12 space-y-3">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold uppercase tracking-wider">
            <span className="material-symbols-outlined text-sm">smart_toy</span>
            OpenClaw
          </span>
          <h2 className="text-3xl md:text-4xl font-bold tracking-tight">{c.agents.title}</h2>
          <p className="text-muted-foreground">{c.agents.subhead}</p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 max-w-6xl mx-auto">
          {c.agents.items.map((agent, idx) => (
            <AgentCard key={agent.name} agent={agent} featured={idx === 0} />
          ))}
        </div>

        {/* Hinweis: Bürokratie in Lichtgeschwindigkeit */}
        <div className="mt-12 max-w-3xl mx-auto">
          <div className="pixel-edges-corners p-6 bg-card text-center">
            <p className="text-sm text-muted-foreground italic">
              &ldquo;Bürokratie in Lichtgeschwindigkeit. Ein asynchrones, arbeitsteiliges
              System aus spezialisierten KI-Agenten, die über Telegram orchestriert
              werden und die Verwaltung entlasten.&rdquo;
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function AgentCard({
  agent,
  featured,
}: {
  agent: (typeof c.agents.items)[number];
  featured?: boolean;
}) {
  return (
    <div
      className={cn(
        'group relative p-4 rounded-lg border bg-card hover:border-primary/60 transition-colors',
        featured && 'border-primary/50 shadow-sm',
      )}
      data-testid={`dorflife-agent-${agent.name}`}
    >
      <div className="flex items-start gap-3">
        <div
          className={cn(
            'shrink-0 w-10 h-10 rounded-md flex items-center justify-center font-mono text-sm font-bold',
            featured ? 'bg-primary text-primary-foreground' : 'bg-primary/15 text-primary',
          )}
        >
          🤖
        </div>
        <div className="flex-1 min-w-0">
          <code className="block text-sm font-bold font-mono">{agent.name}</code>
          <div className="text-xs text-muted-foreground mt-0.5">{agent.role}</div>
          <p className="text-xs mt-2 leading-snug">{agent.desc}</p>
        </div>
      </div>
      {/* Mycelium-Pulse-Indikator (Edge-Node alive) */}
      <div
        className="absolute top-3 right-3 h-2 w-2 rounded-full bg-success mycelium-pulse"
        title="Agent online"
        aria-label="Agent online"
      />
    </div>
  );
}
