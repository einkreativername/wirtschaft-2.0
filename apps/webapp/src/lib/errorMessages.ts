/**
 * errorMessages.ts — W13-1 — Code → Human-Text-Mapping für API-Errors.
 *
 * Statt technische Codes ("UNAUTHORIZED", "Failed to fetch") im UI zu zeigen,
 * mappt diese Funktion bekannte Codes auf freundliche deutsche Texte.
 *
 * Usage:
 *   const message = getHumanErrorMessage(error);
 */

const MESSAGE_MAP: Record<string, { title: string; description: string }> = {
  UNAUTHORIZED: {
    title: 'Anmeldung erforderlich',
    description: 'Bitte melde dich an, um fortzufahren.',
  },
  FORBIDDEN: {
    title: 'Keine Berechtigung',
    description: 'Du hast keine Berechtigung für diese Aktion.',
  },
  NOT_FOUND: {
    title: 'Nicht gefunden',
    description: 'Diese Ressource wurde nicht gefunden.',
  },
  RATE_LIMITED: {
    title: 'Zu viele Anfragen',
    description: 'Bitte warte einen Moment, bevor du es erneut versuchst.',
  },
  NETWORK_ERROR: {
    title: 'Verbindung fehlgeschlagen',
    description: 'Bist du online? Wir konnten den Server nicht erreichen.',
  },
  VALIDATION: {
    title: 'Eingabe ungültig',
    description: 'Bitte überprüfe deine Eingaben.',
  },
  CONFLICT: {
    title: 'Konflikt',
    description: 'Diese Aktion steht im Konflikt mit dem aktuellen Zustand.',
  },
  SERVER_ERROR: {
    title: 'Server-Fehler',
    description: 'Der Server hat einen Fehler gemeldet. Bitte versuche es später erneut.',
  },
};

const DEFAULT_MESSAGE = {
  title: 'Ein Fehler ist aufgetreten',
  description: 'Bitte versuche es erneut.',
};

export interface HumanErrorMessage {
  title: string;
  description: string;
  code: string;
}

/**
 * Liefert eine menschlich-lesbare Fehlermeldung für einen API-Error.
 * Erkennt: ApiError-Instanzen, Network-Errors, fetch-Failures, generische Errors.
 */
export function getHumanErrorMessage(err: unknown): HumanErrorMessage {
  // 1. Network-Failure (fetch wirft TypeError bei Netzwerkfehler)
  if (err instanceof TypeError && err.message.toLowerCase().includes('fetch')) {
    return { ...MESSAGE_MAP.NETWORK_ERROR, code: 'NETWORK_ERROR' };
  }
  if (err instanceof Error && err.name === 'NetworkError') {
    return { ...MESSAGE_MAP.NETWORK_ERROR, code: 'NETWORK_ERROR' };
  }

  // 2. ApiError (code-basiert)
  if (typeof err === 'object' && err !== null && 'code' in err && 'status' in err) {
    const apiErr = err as { code: string; status: number; message: string };
    const mapped = MESSAGE_MAP[apiErr.code];
    if (mapped) return { ...mapped, code: apiErr.code };

    // 5xx → SERVER_ERROR
    if (apiErr.status >= 500) {
      return { ...MESSAGE_MAP.SERVER_ERROR, code: apiErr.code };
    }
    return { ...DEFAULT_MESSAGE, code: apiErr.code };
  }

  // 3. Generischer Error
  return { ...DEFAULT_MESSAGE, code: 'UNKNOWN' };
}
