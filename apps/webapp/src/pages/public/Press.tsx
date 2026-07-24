import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card.js';
import { publicContent } from '../../content/public/content.js';

const c = publicContent.press;

export function PressPage() {
  return (
    <div className="container mx-auto px-4 py-12 max-w-3xl" data-testid="page-press">
      <h1 className="text-4xl font-bold mb-4">{c.title}</h1>
      <p className="text-muted-foreground mb-8">{c.intro}</p>
      <p className="mb-8">
        Kontakt:{' '}
        <a className="text-primary underline" href={`mailto:${c.contact}`}>
          {c.contact}
        </a>
      </p>
      <h2 className="text-xl font-semibold mb-3">Pressekit</h2>
      <ul className="list-disc pl-5 text-sm text-muted-foreground space-y-1 mb-10">
        {c.kit.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <h2 className="text-xl font-semibold mb-4">Mitteilungen</h2>
      <div className="space-y-4">
        {c.releases.map((r) => (
          <Card key={r.title}>
            <CardHeader>
              <p className="text-xs text-muted-foreground">{r.date}</p>
              <CardTitle className="text-lg">{r.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">{r.body}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
