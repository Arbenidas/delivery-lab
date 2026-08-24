import { describe, expect, it } from 'vitest';
import { parse, parseDocument } from 'yaml';

describe('YAML de workflows', () => {
  it('distingue mapas, listas y escalares', () => {
    expect(
      parse(`
name: CI
on: [push]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - run: ./mvnw verify
`),
    ).toEqual({
      name: 'CI',
      on: ['push'],
      jobs: {
        test: {
          'runs-on': 'ubuntu-latest',
          steps: [{ run: './mvnw verify' }],
        },
      },
    });
  });

  it('expone errores de indentación sin inventar un workflow válido', () => {
    const document = parseDocument('jobs:\n  test:\n   steps:\n      - run: true\n    broken: yes');
    expect(document.errors.length).toBeGreaterThan(0);
  });
});
