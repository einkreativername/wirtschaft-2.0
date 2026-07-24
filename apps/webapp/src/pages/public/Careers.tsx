import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../components/ui/card.js';
import { Badge } from '../../components/ui/badge.js';
import { Button } from '../../components/ui/button.js';
import { publicContent } from '../../content/public/content.js';

const c = publicContent.careers;

export function CareersPage() {
  return (
    <div className="container mx-auto px-4 py-12 max-w-3xl" data-testid="page-careers">
      <h1 className="text-4xl font-bold mb-4">{c.title}</h1>
      <p className="text-muted-foreground mb-10">{c.intro}</p>
      <h2 className="text-2xl font-semibold mb-4">Offene Stellen</h2>
      <div className="space-y-4">
        {c.jobs.map((job) => (
          <Card key={job.title}>
            <CardHeader>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <CardTitle>{job.title}</CardTitle>
                  <CardDescription className="mt-1 flex flex-wrap gap-3">
                    <span className="inline-flex items-center gap-1">
                      <span className="material-symbols-outlined text-sm">location_on</span>
                      {job.location}
                    </span>
                    <Badge variant="outline">{job.type}</Badge>
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">{job.desc}</p>
              <Button asChild size="sm">
                <a href="mailto:careers@wirtschaft.local?subject=Bewerbung">Bewerben</a>
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
      <p className="text-sm text-muted-foreground mt-8">{c.cta}</p>
    </div>
  );
}
