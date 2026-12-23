export const types = {
  entrada: "Entrada",
  saida: "Saída",
  investimento: "Aporte",
  resgate_investimento: "Resgate",
};
export const iso = (d) =>
  [d.getFullYear(), d.getMonth() + 1, d.getDate()]
    .map((n) => String(n).padStart(2, "0"))
    .join("-");
export const day = (offset = 0) => {
  let d = new Date();
  d.setDate(d.getDate() + offset);
  return iso(d);
};
export const shift = (month, i) => {
  const [y, m] = month.split("-");
  return iso(new Date(+y, +m - 1 + i, 1)).slice(0, 7);
};
export const money = (n) =>
  n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const sum = (list, type) =>
  list.reduce(
    (s, r) =>
      s +
      (!type || r.type === type ? Math.round(Number(r.value) * 100) || 0 : 0),
    0
  ) / 100;
export const balance = (list) => sum(list, "entrada") - sum(list, "saida");
export const assets = (list) =>
  sum(list, "investimento") - sum(list, "resgate_investimento");
export const parse = (v) => {
  v = v.trim();
  if (v.includes(","))
    v = v.replace(/\.(?=\d{3}(?:\.|,))/g, "").replace(",", ".");
  return /^\d{1,12}(\.\d{1,2})?$/.test(v) ? Number(v) : 0;
};

// Desconsidera aportes futuros e reserva valores de resgates já lançados.
export function availableCents(list, excludeId) {
  const today = day();
  return Math.max(
    0,
    list.reduce((total, t) => {
      if (excludeId && t.id === excludeId) return total;
      const value = Math.round(t.value * 100);
      if (t.type === "investimento" && t.date && t.date <= today)
        return total + value;
      return t.type === "resgate_investimento" ? total - value : total;
    }, 0)
  );
}
