import { Button } from '../../components/ui/button.js';
import { publicContent } from '../../content/public/content.js';

const c = publicContent.community;

export function CommunityPage() {
  return (
    <div className="container mx-auto px-4 py-12 max-w-2xl" data-testid="page-community">
      <h1 className="text-4xl font-bold mb-4">{c.title}</h1>
      <p className="text-muted-foreground mb-8">{c.intro}</p>
      <div className="flex flex-col gap-3">
        {c.links.map((l) => (
          <Button key={l.label} asChild variant="outline" className="justify-start">
            <a href={l.href} {...(l.external ? { target: '_blank', rel: 'noreferrer' } : {})}>
              {l.label}
            </a>
          </Button>
        ))}
      </div>
    </div>
  );
}
