import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeHistory, symbolCandidates } from '../src/lib/marketData';

test('symbolCandidates prioriza .SA para tickers da B3', () => {
  assert.deepEqual(symbolCandidates('petr4'), ['PETR4.SA', 'PETR4']);
  assert.deepEqual(symbolCandidates('BOVA11'), ['BOVA11.SA', 'BOVA11']);
  assert.deepEqual(symbolCandidates('AAPL'), ['AAPL', 'AAPL.SA']);
  assert.deepEqual(symbolCandidates('VALE3.SA'), ['VALE3.SA']);
});

test('normalizeHistory ordena, remove nulos e deduplica datas', () => {
  const points = normalizeHistory([
    { date: new Date('2026-03-04T13:00:00Z'), close: 31.2 },
    { date: new Date('2026-03-02T13:00:00Z'), close: 30.004 },
    { date: new Date('2026-03-03T13:00:00Z'), close: null },
    { date: new Date('2026-03-04T18:00:00Z'), close: 31.5 },
    { date: 'data-invalida', close: 10 },
    { date: new Date('2026-03-05T13:00:00Z'), close: -1 },
  ]);
  assert.deepEqual(points, [
    { date: '2026-03-02', close: 30 },
    { date: '2026-03-04', close: 31.5 },
  ]);
});
