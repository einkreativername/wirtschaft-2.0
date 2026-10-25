import { describe, it, expect } from 'vitest';
import { getHumanErrorMessage } from '../errorMessages';
import { ApiError, NetworkError } from '../api';

describe('getHumanErrorMessage (W13-1)', () => {
  describe('Network-Errors', () => {
    it('maps fetch TypeError to NETWORK_ERROR message', () => {
      const err = new TypeError('Failed to fetch');
      const result = getHumanErrorMessage(err);
      expect(result.code).toBe('NETWORK_ERROR');
      expect(result.title).toBe('Verbindung fehlgeschlagen');
    });

    it('maps NetworkError instance to NETWORK_ERROR message', () => {
      const err = new NetworkError('Server unreachable');
      const result = getHumanErrorMessage(err);
      expect(result.code).toBe('NETWORK_ERROR');
    });
  });

  describe('ApiError code mapping', () => {
    it('maps UNAUTHORIZED', () => {
      const result = getHumanErrorMessage(new ApiError('Unauthorized', 401, 'UNAUTHORIZED'));
      expect(result.title).toBe('Anmeldung erforderlich');
    });

    it('maps FORBIDDEN', () => {
      const result = getHumanErrorMessage(new ApiError('Forbidden', 403, 'FORBIDDEN'));
      expect(result.title).toBe('Keine Berechtigung');
    });

    it('maps NOT_FOUND', () => {
      const result = getHumanErrorMessage(new ApiError('Not Found', 404, 'NOT_FOUND'));
      expect(result.title).toBe('Nicht gefunden');
    });

    it('maps RATE_LIMITED', () => {
      const result = getHumanErrorMessage(new ApiError('Too Many', 429, 'RATE_LIMITED'));
      expect(result.title).toBe('Zu viele Anfragen');
    });

    it('maps VALIDATION', () => {
      const result = getHumanErrorMessage(new ApiError('Validation failed', 400, 'VALIDATION'));
      expect(result.title).toBe('Eingabe ungültig');
    });

    it('maps CONFLICT', () => {
      const result = getHumanErrorMessage(new ApiError('Conflict', 409, 'CONFLICT'));
      expect(result.title).toBe('Konflikt');
    });
  });

  describe('5xx Server-Errors', () => {
    it('maps unknown code with 5xx status to SERVER_ERROR', () => {
      const result = getHumanErrorMessage(new ApiError('Database down', 503, 'SOMETHING_NEW'));
      expect(result.title).toBe('Server-Fehler');
    });

    it('maps 500 status regardless of code', () => {
      const result = getHumanErrorMessage(new ApiError('Internal', 500, 'INTERNAL'));
      expect(result.title).toBe('Server-Fehler');
    });
  });

  describe('Unknown errors', () => {
    it('returns default for unknown ApiError code', () => {
      const result = getHumanErrorMessage(new ApiError('Mystery', 418, 'IM_A_TEAPOT'));
      expect(result.title).toBe('Ein Fehler ist aufgetreten');
      expect(result.code).toBe('IM_A_TEAPOT');
    });

    it('returns default for non-Error throw', () => {
      const result = getHumanErrorMessage('just a string');
      expect(result.title).toBe('Ein Fehler ist aufgetreten');
    });

    it('returns default for null', () => {
      const result = getHumanErrorMessage(null);
      expect(result.title).toBe('Ein Fehler ist aufgetreten');
    });
  });
});
