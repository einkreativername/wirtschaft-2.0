import { Link } from 'react-router-dom';
import { Button } from '../components/ui/button.js';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card.js';

export function LandingPage() {
  return (
    <div className="container py-12 md:py-20">
      <section className="text-center max-w-3xl mx-auto">
        <h1 className="text-4xl md:text-6xl font-bold tracking-tight">
          Regional. <span className="text-primary">Direkt.</span> Lebendig.
        </h1>
        <p className="mt-6 text-lg text-muted-foreground">
          WIRtschaft verbindet Erzeuger, Handwerk und Nachfragen in deiner Region.
        </p>
        <div className="mt-8 flex flex-wrap gap-3 justify-center">
          <Button asChild size="lg">
            <Link to="/signup">Jetzt registrieren</Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link to="/discover">Karte ansehen</Link>
          </Button>
        </div>
      </section>

      <section className="mt-20 grid gap-6 md:grid-cols-3">
        <Card>
          <CardHeader>
            <span className="material-symbols-outlined text-4xl text-primary">agriculture</span>
            <CardTitle>Erzeuger</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">
              Bio-Bauern, Gärtnereien und Lebensmittelhandwerk aus deiner Region.
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <span className="material-symbols-outlined text-4xl text-primary">carpenter</span>
            <CardTitle>Handwerk</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">
              Tischler, Schlosser, Hausverwaltungen und mehr — lokal gefunden werden.
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <span className="material-symbols-outlined text-4xl text-primary">apartment</span>
            <CardTitle>Gemeinden</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">
              Verwaltungen vernetzen sich mit regionalen Anbietern und stärken die Wirtschaft.
            </p>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
