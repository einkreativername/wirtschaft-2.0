import { describe, it, expect } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useTranslation } from 'react-i18next';
import '../config.js';

describe('i18n config', () => {
  it('initializes with de as default', () => {
    const { result } = renderHook(() => useTranslation());
    expect(result.current.t('app.name')).toBe('WIRtschaft');
  });

  it('has nested key translation', () => {
    const { result } = renderHook(() => useTranslation());
    expect(result.current.t('nav.discover')).toBe('Entdecken');
  });
});
