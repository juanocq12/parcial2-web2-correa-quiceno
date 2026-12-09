import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calcularMulta } from '../src/calcular.js';

test('cobra mil pesos por cada periodo completo de 24 horas', () => {
  const limite = new Date('2026-12-01T10:00:00.000Z');
  assert.deepEqual(
    calcularMulta(4, limite, new Date('2026-12-02T09:59:59.999Z')),
    { prestamoId: 4, diasMora: 0, valor: 0 }
  );
  assert.deepEqual(
    calcularMulta(4, limite, new Date('2026-12-02T10:00:00.000Z')),
    { prestamoId: 4, diasMora: 1, valor: 1000 }
  );
  assert.deepEqual(
    calcularMulta(4, limite, new Date('2026-12-03T10:00:00.000Z')),
    { prestamoId: 4, diasMora: 2, valor: 2000 }
  );
});
