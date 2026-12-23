import assert from "node:assert/strict";
import { balance, assets, parse, shift } from "./src/model.js";
import { toInputDate } from "./src/utils/date.js";
const rows = [
  { type: "entrada", value: 200 },
  { type: "saida", value: 100 },
  { type: "investimento", value: 100.5 },
  { type: "resgate_investimento", value: 50 },
];
assert.equal(balance(rows), 100);
assert.equal(assets(rows), 50.5);
assert.equal(parse("1.200,99"), 1200.99);
assert.equal(parse("-100"), 0);
assert.equal(parse("100,999"), 0);
assert.equal(shift("2026-01", -1), "2025-12");
assert.equal(toInputDate({ seconds: 1704067200 }), "2024-01-01");
assert.equal(toInputDate("2026-12-22"), "2026-12-22");
console.log("Saldos, valores e datas conferidos.");
import { availableCents } from "./src/model.js";
const fund = [
  { id: "1", type: "investimento", value: 105.3, date: "2020-01-01" },
  { id: "2", type: "resgate_investimento", value: 5.1, date: "2020-01-02" },
  { id: "3", type: "investimento", value: 500, date: "2099-01-01" },
];
assert.equal(availableCents(fund), 10020);
assert.equal(availableCents(fund, "2"), 10530);
assert.equal(availableCents(fund, "1"), 0);
