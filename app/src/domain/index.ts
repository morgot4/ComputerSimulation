export type Tick = bigint
export type Id<K extends string> = string & { readonly __kind: K }
export function check(ok: unknown, code: string, path = code): asserts ok {
  if (!ok) throw new Fault(code, path)
}
export class Fault extends Error {
  constructor(
    readonly code: string,
    readonly path: string,
    readonly detail = path,
  ) {
    super(code + ' (' + detail + ')')
  }
}
export function key<K extends string>(kind: K, id: string): Id<K> {
  check(typeof id === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9._/-]{0,127}$/.test(id), 'invalidId', kind)
  return id as Id<K>
}
