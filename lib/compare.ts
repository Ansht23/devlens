type Bytes = Record<string, number>;
export function compareLanguages(left: Bytes, right: Bytes) {
  const total = (bytes: Bytes) =>
    Object.values(bytes).reduce((n, b) => n + b, 0);
  const a = total(left),
    b = total(right);
  const share = (bytes: Bytes, key: string, sum: number) =>
    sum ? (100 * (Object.hasOwn(bytes, key) ? bytes[key] : 0)) / sum : null;
  const rows = Array.from(
    new Set([...Object.keys(left), ...Object.keys(right)]),
    (name) => ({
      name,
      left: share(left, name, a),
      right: share(right, name, b),
    }),
  );
  const peak = (r: (typeof rows)[number]) =>
    Math.max(r.left ?? 0, r.right ?? 0);
  return rows.sort((x, y) => peak(y) - peak(x) || x.name.localeCompare(y.name));
}
