// The playground page: pick a function, edit its inputs, and see what the C
// code returns next to the reference, with the bytes it wrote.
import { load } from "./wasm";
import { FUNCTIONS, Fn, Bytes } from "./functions";
import { WASM_BASE64 } from "./wasm.gen";

const $ = <T extends HTMLElement>(s: string) => document.querySelector(s) as T;
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...kids: (Node | string)[]) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids);
  return e;
};

const bytes = Uint8Array.from(atob(WASM_BASE64), (c) => c.charCodeAt(0));
const { lib, heap } = await load(bytes);

const nav = $<HTMLElement>("#fns"), pick = $<HTMLSelectElement>("#pick"), card = $<HTMLElement>("#card");
const groups = [...new Set(FUNCTIONS.map((f) => f.group))];
for (const g of groups) {
  const og = el("optgroup", { label: g });
  nav.append(el("h3", {}, `~/${g.toLowerCase()}`));
  for (const f of FUNCTIONS.filter((f) => f.group === g)) {
    og.append(el("option", { value: f.name, textContent: f.name }));
    const a = el("a", { href: `#${f.name}`, textContent: f.name });
    a.dataset.fn = f.name;
    nav.append(a);
  }
  pick.append(og);
}
pick.addEventListener("change", () => { location.hash = pick.value; });

function hexRow(label: string, b: Uint8Array, other: Uint8Array) {
  const row = el("div", { className: "hex" }, el("span", { className: "k" }, label));
  b.forEach((x, i) => {
    const cell = el("span", { className: "byte" + (x !== other[i] ? " diff" : "") + (x === 0 ? " nul" : "") });
    cell.append(el("b", {}, x >= 32 && x < 127 ? String.fromCharCode(x) : x === 0 ? "\\0" : "·"), el("i", {}, x.toString(16).padStart(2, "0")));
    cell.title = `[${i}] = ${x}`;
    row.append(cell);
  });
  return row;
}

function render(fn: Fn, values: Record<string, string>) {
  const out = $<HTMLElement>("#result");
  let r;
  try { r = fn.run(heap, values); }
  catch (e) { out.replaceChildren(el("p", { className: "bad" }, `Error: ${(e as Error).message}`)); return; }
  heap.release();
  const same = r.c === r.ref;
  const rows: Node[] = [
    el("div", { className: "row" }, el("span", { className: "k" }, "c-stdlib (C → WebAssembly)"), el("code", { className: "v", textContent: r.c })),
    el("div", { className: "row" }, el("span", { className: "k" }, "reference"), el("code", { className: "v", textContent: r.ref })),
  ];
  const badge = el("p", { className: same ? "ok" : "bad", textContent: same ? "✓ same result" : "✗ different result" });
  badge.dataset.match = String(same);
  rows.unshift(badge);
  for (const b of r.bytes ?? [] as Bytes[]) rows.push(el("h4", {}, `~/${b.label} bytes`), hexRow("C", b.c, b.ref), hexRow("ref", b.ref, b.c));
  if (r.words) rows.push(el("h4", {}, "~/words"), el("div", { className: "chips" }, ...r.words.map((w) => el("span", { className: "chip", textContent: w || "(empty)" }))));
  if (r.list) rows.push(el("h4", {}, "~/mapped list"), el("div", { className: "chips list" }, ...r.list.flatMap((w, i) => [el("span", { className: "chip", textContent: w }), el("span", { className: "arrow", textContent: i === r.list!.length - 1 ? "→ NULL" : "→" })])));
  const live = lib.live_allocations();
  rows.push(el("p", { className: "heap" + (live ? " bad" : ""), textContent: live ? `heap: ${live} block(s), ${lib.live_bytes()} bytes still allocated after freeing the results` : "heap: every allocation was freed" }));
  out.replaceChildren(...rows);
  history.replaceState(null, "", `#${fn.name}?${new URLSearchParams(values)}`);
}

function show(name: string, params = new URLSearchParams()) {
  const fn = FUNCTIONS.find((f) => f.name === name) ?? FUNCTIONS.find((f) => f.name === "ft_split")!;
  pick.value = fn.name;
  nav.querySelectorAll("a").forEach((a) => a.setAttribute("aria-current", String(a.dataset.fn === fn.name)));
  const values: Record<string, string> = {};
  const form = el("form", { className: "args" });
  for (const a of fn.args) {
    values[a.name] = params.get(a.name) ?? a.value;
    const input = document.createElement("input");
    input.value = values[a.name];
    input.name = a.name;
    input.inputMode = a.kind === "size" || a.kind === "int" ? "numeric" : "text";
    input.autocomplete = "off";
    input.spellcheck = false;
    input.addEventListener("input", () => { values[a.name] = input.value; render(fn, values); });
    const label = document.createElement("label");
    label.append(el("span", {}, `${a.name}${a.kind === "char" ? " (character or number)" : ""}`), input);
    form.append(label);
  }
  form.addEventListener("submit", (e) => e.preventDefault());
  card.replaceChildren(
    el("p", { className: "group", textContent: `~/${fn.group.toLowerCase()}` }),
    el("h1", { textContent: fn.name }),
    el("pre", { className: "proto", textContent: fn.proto + ";" }),
    el("p", { className: "doc", textContent: fn.doc }),
    form,
    el("section", { id: "result", ariaLive: "polite" }),
  );
  render(fn, values);
  document.title = `${fn.name} · c-stdlib playground`;
}

function route() {
  const [name, query] = decodeURIComponent(location.hash.slice(1)).split("?");
  show(name, new URLSearchParams(query ?? ""));
}
addEventListener("hashchange", route);
route();

$("[data-share]").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(location.href); $("[data-share]").textContent = "Link copied"; }
  catch { $("[data-share]").textContent = "Link in address bar"; }
  setTimeout(() => { $("[data-share]").textContent = "Share"; }, 2000);
});
(globalThis as { libft?: unknown }).libft = { lib, heap, FUNCTIONS };
document.body.dataset.ready = "true";
