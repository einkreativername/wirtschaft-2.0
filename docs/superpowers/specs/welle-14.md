# Welle 14 Spec — Pilot-Readiness

> **Status:** In Umsetzung
> **Erstellt:** 2026-10-25
> **Spec-driven:** Spec zuerst, dann Implementation
> **Vorbedingung:** W13-1 bis W13-5 implementiert; W13-6 und GitHub-CI separat nachgezogen

## Kontext

Die Demo-Oberfläche steht, aber ein sichtbares Frontend ist noch keine pilotfähige Plattform. Für einen echten Pilotbetrieb müssen Server, Datenbank, Zahlungsweg, E-Mail, Monitoring und Wiederherstellung zusammen nachgewiesen funktionieren. Der Demo-Zugang mit Admin-Rechten muss vor diesem Betrieb abgeschaltet sein.

Festgestellter Ist-Zustand am 2026-10-25:

- Die Vercel-Webapp ist erreichbar und rendert den aktuellen Stand.
- Der produktive Login schlug fehl, weil die eingebettete API-Basis `http://localhost:3001` war.
- `https://wirtschaft-2-0-api.up.railway.app` antwortete mit Railway `404 Application not found`; diese URL ist nur ein Platzhalter.
- Railway-CLI-Zugriff ist ohne erneutes `railway login` nicht verfügbar.
- GitHub Actions startet den manuellen CI-Lauf derzeit mit `startup_failure` und ohne Jobs.
- Lokale Tests, Lint, Typecheck und Build sind grün; externe Freigaben werden davon getrennt dokumentiert.

## Ziel

Ein reproduzierbar deploybares Staging-System mit echter API, Datenbank und Redis, auf dem der komplette kritische Pilotpfad nachgewiesen wird:

1. Vier-Rollen-Login und geschützte Bereiche,
2. Produkt → Warenkorb → Checkout → Stripe-Zahlung → signierter Webhook → Bestellstatus,
3. transaktionale E-Mail mit tatsächlichem Zustellnachweis,
4. Liveness, Readiness und Error-Monitoring,
5. Backup und erfolgreicher Restore in eine leere Zieldatenbank,
6. deaktivierter Demo-Mode vor Pilotfreigabe.

## Verbindliche Gates

| Gate | Done-Kriterium und erforderlicher Nachweis |
|---|---|
| **W14-1 Deployment-Konfiguration** | Weder Production noch Staging enthalten `localhost` als öffentliche API-Basis. Build zieht die Zielumgebungsvariablen vor dem lokalen Vercel-Build. Nachweis: Request-Log und erfolgreicher Login über HTTPS. |
| **W14-2 Staging** | Eigenständiger Railway-Service mit Postgres und Redis, Migrationen erfolgreich, `/health` 200, `/health/ready` 200. CORS erlaubt ausschließlich die definierten Staging-/Production-Origins. Nachweis: Deploy-ID, HTTP-Antworten, Vier-Rollen-Smoke-Test. |
| **W14-3 Stripe E2E** | Stripe-Testmodus, Checkout mit Testkarte `4242 4242 4242 4242`, Webhook-Signaturprüfung erfolgreich, idempotente Statusaktualisierung sichtbar. Nachweis: Order-ID, Stripe-Event-ID, Datenbank-/UI-Status. Keine echte Zahlung. |
| **W14-4 E-Mail** | Verifizierter Absender und funktionierender Provider in Staging. Eine transaktionale Mail wird an ein kontrolliertes Postfach gesendet und kommt an. Nachweis: Provider-Message-ID und Postfach-Eingang. Keine Log-only-Konfiguration als Erfolg werten. |
| **W14-5 Monitoring** | Frontend- und Serverfehler erzeugen korrelierte Sentry-Events mit Release und Request-ID soweit unterstützt. Healthchecks bleiben unter Last erreichbar. Nachweis: zwei kontrollierte Testevents und Alarmierungsweg. |
| **W14-6 Backup/Restore** | Frisches Staging-Backup wird in eine separate leere Postgres-Datenbank restauriert; Tabellen-, Migrations- und Stichprobenzählung stimmen. Nachweis: Backup-Datei, Restore-Log, Vergleichswerte. Kein Restore in Production. |
| **W14-7 Demo-Mode aus** | `DEMO_MODE=0` serverseitig und `VITE_DEMO_MODE=false` clientseitig. `/signin` zeigt keinen Demo-Button; `POST /auth/demo-login` liefert 404. Demo-Admin und Demo-Sessions sind entfernt oder widerrufen. |
| **W14-8 Release-Gates** | `pnpm test`, `pnpm lint`, `pnpm typecheck`, `pnpm build` und GitHub-CI grün. Vier-Rollen-Browseraudit und W13-6 dokumentiert. Erst danach Pilotfreigabe. |

## Sicherheits- und Datenschutzconstraints

- Keine Produktionsdaten in Staging kopieren; nur synthetische Seeds verwenden.
- Keine Secrets in Git, Tickets, Screenshots, Logs oder Audit-Dokumente.
- Stripe ausschließlich im Testmodus; keine echten Kundendaten oder Karten.
- Restore nur gegen eine frische, eindeutig benannte Staging-/Testdatenbank.
- `SEED_DEMO_DATA`, Demo-Login und Demo-Banner sind keine Pilotkonfiguration.
- Production-Freigabe erfolgt erst nach erfolgreichem Staging-Nachweis.

## Architektur-Entscheidungen

### AD-14.1 Bestehende Plattform nutzen

Vercel bleibt Frontend-Host, Railway bleibt Ziel für Express/Postgres/Redis. Express-Middleware-Reihenfolge, Health-Endpunkte, Stripe-Raw-Body-Webhook, Sentry-, E-Mail- und Backup-Module werden nicht neu erfunden.

### AD-14.2 Staging vor Production

Jede externe Integration wird zuerst in Staging mit synthetischen Daten nachgewiesen. Production erhält nur denselben geprüften Commit und umgebungsspezifische Secrets.

### AD-14.3 Evidenz statt Statusbehauptung

Ein Gate ist nur mit beobachtbarem Ergebnis geschlossen: HTTP-Antwort, Testausgabe, Deploy-/Event-/Message-ID oder Restore-Vergleich. Fehlende Zugänge und externe Dienste bleiben explizit blockiert.

## Non-Goals

- Kein öffentlicher Real-Launch oder produktiver Zahlungsbetrieb.
- Kein Multi-Region-Setup, Kubernetes-Umbau oder neuer Cloud-Provider.
- Kein WCAG-AAA-Audit; W13-6 bleibt der separate WCAG-/Browser-Nachzug.
- Kein Deployment auf eine nicht vorhandene knau.me-Codebasis.

## Acceptance

- [ ] Alle acht Gates haben verlinkte, aktuelle Nachweise.
- [ ] Kein offener kritischer Fehler im Vier-Rollen-Pilotpfad.
- [ ] Demo-Mode ist server- und clientseitig nachweislich aus.
- [ ] Runbooks erlauben Deploy, Smoke-Test, Restore und Demo-Abschaltung ohne implizites Vorwissen.
- [ ] Verbleibende externe Blocker sind mit Owner und nächster Aktion dokumentiert.
