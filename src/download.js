import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import write from "write-excel-file";
import { formatDateBR } from "./utils/date";
import { types, money, balance, assets } from "./model";
export default function download(format, rows, category) {
  const header = [
    "Data",
    "Descrição",
    "Categoria",
    "Tipo",
    "Valor (R$)",
    "Observações",
  ];
  const body = rows.map((t) => [
    formatDateBR(t.date),
    t.title,
    category(t.categoryId),
    types[t.type] || t.type,
    t.value,
    t.notes || "",
  ]);
  if (format === "Excel")
    return write(
      [
        header.map((value) => ({ value, fontWeight: "bold" })),
        ...body.map((row) =>
          row.map((value, i) =>
            i === 4
              ? { value, type: Number, format: "#,##0.00" }
              : { value, type: String }
          )
        ),
      ],
      {
        fileName: "financeiro.xlsx",
        columns: [15, 35, 23, 18, 17, 50].map((width) => ({ width })),
      }
    );
  const pdf = new jsPDF("landscape");
  pdf.text("Relatório financeiro", 14, 17);
  pdf.setFontSize(11);
  pdf.text(
    "Resultado operacional   " +
      money(balance(rows)) +
      "      |      Aportes menos resgates   " +
      money(assets(rows)),
    14,
    27
  );
  autoTable(pdf, {
    head: [header],
    body: body.map((r) => r.map((v, i) => (i === 4 ? money(v) : v))),
    startY: 34,
    headStyles: { fillColor: [55, 83, 235] },
  });
  pdf.save("financeiro.pdf");
}
