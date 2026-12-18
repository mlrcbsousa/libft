import { expect, test } from "@playwright/test";

// The playground runs libft compiled to WebAssembly. Every function, with its
// default inputs, must give the same result as the reference and free all memory.

test.beforeEach(async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error" && !/fonts\.(googleapis|gstatic)/.test(m.text())) errors.push(m.text()); });
  (page as unknown as { errors: string[] }).errors = errors;
  await page.goto("demo/");
  await expect(page.locator("body")).toHaveAttribute("data-ready", "true");
});
test.afterEach(async ({ page }) => { expect((page as unknown as { errors: string[] }).errors).toEqual([]); });

test("every function matches the reference and frees its memory", async ({ page }) => {
  const results = await page.evaluate(() => {
    const { FUNCTIONS, heap, lib } = (globalThis as unknown as { libft: { FUNCTIONS: { name: string; args: { name: string; value: string }[]; run(h: unknown, a: Record<string, string>): { c: string; ref: string } }[]; heap: { release(): void }; lib: { live_allocations(): number } } }).libft;
    return FUNCTIONS.map((f) => {
      const r = f.run(heap, Object.fromEntries(f.args.map((a) => [a.name, a.value])));
      heap.release();
      return { name: f.name, same: r.c === r.ref, c: r.c, ref: r.ref, live: lib.live_allocations() };
    });
  });
  expect(results.length).toBeGreaterThan(30);
  for (const r of results) {
    expect(r.same, `${r.name}: C ${r.c} vs reference ${r.ref}`).toBe(true);
    expect(r.live, `${r.name} left memory allocated`).toBe(0);
  }
});

test("editing an input reruns the C code", async ({ page }) => {
  await page.goto("demo/#ft_split");
  const s = page.locator('input[name="s"]');
  await s.fill("a,b,,c");
  await page.locator('input[name="c"]').fill(",");
  await expect(page.locator(".chips .chip")).toHaveText(["a", "b", "c"]);
  await expect(page.locator("[data-match]")).toHaveAttribute("data-match", "true");
  expect(page.url()).toContain("a%2Cb%2C%2Cc");
});

test("memory functions show their bytes", async ({ page }) => {
  await page.goto("demo/#ft_memmove");
  await expect(page.locator(".hex").first()).toBeVisible();
  await expect(page.locator(".byte.diff")).toHaveCount(0);
});

test("a shared link restores the function and inputs @mobile", async ({ page, request }) => {
  await page.goto("demo/#ft_itoa?n=-2147483648");
  await expect(page.locator("h1")).toHaveText("ft_itoa");
  await expect(page.locator("#result")).toContainText('"-2147483648"');
  const v = await (await request.get("demo/version.json")).json();
  await expect(page.locator("[data-version]")).toHaveText(v.version);
  if (process.env.EXPECT_SHA) expect(v.sha).toBe(process.env.EXPECT_SHA);
});

// iOS Safari zooms into a focused field whose font is under 16px and leaves the
// page zoomed and shifted sideways. Every field must be at least 16px on phones.
test("form fields are 16px or larger, so iOS does not zoom on focus @mobile", async ({ page }, info) => {
  test.skip(info.project.name !== "mobile", "phones only");
  await page.goto("demo/");
  const small = await page.locator("input:not([type=range]):not([type=checkbox]), select, textarea").evaluateAll((els) =>
    els.filter((e) => (e as HTMLElement).offsetParent !== null || e.id === "line")
      .map((e) => [e.id || e.tagName, parseFloat(getComputedStyle(e).fontSize)] as const)
      .filter(([, px]) => px < 16));
  expect(small).toEqual([]);
});
