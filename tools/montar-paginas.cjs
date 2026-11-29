// Monta as páginas do site a partir de src/layout.html + src/paginas/*.html.
//
//   node tools/montar-paginas.cjs
//
// Rode sempre que mudar o layout, uma página, o CSS ou o JS. Os .html gerados
// na raiz vão para o Git normalmente, então a Hostinger não precisa de build.
// Cada página começa com um bloco de dados:
//
//   <!--
//   title: Canecas | Minimali Criativa
//   description: Texto para o Google.
//   nav: canecas          (link do menu que fica marcado; vazio = nenhum)
//   category: canecas     (opcional: página que lista só uma categoria)
//   -->
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const root = path.resolve(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");

const WHATSAPP =
  "https://wa.me/5585996853848?text=Ol%C3%A1%2C%20Minimali!%20Vim%20pelo%20site%20e%20gostaria%20de%20fazer%20uma%20encomenda.";

// A versão muda sozinha quando o CSS ou o JS mudam, para o CDN não servir cópia antiga.
const version = crypto
  .createHash("sha1")
  .update(["css/styles.css", "js/catalog.js", "js/supabase.js", "js/app.js"].map(read).join(""))
  .digest("hex")
  .slice(0, 10);

const layout = read("src/layout.html");
const pagesDir = path.join(root, "src", "paginas");
const escapeAttr = (value) => value.replace(/&/g, "&amp;").replace(/"/g, "&quot;");

for (const name of fs.readdirSync(pagesDir).filter((f) => f.endsWith(".html"))) {
  const source = fs.readFileSync(path.join(pagesDir, name), "utf8");
  const match = source.match(/^<!--([\s\S]*?)-->\s*/);
  if (!match) throw new Error(`${name}: falta o bloco de dados no início`);
  const data = Object.fromEntries(
    match[1]
      .split("\n")
      .map((line) => line.match(/^\s*(\w+):\s*(.*?)\s*$/))
      .filter(Boolean)
      .map(([, key, value]) => [key, value]),
  );
  for (const key of ["title", "description"])
    if (!data[key]) throw new Error(`${name}: falta "${key}"`);

  const page = path.basename(name, ".html");
  // <!-- parte: catalogo --> insere src/partes/catalogo.html.
  const body = source
    .slice(match[0].length)
    .replace(/<!--\s*parte:\s*([\w-]+)\s*-->/g, (_, part) => read(`src/partes/${part}.html`).trimEnd())
    .trimEnd();
  const mainAttrs = data.category ? ` data-fixed-category="${escapeAttr(data.category)}"` : "";
  let html = layout
    .replace("{{content}}", () => body)
    .replaceAll("{{title}}", escapeAttr(data.title))
    .replaceAll("{{description}}", escapeAttr(data.description))
    .replaceAll("{{page}}", page)
    .replaceAll("{{mainAttrs}}", mainAttrs)
    .replaceAll("{{whatsapp}}", WHATSAPP)
    .replaceAll("{{v}}", version);

  // Marca no menu principal a página atual.
  const href = data.nav === "inicio" ? "./" : data.nav;
  if (href) {
    const navLink = `<a href="${href}">`;
    const navStart = html.indexOf('<div class="container nav-inner">');
    const at = html.indexOf(navLink, navStart);
    if (navStart < 0 || at < 0) throw new Error(`${name}: link "${href}" não está no menu`);
    html =
      html.slice(0, at) +
      `<a class="active" href="${href}" aria-current="page">` +
      html.slice(at + navLink.length);
  }

  const leftover = html.match(/\{\{\w+\}\}/);
  if (leftover) throw new Error(`${name}: marcador sem valor ${leftover[0]}`);
  fs.writeFileSync(path.join(root, `${page}.html`), html);
  console.log(`  ${page}.html`);
}
console.log(`Versão dos arquivos: ${version}`);
