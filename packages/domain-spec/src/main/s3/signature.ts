import type { S3Credentials } from './api.js';

export type { Signing };
export { encoded, signedHeaders, signedUrl, UNSIGNED };

// AWS Signature Version 4, which every storage with the interface of S3 reads.

type Signing = {
  readonly region: string;
  readonly credentials: S3Credentials;
  readonly now: Temporal.Instant;
};

type Values = Readonly<Record<string, string>>;

const ALGORITHM = 'AWS4-HMAC-SHA256';

/** In the place of a content's hash: the content is not signed, the connection keeps it whole. */
const UNSIGNED = 'UNSIGNED-PAYLOAD';

const bytesOf = (text: string) => new TextEncoder().encode(text);

/** A text as a part of an address, as the signature wants it: more is encoded than usual. */
const encoded = (text: string): string =>
  encodeURIComponent(text).replace(
    /[!'()*]/g,
    (each) => `%${each.charCodeAt(0).toString(16).toUpperCase()}`,
  );

const byName = ([a]: readonly [string, string], [b]: readonly [string, string]) => (a < b ? -1 : a > b ? 1 : 0);

const queryOf = (values: Values) =>
  Object.entries(values)
    .map(([name, value]) => [encoded(name), encoded(value)] as const)
    .toSorted(byName)
    .map((each) => each.join('='))
    .join('&');

// 20270110T080000Z
const timeOf = (now: Temporal.Instant) => now.toString({ smallestUnit: 'second' }).replace(/[-:]/g, '');

const scopeOf = ({ region, now }: Signing) => `${timeOf(now).slice(0, 8)}/${region}/s3/aws4_request`;

async function hmac(key: Uint8Array<ArrayBuffer>, text: string): Promise<Uint8Array<ArrayBuffer>> {
  const imported = await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);

  return new Uint8Array(await crypto.subtle.sign('HMAC', imported, bytesOf(text)));
}

async function signatureOf(
  method: string,
  url: URL,
  query: string,
  headers: readonly (readonly [string, string])[],
  payload: string,
  signing: Signing,
): Promise<string> {
  const request = [
    method,
    url.pathname,
    query,
    ...headers.map(([name, value]) => `${name}:${value}`),
    '',
    headers.map(([name]) => name).join(';'),
    payload,
  ].join('\n');
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytesOf(request))).toHex();
  const scope = scopeOf(signing);

  let key = bytesOf(`AWS4${signing.credentials.secretAccessKey}`);

  for (const part of scope.split('/')) {
    key = await hmac(key, part);
  }

  return (await hmac(key, [ALGORITHM, timeOf(signing.now), scope, hash].join('\n'))).toHex();
}

/** The headers of a request to the storage, with those given, all of them signed. */
async function signedHeaders(
  method: string,
  url: URL,
  headers: Values,
  signing: Signing,
  payload = UNSIGNED,
): Promise<Values> {
  const { accessKeyId, sessionToken } = signing.credentials;
  const sent: Values = {
    ...headers,
    'x-amz-content-sha256': payload,
    'x-amz-date': timeOf(signing.now),
    ...(sessionToken === undefined ? {} : { 'x-amz-security-token': sessionToken }),
  };
  const signed = Object.entries({ ...sent, host: url.host }).toSorted(byName);
  const signature = await signatureOf(method, url, '', signed, payload, signing);

  return {
    ...sent,
    authorization: `${ALGORITHM} Credential=${accessKeyId}/${scopeOf(signing)},`
      + `SignedHeaders=${signed.map(([name]) => name).join(';')},Signature=${signature}`,
  };
}

/** An address that gives a file to who has it, for so many seconds, with what the query asks for. */
async function signedUrl(url: URL, query: Values, seconds: number, signing: Signing): Promise<string> {
  const { accessKeyId, sessionToken } = signing.credentials;
  const all = queryOf({
    ...query,
    'X-Amz-Algorithm': ALGORITHM,
    'X-Amz-Credential': `${accessKeyId}/${scopeOf(signing)}`,
    'X-Amz-Date': timeOf(signing.now),
    'X-Amz-Expires': String(seconds),
    'X-Amz-SignedHeaders': 'host',
    ...(sessionToken === undefined ? {} : { 'X-Amz-Security-Token': sessionToken }),
  });
  const signature = await signatureOf('GET', url, all, [['host', url.host]], UNSIGNED, signing);

  return `${url.origin}${url.pathname}?${all}&X-Amz-Signature=${signature}`;
}
