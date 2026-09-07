import { describe, expect, it } from 'vitest';
import {
  appendCommit,
  architectureTradeoffs,
  dockerCache,
  httpCategory,
  releaseIdentity,
  revisionName,
  topologicalJobs,
  verifyJwtExpiry,
  flutterFlexCalculation,
} from '../src/lib/simulators';

describe('modelos deterministas', () => {
  it('conserva el padre al añadir un commit', () => {
    expect(appendCommit([{ id: 'c1', branch: 'main' }], 'main')).toEqual([
      { id: 'c1', branch: 'main' },
      { id: 'c2', parent: 'c1', branch: 'main' },
    ]);
  });
  it('ordena un DAG por needs', () => {
    expect(topologicalJobs({ deploy: ['image'], image: ['test'], test: [] })).toEqual([
      'test',
      'image',
      'deploy',
    ]);
  });
  it('rechaza ciclos en un workflow', () => {
    expect(() => topologicalJobs({ a: ['b'], b: ['a'] })).toThrow(/ciclo/);
  });
  it('invalida una capa y todas las posteriores', () => {
    expect(dockerCache(2, 5)).toEqual(['cached', 'cached', 'rebuilt', 'rebuilt', 'rebuilt']);
  });
  it('distingue identidades de release', () => {
    expect(releaseIdentity('abc', 'sha256:def', 'api-00001', 'v1.0.0')).toEqual({
      sha: 'abc',
      digest: 'sha256:def',
      revision: 'api-00001',
      tag: 'v1.0.0',
    });
    expect(revisionName('api', 17)).toBe('api-00017');
  });
  it('clasifica códigos de estado HTTP semánticamente', () => {
    expect(httpCategory(200)).toBe('success');
    expect(httpCategory(201)).toBe('success');
    expect(httpCategory(301)).toBe('redirect');
    expect(httpCategory(401)).toBe('client_error');
    expect(httpCategory(404)).toBe('client_error');
    expect(httpCategory(500)).toBe('server_error');
  });
  it('valida la expiración de tokens JWT', () => {
    const now = 1700000000;
    expect(verifyJwtExpiry(now + 3600, now)).toBe(true);
    expect(verifyJwtExpiry(now - 100, now)).toBe(false);
  });
  it('identifica antipatrones de arquitectura', () => {
    const antipattern = architectureTradeoffs('microservices', 'sync-http');
    expect(antipattern.isDistributedSyncAntipattern).toBe(true);
    expect(antipattern.recommended).toBe(false);

    const modular = architectureTradeoffs('modular-monolith', 'in-memory');
    expect(modular.isSimpleAndResilient).toBe(true);
    expect(modular.recommended).toBe(true);
  });
  it('calcula la distribución de ancho flex y detecta overflow en Flutter', () => {
    const items = [
      { id: 'icon', name: 'Icon', fixedWidth: 40 },
      { id: 'title', name: 'Title (Expanded)', flex: 2 },
      { id: 'badge', name: 'Badge (Expanded)', flex: 1 },
    ];
    // Container width 340 -> remaining = 300 -> flex total 3 -> title: 200, badge: 100
    const result = flutterFlexCalculation(items, 340);
    expect(result.isOverflowing).toBe(false);
    expect(result.computedWidths['icon']).toBe(40);
    expect(result.computedWidths['title']).toBe(200);
    expect(result.computedWidths['badge']).toBe(100);

    // Overflow case: fixed items exceed container width
    const overflowItems = [
      { id: 'a', name: 'Card 1', fixedWidth: 200 },
      { id: 'b', name: 'Card 2', fixedWidth: 200 },
    ];
    const overflowResult = flutterFlexCalculation(overflowItems, 300);
    expect(overflowResult.isOverflowing).toBe(true);
    expect(overflowResult.overflow).toBe(100);
  });
});
