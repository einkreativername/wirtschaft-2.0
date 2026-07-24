import { publicContent } from '../../content/public/content.js';
import { Button } from '../../components/ui/button.js';

const c = publicContent.helpOffline;

export function HelpOfflinePage() {
  function clearCaches() {
    if ('caches' in window) {
      void caches.keys().then((keys) => Promise.all(keys.map((k) => caches.delete(k))));
    }
    window.location.reload();
  }

  return (
    <div className="container mx-auto px-4 py-12 max-w-2xl" data-testid="page-help-offline">
      <h1 className="text-4xl font-bold mb-4">{c.title}</h1>
      <p className="text-muted-foreground mb-8">{c.intro}</p>
      <dl className="space-y-6">
        {c.items.map((item) => (
          <div key={item.q}>
            <dt className="font-semibold">{item.q}</dt>
            <dd className="text-sm text-muted-foreground mt-1">{item.a}</dd>
          </div>
        ))}
      </dl>
      <Button className="mt-8" variant="outline" onClick={clearCaches} data-testid="clear-cache">
        Cache leeren & neu laden
      </Button>
    </div>
  );
}
