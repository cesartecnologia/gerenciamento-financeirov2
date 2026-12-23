import { availableCents } from "./model";
import React, {
  useState as state,
  useEffect,
  useLayoutEffect,
  useRef,
} from "react";
import {
  BrowserRouter,
  HashRouter,
  useNavigate,
  useLocation,
} from "react-router-dom";
import {
  LayoutDashboard,
  ArrowDownLeft,
  ArrowUpRight,
  ChartNoAxesCombined,
  ScrollText,
  Tags,
  Settings,
  LogOut,
  CalendarClock,
  Wallet,
  Plus,
  Moon,
  Sun,
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  ArrowRight,
  Pencil,
  Trash2,
  Filter,
  FileText,
  Sheet,
  Eye,
  EyeOff,
  TrendingUp,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { toInputDate, formatDateBR as dateBR } from "./utils/date";
import { types, day, shift, money, sum, balance, assets, parse } from "./model";
import Footer from "./Footer";
import download from "./download";

const nav = [
  ["", "Dashboard", LayoutDashboard],
  ["lancamentos", "Entradas", ArrowDownLeft, "entrada"],
  ["saidas", "Saídas", ArrowUpRight, "saida"],
  ["investimentos", "Investimentos", ChartNoAxesCombined, "investimento"],
  ["contas", "Contas", CalendarClock],
  ["relatorios", "Relatórios", ScrollText],
  ["categorias", "Categorias", Tags],
  ["configuracoes", "Configurações", Settings],
];
const icons = {
  entrada: ArrowDownLeft,
  saida: ArrowUpRight,
  investimento: TrendingUp,
  resgate_investimento: Wallet,
};
const colors = [
  "var(--series-in)",
  "var(--series-out)",
  "#ffb752",
  "var(--series-invest)",
  "#fc7599",
];
const tooltipTheme = {
  contentStyle: {
    backgroundColor: "var(--card)",
    color: "var(--ink)",
    border: "1px solid var(--control)",
    borderRadius: 12,
    boxShadow: "0 5px 18px var(--shadow)",
  },
  wrapperStyle: { zIndex: 3 },
  labelStyle: { color: "var(--ink)" },
  itemStyle: { color: "var(--ink)" },
};
function Logo() {
  return (
    <strong className="logo">
      <i>
        <ChartNoAxesCombined size={24} />
      </i>
      Gestão Financeira
    </strong>
  );
}
function Login({ api, demo }) {
  const [register, set] = state(false),
    [error, err] = state("");
  async function login(...args) {
    try {
      await api.login(...args);
    } catch {
      err("Não foi possível acessar. Verifique os dados e tente novamente.");
    }
  }
  return (
    <div className="login">
      <section>
        <Logo />
        <h1>{demo ? "Teste local" : register ? "Criar conta" : "Entrar"}</h1>
        {demo ? (
          <button className="primary" onClick={() => login()}>
            Abrir demonstração
          </button>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              login(e.target.email.value, e.target.pass.value, register);
            }}
          >
            <label>
              E-mail
              <input type="email" name="email" required />
            </label>
            <label>
              Senha
              <input
                type="password"
                name="pass"
                required
                minLength={register ? 6 : 1}
              />
            </label>
            <button className="primary">
              {register ? "Cadastrar" : "Entrar"}
            </button>
            <button type="button" onClick={() => login()}>
              Entrar com Google
            </button>
            <button
              type="button"
              className="link"
              onClick={() => set(!register)}
            >
              {register ? "Já tenho conta" : "Criar conta"}
            </button>
            {error}
          </form>
        )}
      </section>
      <Footer />
    </div>
  );
}
export default function App({ api, demo }) {
  const [user, set] = state();
  const [dark, theme] = state(
    () => document.documentElement.dataset.theme === "dark"
  );
  useLayoutEffect(() => {
    const mode = dark ? "dark" : "light";
    document.documentElement.dataset.theme = mode;
    try {
      localStorage.setItem("gf-theme", mode);
    } catch {}
  }, [dark]);
  useEffect(() => {
    const sync = (e) => {
      if (e.key === "gf-theme") theme(e.newValue === "dark");
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  useEffect(() => api.session(set), []);
  const Router = demo ? HashRouter : BrowserRouter;
  return (
    <Router>
      {user === undefined ? (
        "Carregando…"
      ) : user ? (
        <Panel key={user.uid} {...{ user, api, demo, dark, theme }} />
      ) : (
        <Login {...{ api, demo }} />
      )}
    </Router>
  );
}
function useList(api, uid, key) {
  const [list, set] = state(null);
  useEffect(() => api.subscribe(uid, key, set, () => set(false)), []);
  return list;
}
function Panel({ user, api, demo, dark, theme }) {
  const uid = user.uid,
    go = useNavigate(),
    path = useLocation().pathname.split("/"),
    route = path[1] === "cadastro" ? "lancamentos" : path[1];
  const [page, label, , kind] = nav.find((n) => n[0] === route) || nav[0];
  const raw = useList(api, uid, "transactions"),
    cats = useList(api, uid, "categories"),
    bills = useList(api, uid, "bills");
  const normalize = (arr) =>
    (arr || [])
      .map((t) => ({
        ...t,
        date: toInputDate(t.date),
        value: Number(t.value) || 0,
      }))
      .sort(
        (a, b) =>
          b.date.localeCompare(a.date) ||
          (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)
      );
  const all = normalize(raw),
    pending = normalize(bills).reverse();
  const [menu, toggle] = state(false),
    [modal, show] = state(null),
    [busy, wait] = state(false),
    [error, err] = state(""),
    [notice, tell] = state(""),
    [month, setMonth] = state(day().slice(0, 7)),
    [hidden, hide] = state(false);
  useEffect(() => {
    toggle(false);
    hide(false);
    window.scrollTo(0, 0);
    if (route === "login") go("/", { replace: true });
  }, [route]);
  useEffect(() => {
    if (notice) {
      let t = setTimeout(() => tell(""), 2600);
      return () => clearTimeout(t);
    }
  }, [notice]);
  useEffect(() => {
    if (route === "editar" && raw) {
      const item = all.find((t) => t.id === path[2]);
      if (item) open("transactions", item);
      go("/relatorios", { replace: true });
    }
  }, [route, raw]);
  const open = (key, item = {}, action = "form") => {
    err("");
    show({ key, item, action });
  };
  const category = (id) =>
    (cats || []).find((c) => c.id === id)?.name || "Sem categoria";
  const fmt = (n) => (hidden ? "••••••" : money(n));
  const data = { all, pending, category, cats, open, fmt, hidden, go };
  const newItem = () =>
    open(
      page === "contas"
        ? "bills"
        : page === "categorias"
        ? "categories"
        : "transactions",
      { type: kind || (page === "contas" ? "saida" : "entrada") }
    );
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    const { key, item, action } = modal;
    const f = Object.fromEntries(new FormData(e.currentTarget));
    wait(true);
    try {
      if (action === "settle") await api.settle(uid, item.id, f.date);
      else if (action === "reset") api.reset();
      else if (action === "delete") await api.save(uid, key, null, item.id);
      else if (key === "categories") {
        const name = f.name.trim();
        if (
          !name ||
          cats.some(
            (c) =>
              c.id !== item.id &&
              c.name.trim().toLowerCase() === name.toLowerCase()
          )
        )
          return err("Informe um nome válido e exclusivo.");
        await api.save(uid, key, { name }, item.id);
      } else {
        const value = parse(f.value);
        if (!value || !f.title.trim())
          return err(
            "Confira a descrição e o valor. Use, por exemplo, 125,90."
          );
        if (
          key === "transactions" &&
          f.type === "resgate_investimento" &&
          Math.round(value * 100) > availableCents(all, item.id)
        )
          return err("O resgate ultrapassa o saldo disponível.");
        if (f.newCategory?.trim()) {
          const name = f.newCategory.trim();
          f.categoryId =
            cats.find((c) => c.name.toLowerCase() === name.toLowerCase())?.id ||
            (await api.save(uid, "categories", { name })).id;
        }
        if (!f.categoryId) return err("Selecione uma categoria.");
        await api.save(
          uid,
          key,
          {
            title: f.title.trim(),
            value,
            type: f.type,
            categoryId: f.categoryId,
            date: f.date,
            notes: f.notes.trim(),
          },
          item.id
        );
      }
      show(null);
      tell(
        action === "delete"
          ? "Registro excluído"
          : action === "settle"
          ? "Baixa registrada"
          : "Alterações salvas"
      );
    } catch {
      err(
        "Não foi possível concluir. Confira a conexão, as permissões e se o registro ainda existe."
      );
    } finally {
      wait(false);
    }
  }
  const name = user.displayName || user.email || "Minha conta";
  const changeTheme = (
    <button onClick={() => theme(!dark)}>
      {dark ? <Sun /> : <Moon />}Modo {dark ? "claro" : "escuro"}
    </button>
  );
  return (
    <>
      {menu && <div className="shade" onClick={() => toggle(false)} />}
      <aside className={menu ? "opened" : ""}>
        <Logo />
        <nav>
          {nav.map(([url, text, Icon]) => (
            <button
              key={url}
              className={page === url ? "active" : ""}
              onClick={() => {
                go("/" + url);
                toggle(false);
              }}
            >
              <Icon />
              {text}
              {url === "contas" && pending.some((x) => x.date < day()) && (
                <b className="dot" />
              )}
            </button>
          ))}
        </nav>
        <footer>
          {changeTheme}
          <button onClick={() => api.logout()}>
            <LogOut />
            Sair
          </button>
          <div className="profile">
            <i>
              {name
                .split(" ")
                .slice(0, 2)
                .map((s) => s[0])
                .join("")
                .toUpperCase()}
            </i>
            <div>
              {name}
              <small>{demo ? "Teste local" : user.email}</small>
            </div>
          </div>
        </footer>
      </aside>
      <main>
        <header>
          <button
            className="mobile"
            aria-label="Menu"
            onClick={() => toggle(true)}
          >
            <Menu />
          </button>
          <h1>{label}</h1>
          {!page && (
            <>
              <button
                className="plain"
                aria-label="Ocultar ou exibir valores"
                onClick={() => hide(!hidden)}
              >
                {hidden ? <EyeOff /> : <Eye />}
              </button>
              <div className="period">
                <button
                  aria-label="Mês anterior"
                  onClick={() => setMonth(shift(month, -1))}
                >
                  <ChevronLeft />
                </button>
                <CalendarDays />
                {new Date(month + "-01T12:00")
                  .toLocaleString("pt-BR", { month: "long", year: "numeric" })
                  .replace(" de ", " ")}
                <button
                  aria-label="Próximo mês"
                  onClick={() => setMonth(shift(month, 1))}
                >
                  <ChevronRight />
                </button>
              </div>
            </>
          )}
          {page !== "configuracoes" && (
            <button
              className="primary"
              disabled={!cats || !raw || (page === "contas" && !bills)}
              onClick={newItem}
            >
              <Plus />
              {{
                lancamentos: "Nova entrada",
                saidas: "Nova saída",
                investimentos: "Novo aporte",
                contas: "Nova conta",
                categorias: "Nova categoria",
              }[page] || "Novo lançamento"}
            </button>
          )}
        </header>
        {raw === false || cats === false ? (
          <section>
            Falha ao carregar os dados. Confira as permissões de acesso.
          </section>
        ) : !raw || !cats ? (
          <section>Carregando…</section>
        ) : !page ? (
          <Dashboard {...data} month={month} />
        ) : page === "configuracoes" ? (
          <section className="stack">
            <h2>Aparência</h2>
            {changeTheme}
            {demo && (
              <button onClick={() => open("", {}, "reset")}>
                Restaurar dados de exemplo
              </button>
            )}
          </section>
        ) : page === "categorias" ? (
          <section>
            {cats.map((c) => (
              <div className="row" key={c.id}>
                <Tags />
                {c.name}
                <button className="end" onClick={() => open("categories", c)}>
                  <Pencil />
                  Editar
                </button>
              </div>
            ))}
            {!cats.length && "Nenhuma categoria cadastrada."}
          </section>
        ) : page === "contas" && !bills ? (
          <section>
            {bills === false
              ? "Não foi possível ler as contas. Confira as permissões da coleção bills."
              : "Carregando…"}
          </section>
        ) : (
          <History key={page} {...data} page={page} kind={kind} />
        )}
      </main>
      {modal && <Dialog {...{ modal, cats, busy, error, submit, show, all }} />}
      {notice && (
        <div className="toast" role="status">
          {notice}
        </div>
      )}
    </>
  );
}
function Dialog({ modal, cats, busy, error, submit, show, all }) {
  const { key, item: t, action } = modal,
    category = key === "categories",
    bill = key === "bills",
    del = action === "delete",
    settle = action === "settle",
    reset = action === "reset";
  const redeem = action === "redeem";
  const available = availableCents(all, t.id);
  const [amount, setAmount] = state("");
  const cents = Math.round(parse(amount) * 100);
  const title = redeem
    ? "Resgatar investimento"
    : del
    ? "Excluir lançamento?"
    : reset
    ? "Restaurar exemplos?"
    : settle
    ? t.type === "saida"
      ? "Confirmar pagamento"
      : "Confirmar recebimento"
    : (t.id ? "Editar " : "Cadastrar ") +
      (category ? "categoria" : bill ? "conta" : "lançamento");
  const ref = useRef(null),
    [create, set] = state(!cats.length);
  useEffect(() => {
    ref.current.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) show(null);
      }}
    >
      <form onSubmit={submit}>
        <div className="row">
          <h2>{title}</h2>
          <button
            type="button"
            className="plain end"
            aria-label="Fechar"
            disabled={busy}
            onClick={() => show(null)}
          >
            <X />
          </button>
        </div>
        {reset ? (
          "As alterações financeiras desta demonstração serão descartadas."
        ) : del || settle ? (
          <>
            <strong>
              {t.title} · {money(t.value)}
            </strong>
            {settle && (
              <label>
                Data da baixa
                <input
                  name="date"
                  type="date"
                  defaultValue={day()}
                  max={day()}
                  required
                />
              </label>
            )}
          </>
        ) : category ? (
          <label>
            Nome
            <input name="name" required defaultValue={t.name} />
          </label>
        ) : (
          <>
            {redeem && (
              <div className="redeem-preview">
                <div>
                  Saldo disponível<strong>{money(available / 100)}</strong>
                </div>
                <div>
                  Após o resgate
                  <strong className={cents > available ? "red" : ""}>
                    {cents > available
                      ? "Saldo insuficiente"
                      : money((available - cents) / 100)}
                  </strong>
                </div>
              </div>
            )}
            <label>
              Descrição
              <input
                name="title"
                defaultValue={t.title}
                required
                placeholder="Descrição do lançamento"
              />
            </label>
            <div className="pair">
              {redeem ? (
                <input type="hidden" name="type" value="resgate_investimento" />
              ) : (
                <label>
                  Tipo
                  <select name="type" defaultValue={t.type}>
                    {Object.entries(types)
                      .slice(0, bill ? 2 : 4)
                      .map(([k, v]) => (
                        <option key={k} value={k}>
                          {bill
                            ? k === "entrada"
                              ? "A receber"
                              : "A pagar"
                            : v}
                        </option>
                      ))}
                  </select>
                </label>
              )}
              <div>
                <label>
                  {redeem ? "Valor do resgate (R$)" : "Valor (R$)"}
                  <input
                    inputMode="decimal"
                    name="value"
                    required
                    placeholder="0,00"
                    {...(redeem
                      ? {
                          value: amount,
                          onChange: (e) => setAmount(e.target.value),
                        }
                      : {
                          defaultValue: t.value?.toFixed(2).replace(".", ","),
                        })}
                  />
                </label>
                {redeem && (
                  <button
                    className="link"
                    type="button"
                    onClick={() =>
                      setAmount((available / 100).toFixed(2).replace(".", ","))
                    }
                  >
                    Resgatar tudo
                  </button>
                )}
              </div>
              <label>
                {bill ? "Vencimento" : "Data"}
                <input
                  type="date"
                  required
                  name="date"
                  max={redeem ? day() : undefined}
                  defaultValue={t.date || day()}
                />
              </label>
              <div>
                <label>
                  Categoria
                  {create ? (
                    <input
                      name="newCategory"
                      required
                      placeholder="Nova categoria"
                    />
                  ) : (
                    <select
                      required
                      name="categoryId"
                      defaultValue={t.categoryId || ""}
                    >
                      <option value="">Selecione</option>
                      {cats.map((c) => (
                        <option value={c.id} key={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  )}
                </label>
                {!!cats.length && (
                  <button
                    className="link"
                    type="button"
                    onClick={() => set(!create)}
                  >
                    {create ? "Selecionar existente" : "+ Nova categoria"}
                  </button>
                )}
              </div>
            </div>
            <label>
              Observações
              <textarea name="notes" defaultValue={t.notes} />
            </label>
          </>
        )}
        {error && <span className="red">{error}</span>}
        <div className="row end">
          <button type="button" disabled={busy} onClick={() => show(null)}>
            Cancelar
          </button>
          <button
            className={del ? "danger" : "primary"}
            disabled={busy || (redeem && (!cents || cents > available))}
          >
            {busy
              ? "Salvando…"
              : del
              ? "Excluir"
              : reset
              ? "Restaurar"
              : settle
              ? "Confirmar"
              : redeem
              ? "Confirmar resgate"
              : "Salvar"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
function Dashboard(props) {
  const { all, month, category, fmt, go, hidden } = props;
  const months = Array.from({ length: 7 }, (_, i) => shift(month, i - 6));
  const rows = all.filter((t) => t.date.startsWith(month)),
    prev = all.filter((t) => t.date.startsWith(months[5])),
    until = all.filter((t) => t.date.slice(0, 7) <= month);
  const graph = months.map((m) => {
    let list = all.filter((t) => t.date.startsWith(m));
    return {
      name: new Date(m + "-01T12:00")
        .toLocaleDateString("pt-BR", { month: "short" })
        .slice(0, 3),
      Entradas: sum(list, "entrada"),
      Saídas: sum(list, "saida"),
    };
  });
  const expenses = new Map();
  rows
    .filter((t) => t.type === "saida")
    .forEach((t) => {
      let k = category(t.categoryId);
      expenses.set(k, (expenses.get(k) || 0) + t.value);
    });
  let slices = Array.from(expenses, ([name, value]) => ({ name, value })).sort(
    (a, b) => b.value - a.value
  );
  if (slices.length > 5)
    slices = [
      ...slices.slice(0, 4),
      { name: "Demais", value: sum(slices.slice(4)) },
    ];
  return (
    <div className="stack">
      <div className="metrics">
        {[
          ["Saldo operacional", balance(until), Wallet, "blue"],
          [
            "Entradas",
            sum(rows, "entrada"),
            ArrowDownLeft,
            "entrada",
            "entrada",
          ],
          ["Saídas", sum(rows, "saida"), ArrowUpRight, "saida", "saida"],
          ["Investimentos", assets(until), TrendingUp, "investimento"],
        ].map(([title, value, Icon, cls, type]) => {
          let before = sum(prev, type),
            delta = before ? Math.round((value / before - 1) * 100) : 0;
          return (
            <section key={title} className={"metric " + cls}>
              <div className="row">
                <i>
                  <Icon />
                </i>
                {title}
              </div>
              <strong>{fmt(value)}</strong>
              <small>
                {type ? (
                  before ? (
                    <>
                      <b
                        className={
                          delta > 0 === (type === "entrada") ? "green" : "red"
                        }
                      >
                        {delta > 0 ? "+" : ""}
                        {delta}%
                      </b>{" "}
                      vs. mês anterior
                    </>
                  ) : (
                    "Total do mês"
                  )
                ) : cls === "blue" ? (
                  "Acumulado até o mês"
                ) : (
                  "Saldo investido acumulado"
                )}
              </small>
            </section>
          );
        })}
      </div>
      <div className="charts">
        <section>
          <div className="row">
            <h2>Fluxo de caixa</h2>
            <small className="end">
              <b />
              Entradas
              <b />
              Saídas
            </small>
          </div>
          <div className="chart">
            <ResponsiveContainer>
              <BarChart
                data={graph}
                barGap={5}
                margin={{ left: -14, top: 14, right: 0, bottom: 0 }}
              >
                <CartesianGrid
                  vertical={false}
                  stroke="var(--line)"
                  strokeDasharray="4 4"
                />
                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  dy={7}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) =>
                    hidden ? "" : v >= 1000 ? v / 1000 + "k" : v
                  }
                />
                <Tooltip
                  cursor={{ fill: "var(--bg)" }}
                  formatter={fmt}
                  {...tooltipTheme}
                />
                <Bar
                  maxBarSize={16}
                  dataKey="Entradas"
                  fill={colors[0]}
                  radius={[6, 6, 2, 2]}
                />
                <Bar
                  maxBarSize={16}
                  dataKey="Saídas"
                  fill={colors[1]}
                  radius={[6, 6, 2, 2]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
        <section>
          <h2>Despesas por categoria</h2>
          {slices.length ? (
            <div className="pie">
              <div>
                <ResponsiveContainer>
                  <PieChart>
                    <Pie
                      data={slices}
                      dataKey="value"
                      innerRadius="70%"
                      outerRadius="94%"
                      paddingAngle={3}
                      startAngle={90}
                      endAngle={-270}
                      stroke="none"
                      cornerRadius={5}
                    >
                      {slices.map((s, i) => (
                        <Cell key={i} fill={colors[i]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={fmt} {...tooltipTheme} />
                  </PieChart>
                </ResponsiveContainer>
                <center>
                  <small>Total</small>
                  {fmt(sum(rows, "saida"))}
                </center>
              </div>
              <div>
                {slices.map(({ name, value }, i) => (
                  <p key={i}>
                    <b style={{ background: colors[i] }} />
                    <span>{name}</span>
                    <strong className="end">
                      {Math.round((value / sum(rows, "saida")) * 100)}%
                    </strong>
                  </p>
                ))}
              </div>
            </div>
          ) : (
            <div className="empty">Sem despesas no mês</div>
          )}
        </section>
      </div>
      <section>
        <div className="row">
          <h2>Últimas movimentações</h2>
          <button className="link end" onClick={() => go("/relatorios")}>
            Ver todas <ArrowRight />
          </button>
        </div>
        <Table {...props} rows={rows.slice(0, 5)} compact />
      </section>
    </div>
  );
}
function History(props) {
  const { all, pending, page, kind, cats, category, fmt, hidden } = props,
    bill = page === "contas",
    report = page === "relatorios",
    invest = kind === "investimento";
  const [q, filter] = state({}),
    [limit, more] = state(20);
  const [expanded, setExpanded] = state(false);
  const activeCount = [q.text?.trim(), q.type, q.cat, q.start || q.end].filter(
    Boolean
  ).length;
  const toggleFilters = useRef(null);
  function change(v) {
    filter({ ...q, ...v });
    more(20);
  }
  const field = (k) => ({
    value: q[k] || "",
    onChange: (e) => change({ [k]: e.target.value }),
  });
  const source = bill
    ? pending
    : all.filter(
        (t) =>
          !kind ||
          t.type === kind ||
          (invest && t.type === "resgate_investimento")
      );
  const rows = source.filter(
    (t) =>
      (!q.type || t.type === q.type) &&
      (!q.cat || t.categoryId === q.cat) &&
      (!q.start || t.date >= q.start) &&
      (!q.end || t.date <= q.end) &&
      [t.title, t.notes, category(t.categoryId)]
        .join(" ")
        .toLowerCase()
        .includes((q.text || "").toLowerCase().trim())
  );
  const available = availableCents(source);
  const categoryIds = [
    ...new Set(
      source.filter((t) => t.type === "investimento").map((t) => t.categoryId)
    ),
  ];
  const options = Object.entries(types).slice(invest ? 2 : 0, bill ? 2 : 4);
  return (
    <section className="stack">
      {invest && (
        <div className="redeem-panel">
          <div>
            Disponível para resgate<strong>{fmt(available / 100)}</strong>
          </div>
          <button
            disabled={!available}
            onClick={() =>
              props.open(
                "transactions",
                {
                  type: "resgate_investimento",
                  title: "Resgate de investimento",
                  categoryId:
                    categoryIds.length === 1 &&
                    cats.some((c) => c.id === categoryIds[0])
                      ? categoryIds[0]
                      : "",
                },
                "redeem"
              )
            }
          >
            <Wallet />
            Resgatar
          </button>
        </div>
      )}
      <div className="row wrap">
        <h2>
          {bill ? "Contas em aberto" : report ? "Movimentações" : "Histórico"} ·{" "}
          {rows.length}
        </h2>
        <div className="row end filter-actions">
          <button
            type="button"
            ref={toggleFilters}
            aria-expanded={expanded}
            aria-controls="history-filters"
            className={"filter-toggle" + (activeCount ? " applied" : "")}
            onClick={() => setExpanded((v) => !v)}
          >
            <Filter aria-hidden="true" /> Filtros
            {activeCount > 0 && <span>{activeCount}</span>}
          </button>
          {report && (
            <>
              {["PDF", "Excel"].map((f) => (
                <button
                  key={f}
                  disabled={!rows.length || hidden}
                  onClick={() => download(f, rows, category)}
                >
                  {f === "PDF" ? <FileText /> : <Sheet />}
                  {f}
                </button>
              ))}
            </>
          )}
        </div>
      </div>
      <div
        id="history-filters"
        className="filters"
        hidden={!expanded}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            setExpanded(false);
            toggleFilters.current?.focus();
          }
        }}
      >
        <label>
          Buscar
          <input
            type="search"
            placeholder="Descrição ou observação"
            {...field("text")}
          />
        </label>
        {(!kind || invest) && (
          <label>
            Tipo
            <select {...field("type")}>
              <option value="">Todos</option>
              {options.map(([k, v]) => (
                <option value={k} key={k}>
                  {bill ? (k === "entrada" ? "A receber" : "A pagar") : v}
                </option>
              ))}
            </select>
          </label>
        )}
        <label>
          Categoria
          <select {...field("cat")}>
            <option value="">Todas</option>
            {cats.map((c) => (
              <option value={c.id} key={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          De
          <input type="date" {...field("start")} />
        </label>
        <label>
          Até
          <input type="date" {...field("end")} />
        </label>
        <select
          aria-label="Período"
          value=""
          onChange={(e) =>
            change({
              start:
                e.target.value === "m"
                  ? day().slice(0, 8) + "01"
                  : day(1 - Number(e.target.value)),
              end: day(),
            })
          }
        >
          <option value="" disabled>
            Período rápido
          </option>
          <option value="1">Hoje</option>
          <option value="7">Últimos 7 dias</option>
          <option value="30">Últimos 30 dias</option>
          <option value="m">Este mês</option>
        </select>
        <button
          onClick={() => {
            filter({});
            more(20);
          }}
        >
          Limpar
        </button>
      </div>
      {q.end && q.start > q.end && (
        <span className="red">Confira o intervalo das datas.</span>
      )}
      <div className="summary">
        {(bill
          ? [
              ["A pagar", sum(rows, "saida")],
              ["A receber", sum(rows, "entrada")],
            ]
          : report
          ? [
              ["Resultado operacional", balance(rows)],
              ["Aportes menos resgates", assets(rows)],
            ]
          : invest
          ? [
              ["Aportes", sum(rows, "investimento")],
              ["Resgates", sum(rows, "resgate_investimento")],
              ...(activeCount ? [["Variação filtrada", assets(rows)]] : []),
            ]
          : [["Total", sum(rows)]]
        ).map(([k, n]) => (
          <div key={k}>
            {k} <strong>{fmt(n)}</strong>
          </div>
        ))}
      </div>
      <Table {...props} rows={rows.slice(0, limit)} bill={bill} />
      {rows.length > limit && (
        <button onClick={() => more(limit + 30)}>Carregar mais</button>
      )}
    </section>
  );
}
function Table({ rows, category, open, fmt, bill, compact }) {
  const key = bill ? "bills" : "transactions";
  return rows.length ? (
    <div className="table">
      <div className="tr head">
        <span>Descrição</span>
        <span>Categoria</span>
        <span>{bill ? "Vencimento" : "Data"}</span>
        <span>Tipo</span>
        <span>Valor</span>
        <span />
      </div>
      {rows.map((t) => {
        const Icon = icons[t.type] || Wallet;
        return (
          <div className={"tr " + t.type} key={t.id}>
            <div className="desc">
              <i>
                <Icon />
              </i>
              <div>
                {t.title}
                {!compact && t.notes && <small>{t.notes}</small>}
              </div>
            </div>
            <span>{category(t.categoryId)}</span>
            <span className={bill && t.date < day() ? "red" : ""}>
              {dateBR(t.date)}
              {bill && t.date < day() ? " • Vencida" : ""}
            </span>
            <span>
              {bill
                ? t.type === "entrada"
                  ? "A receber"
                  : "A pagar"
                : types[t.type] || t.type}
            </span>
            <strong>
              {["entrada", "investimento"].includes(t.type) ? "+" : "−"}{" "}
              {fmt(t.value)}
            </strong>
            <div className="actions">
              {bill && (
                <button className="link" onClick={() => open(key, t, "settle")}>
                  Dar baixa
                </button>
              )}
              <button
                aria-label="Editar"
                className="plain"
                onClick={() => open(key, t)}
              >
                <Pencil />
              </button>
              {!compact && (
                <button
                  aria-label="Excluir"
                  className="plain"
                  onClick={() => open(key, t, "delete")}
                >
                  <Trash2 />
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  ) : (
    <div className="empty">Nenhum registro encontrado</div>
  );
}
