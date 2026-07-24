import { Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card.js';
import { publicContent } from '../../content/public/content.js';

const c = publicContent.blog;

export function BlogPage() {
  return (
    <div className="container mx-auto px-4 py-12 max-w-3xl" data-testid="page-blog">
      <h1 className="text-4xl font-bold mb-8">{c.title}</h1>
      <div className="space-y-4">
        {c.posts.map((p) => (
          <Card key={p.slug}>
            <CardHeader>
              <p className="text-xs text-muted-foreground">{p.date}</p>
              <CardTitle className="text-xl">
                <Link to={`/blog/${p.slug}`} className="hover:text-primary">
                  {p.title}
                </Link>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">{p.excerpt}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function BlogPostPage({ slug }: { slug: string }) {
  const post = c.posts.find((p) => p.slug === slug);
  if (!post) {
    return (
      <div className="container py-12 text-center">
        <p className="text-muted-foreground mb-4">Artikel nicht gefunden.</p>
        <Link to="/blog" className="text-primary underline">
          Zurück zum Blog
        </Link>
      </div>
    );
  }
  return (
    <article className="container mx-auto px-4 py-12 max-w-3xl" data-testid={`blog-post-${slug}`}>
      <p className="text-sm text-muted-foreground mb-2">{post.date}</p>
      <h1 className="text-4xl font-bold mb-6">{post.title}</h1>
      <p className="text-lg text-muted-foreground leading-relaxed mb-8">{post.excerpt}</p>
      <p className="text-muted-foreground">
        Vollständiger Artikel folgt. Dies ist ein Platzhalter-Post der Beta.
      </p>
      <Link to="/blog" className="inline-block mt-8 text-primary underline">
        ← Alle Artikel
      </Link>
    </article>
  );
}
