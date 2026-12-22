// Loads c-stdlib compiled to WebAssembly (the real C, built by build.mjs with
// clang --target=wasm32) and gives typed helpers to move strings and bytes
// across the boundary.

export interface Libft {
  memory: WebAssembly.Memory;
  malloc(n: number): number;
  free(p: number): void;
  live_allocations(): number;
  live_bytes(): number;
  playground_mapper(id: number): number;
  playground_list_upper(): number;
  playground_list_del(): number;
  [fn: `ft_${string}`]: (...args: number[]) => number;
}

export class Heap {
  out = "";
  private owned: number[] = [];
  constructor(readonly lib: Libft) {}
  get bytes() { return new Uint8Array(this.lib.memory.buffer); }
  /** Copy a JS string into C memory (UTF-8, NUL-terminated). */
  str(s: string, extra = 0): number {
    const b = new TextEncoder().encode(s);
    const p = this.alloc(b.length + 1 + extra);
    this.bytes.set(b, p);
    this.bytes[p + b.length] = 0;
    return p;
  }
  /** A buffer of n bytes filled with fill. */
  buf(n: number, fill = 0x2e): number { const p = this.alloc(Math.max(n, 1)); this.bytes.fill(fill, p, p + n); return p; }
  alloc(n: number): number { const p = this.lib.malloc(n); this.owned.push(p); return p; }
  read(p: number): string | null {
    if (!p) return null;
    const m = this.bytes; let q = p;
    while (m[q]) q++;
    return new TextDecoder().decode(m.slice(p, q));
  }
  slice(p: number, n: number): Uint8Array { return this.bytes.slice(p, p + n); }
  u32(p: number, i: number): number { return new Uint32Array(this.lib.memory.buffer, p, i + 1)[i]; }
  /** Free everything this run allocated, including C results handed to adopt(). */
  adopt(p: number) { if (p) this.owned.push(p); return p; }
  release() { for (const p of this.owned.splice(0)) this.lib.free(p); }
}

export async function load(bytes: BufferSource): Promise<{ lib: Libft; heap: Heap }> {
  let heap!: Heap;
  const { instance } = await WebAssembly.instantiate(bytes, {
    env: {
      js_write(fd: number, p: number, n: number) {
        heap.out += new TextDecoder().decode(heap.slice(p, n));
        return n;
      },
    },
  });
  const lib = instance.exports as unknown as Libft;
  heap = new Heap(lib);
  return { lib, heap };
}
