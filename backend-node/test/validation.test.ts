import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  isValidIsoDate,
  isValidObjectId,
  normalizeEmail,
  parseHistoryRange,
  todayInSaoPaulo,
  validateLogin,
  validateRegister,
  validateStockPayload,
} from '../src/lib/validation';

test('normalizeEmail remove espaços e converte para minúsculas', () => {
  assert.equal(normalizeEmail('  Felipe@Email.COM '), 'felipe@email.com');
  assert.equal(normalizeEmail(undefined), '');
});

test('validateRegister aceita dados válidos e normaliza', () => {
  const result = validateRegister({ name: '  Ana   Souza ', email: 'ANA@x.com', password: 'senha123' });
  assert.deepEqual(result, { ok: true, value: { name: 'Ana Souza', email: 'ana@x.com', password: 'senha123' } });
});

test('validateRegister rejeita senha fraca, e-mail inválido e nome curto', () => {
  const result = validateRegister({ name: 'A', email: 'nao-e-email', password: 'abc' });
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.ok(result.errors.name);
    assert.ok(result.errors.email);
    assert.ok(result.errors.password);
  }
  const noDigit = validateRegister({ name: 'Ana', email: 'a@b.com', password: 'somenteletras' });
  assert.equal(noDigit.ok, false);
  const tooLong = validateRegister({ name: 'Ana', email: 'a@b.com', password: 'a1' + 'x'.repeat(80) });
  assert.equal(tooLong.ok, false);
});

test('validateLogin aceita senhas antigas de 6 caracteres (compatibilidade)', () => {
  assert.equal(validateLogin({ email: 'a@b.com', password: '123456' }).ok, true);
  assert.equal(validateLogin({ email: '', password: '' }).ok, false);
  assert.equal(validateLogin({ email: 'a@b.com', password: 42 }).ok, false);
});

test('isValidIsoDate confere datas reais', () => {
  assert.equal(isValidIsoDate('2024-02-29'), true);
  assert.equal(isValidIsoDate('2023-02-29'), false);
  assert.equal(isValidIsoDate('2024-13-01'), false);
  assert.equal(isValidIsoDate('01/02/2024'), false);
});

test('isValidObjectId', () => {
  assert.equal(isValidObjectId('65a1b2c3d4e5f6a7b8c9d0e1'), true);
  assert.equal(isValidObjectId('undefined'), false);
  assert.equal(isValidObjectId(undefined), false);
});

test('validateStockPayload (criação) exige todos os campos e normaliza', () => {
  const now = new Date('2026-06-15T12:00:00Z');
  const ok = validateStockPayload(
    { ticker: ' petr4 ', name: 'Petrobras', quantity: '10', buyPrice: '35,555', purchaseDate: '2026-06-15' },
    { partial: false, now },
  );
  assert.deepEqual(ok, {
    ok: true,
    value: { ticker: 'PETR4', name: 'Petrobras', quantity: 10, buyPrice: 35.56, purchaseDate: '2026-06-15' },
  });

  const bad = validateStockPayload({ ticker: 'PE TR4', quantity: 0, buyPrice: -1, purchaseDate: '2026-06-16' }, { partial: false, now });
  assert.equal(bad.ok, false);
  if (!bad.ok) {
    assert.deepEqual(Object.keys(bad.errors).sort(), ['buyPrice', 'purchaseDate', 'quantity', 'ticker']);
    assert.match(bad.errors.purchaseDate, /futuro/);
  }
});

test('validateStockPayload (edição) valida só o que foi enviado', () => {
  const result = validateStockPayload({ quantity: 5 }, { partial: true });
  assert.deepEqual(result, { ok: true, value: { quantity: 5 } });
  const invalid = validateStockPayload({ buyPrice: 'abc' }, { partial: true });
  assert.equal(invalid.ok, false);
});

test('todayInSaoPaulo usa o fuso de Brasília', () => {
  // 02:00 UTC do dia 16 ainda é dia 15 em São Paulo (UTC-3)
  assert.equal(todayInSaoPaulo(new Date('2026-06-16T02:00:00Z')), '2026-06-15');
});

test('parseHistoryRange usa 6mo como padrão seguro', () => {
  assert.equal(parseHistoryRange('1y'), '1y');
  assert.equal(parseHistoryRange('10y'), '6mo');
  assert.equal(parseHistoryRange(undefined), '6mo');
});
