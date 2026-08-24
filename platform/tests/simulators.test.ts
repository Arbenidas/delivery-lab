import { describe, expect, it } from 'vitest';
import {
  appendCommit,
  dockerCache,
  releaseIdentity,
  revisionName,
  topologicalJobs,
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
});
