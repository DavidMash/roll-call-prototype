export type PortableJsonValue = null | boolean | number | string
  | PortableJsonValue[] | { [key: string]: PortableJsonValue };

const BIGINT_TAG = '$rollCallBigInt';
const CANONICAL_INTEGER = /^-?(?:0|[1-9]\d*)$/;

/** Encodes structured-clone data as unambiguous, JSON-safe values. */
export function encodePortableJson(value: unknown): PortableJsonValue {
  const active = new WeakSet<object>();
  const encode = (current: unknown, inArray: boolean): PortableJsonValue | undefined => {
    if (current === null || typeof current === 'string' || typeof current === 'boolean') return current;
    if (typeof current === 'number') {
      if (!Number.isFinite(current)) throw new Error('Snapshot contains a non-finite number.');
      return current;
    }
    if (typeof current === 'bigint') return { [BIGINT_TAG]: current.toString() };
    if (current === undefined) {
      if (inArray) throw new Error('Snapshot contains an undefined array item.');
      return undefined;
    }
    if (typeof current !== 'object') throw new Error(`Snapshot contains unsupported ${typeof current} data.`);
    if (active.has(current)) throw new Error('Snapshot contains a circular reference.');
    const prototype = Object.getPrototypeOf(current);
    if (!Array.isArray(current) && prototype !== Object.prototype && prototype !== null)
      throw new Error('Snapshot contains a non-plain object.');
    active.add(current);
    try {
      if (Array.isArray(current)) return current.map(item => {
        const encoded = encode(item, true);
        if (encoded === undefined) throw new Error('Snapshot contains an undefined array item.');
        return encoded;
      });
      const encoded: { [key: string]: PortableJsonValue } = {};
      for (const [key, item] of Object.entries(current)) {
        const child = encode(item, false);
        if (child !== undefined) encoded[key] = child;
      }
      return encoded;
    } finally {
      active.delete(current);
    }
  };
  const encoded = encode(value, false);
  if (encoded === undefined) throw new Error('Snapshot root cannot be undefined.');
  return encoded;
}

/** Decodes and validates values received from JSON.parse or another boundary. */
export function decodePortableJson(value: unknown): unknown {
  const decode = (current: unknown): unknown => {
    if (current === null || typeof current === 'string' || typeof current === 'boolean') return current;
    if (typeof current === 'number') {
      if (!Number.isFinite(current)) throw new Error('Snapshot contains a non-finite number.');
      return current;
    }
    if (!current || typeof current !== 'object') throw new Error('Snapshot contains a non-JSON value.');
    if (Array.isArray(current)) return current.map(decode);
    const prototype = Object.getPrototypeOf(current);
    if (prototype !== Object.prototype && prototype !== null)
      throw new Error('Snapshot contains a non-plain object.');
    const entries = Object.entries(current);
    if (Object.prototype.hasOwnProperty.call(current, BIGINT_TAG)) {
      if (entries.length !== 1 || typeof (current as Record<string, unknown>)[BIGINT_TAG] !== 'string'
        || !CANONICAL_INTEGER.test((current as Record<string, string>)[BIGINT_TAG]))
        throw new Error('Snapshot contains an invalid bigint encoding.');
      return BigInt((current as Record<string, string>)[BIGINT_TAG]);
    }
    return Object.fromEntries(entries.map(([key, child]) => [key, decode(child)]));
  };
  return decode(value);
}
