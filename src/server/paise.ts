export function jsonPaise(value: bigint): number {
  const result = Number(value);
  if (!Number.isSafeInteger(result)) throw new RangeError("Unsafe paise amount");
  return result;
}
