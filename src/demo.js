import { day, shift, iso } from "./model";
const key = "gf-v13-demo";
function seed() {
  const categories = [
    "Vendas",
    "Serviços",
    "Materiais",
    "Operação",
    "Transporte",
    "Outros",
    "Reserva",
  ].map((name, i) => ({ name, id: String(i) }));
  const transactions = [],
    bills = [];
  function add(
    title,
    value,
    i,
    date,
    type = i < 2 ? "entrada" : "saida",
    list = transactions
  ) {
    list.unshift({
      title,
      value,
      categoryId: String(i),
      type,
      date,
      id: String(transactions.length + bills.length),
      notes: "",
    });
  }
  for (let i = 6; i > 0; i--) {
    const d = shift(day().slice(0, 7), -i) + "-12";
    add("Vendas da loja", [0, 9800, 7300, 11500, 6800, 9500, 5600][i], 0, d);
    add(
      "Compra de materiais",
      [0, 6200, 3100, 5300, 3900, 5700, 2300][i],
      2,
      d
    );
  }
  add(
    "Reserva de emergência",
    4500,
    6,
    shift(day().slice(0, 7), -1) + "-15",
    "investimento"
  );
  const dt = (n) => day(-Math.min(n, new Date().getDate() - 1));
  add("Vendas online", 7250, 0, dt(16));
  add("Fretes e entregas", 680, 4, dt(15));
  add("Embalagens", 420, 5, dt(12));
  add("Serviços de manutenção", 3450, 1, dt(9));
  add("Aluguel da loja", 1600, 3, dt(7));
  add("Compra de filamentos", 2150, 2, dt(2));
  add("CDB • Reserva", 850, 6, dt(1), "investimento");
  add("Pedido personalizado", 1850, 0, day());
  add("Energia elétrica", 329, 3, day(-1), "saida", bills);
  add("Encomenda de chaveiros", 640, 0, day(3), "entrada", bills);
  return { transactions, categories, bills };
}
let data, listener;
try {
  data = JSON.parse(localStorage.getItem(key));
} catch {}
data ??= seed();
const watchers = {};
const profile = { uid: "local", displayName: "Júlio Cesar" };
export function session(fn) {
  listener = fn;
  fn(profile);
  return () => (listener = null);
}
export function login() {
  listener(profile);
}
export function logout() {
  listener(null);
}
export function subscribe(uid, k, fn) {
  watchers[k] = fn;
  fn(data[k]);
  return () => delete watchers[k];
}
function commit(obj) {
  try {
    localStorage.setItem(key, JSON.stringify(obj));
  } catch {}
  data = obj;
  Object.keys(watchers).forEach((k) => watchers[k](data[k]));
}
export function reset() {
  commit(seed());
}
export function save(uid, k, item, id) {
  const list = data[k];
  const updated = id
    ? item
      ? list.map((t) => (t.id === id ? { ...t, ...item } : t))
      : list.filter((t) => t.id !== id)
    : [{ ...item, id: crypto.randomUUID() }, ...list];
  commit({ ...data, [k]: updated });
  return updated[0];
}
export function settle(uid, id, date) {
  const bill = data.bills.find((b) => b.id === id);
  if (!bill) throw Error();
  commit({
    ...data,
    bills: data.bills.filter((b) => b.id !== id),
    transactions: [
      { ...bill, date, id: crypto.randomUUID() },
      ...data.transactions,
    ],
  });
}
