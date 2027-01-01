import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { fileStoreContract } from '../../main/engine/index.js';
import { s3Files } from '../../main/s3/index.js';
import { signedHeaders, signedUrl } from '../../main/s3/signature.js';

const endpoint = process.env['DOMAIN_SPEC_S3'];
const place = {
  endpoint: endpoint ?? 'https://s3.example',
  region: 'us-east-1',
  credentials: { accessKeyId: 'test', secretAccessKey: 'test-secret' },
};
const plan = { id: 'f1', name: 'Plän.pdf', type: 'application/pdf' };

afterEach(() => vi.restoreAllMocks());

// The examples of AWS's own documentation of the signature.
describe('the signature', () => {
  const signing = {
    region: 'us-east-1',
    credentials: { accessKeyId: 'AKIAIOSFODNN7EXAMPLE', secretAccessKey: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY' },
    now: Temporal.Instant.from('2013-05-24T00:00:00Z'),
  };
  const url = new URL('https://examplebucket.s3.amazonaws.com/test.txt');

  it('of a request is that of the documentation', async () => {
    const empty = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
    const { authorization } = await signedHeaders('GET', url, { range: 'bytes=0-9' }, signing, empty);

    expect(authorization).toBe(
      'AWS4-HMAC-SHA256 Credential=AKIAIOSFODNN7EXAMPLE/20130524/us-east-1/s3/aws4_request,'
        + 'SignedHeaders=host;range;x-amz-content-sha256;x-amz-date,'
        + 'Signature=f0e8bdb87c964420e857bd35b5d6ed310bd44f0170aba48dd91039c6036bdb41',
    );
  });

  it('of an address is that of the documentation', async () => {
    expect(await signedUrl(url, {}, 86_400, signing)).toMatch(
      /&X-Amz-Signature=aeeed9bbccd4d02ee5c0109b86d86835f995330da4c265957d157751f604d404$/,
    );
  });
});

describe('the files in S3', () => {
  const answers = (...given: readonly (Response | Error)[]) => {
    const left = [...given];

    return vi.spyOn(globalThis, 'fetch').mockImplementation(async () => {
      const next = left.shift();

      if (next === undefined || next instanceof Error) {
        throw next ?? new Error('asked too often');
      }

      return next;
    });
  };

  const store = (options: Partial<Parameters<typeof s3Files>[0]> = {}) =>
    s3Files({ ...place, endpoint: 'https://s3.example/base/', bucket: 'files', ...options }).storeOf('acme.com');

  it('are under the tenant, below the address of the storage', async () => {
    const asked = answers(new Response());

    await store().put('f1', new File(['x'], 'x.html', { type: 'text/html' }));

    expect(String(asked.mock.calls[0]?.[0])).toBe('https://s3.example/base/files/acme.com/f1');
    expect(asked.mock.calls[0]?.[1]?.headers).toMatchObject({ 'content-type': 'application/octet-stream' });
  });

  it('are asked for again where the storage is busy or not reached', async () => {
    const asked = answers(new Response(null, { status: 503 }), new TypeError('no network'), new Response());

    await store().put('f1', new File(['x'], 'x'));
    expect(asked).toHaveBeenCalledTimes(3);
  });

  it('tell what the storage refuses, without asking again', async () => {
    const refused = '<Error><Code>AccessDenied</Code></Error>';
    const asked = answers(new Response(refused, { status: 403 }), new Response(null, { status: 403 }));

    await expect(store().put('f1', new File(['x'], 'x'))).rejects.toThrow('take a content: 403 AccessDenied.');
    await expect(store().url(plan)).rejects.toThrow('say whether a content is there: 403.');
    expect(asked).toHaveBeenCalledTimes(2);
  });

  it('take credentials that change, with their token', async () => {
    const asked = answers(new Response(), new Response());
    let count = 0;
    const credentials = async () => {
      count += 1;

      return { accessKeyId: `key${count}`, secretAccessKey: 's', sessionToken: `token${count}` };
    };
    const url = await store({ credentials }).url(plan);

    expect(asked.mock.calls[0]?.[1]?.headers).toMatchObject({ 'x-amz-security-token': 'token1' });
    expect(url).toContain('X-Amz-Security-Token=token2');
  });

  it('have addresses for seven days at most, and a tenant', () => {
    expect(() => store({ urlLifetime: Temporal.Duration.from({ days: 8 }) })).toThrow(RangeError);
    expect(() => store({ urlLifetime: new Temporal.Duration() })).toThrow(RangeError);
    expect(() => s3Files({ ...place, bucket: 'files' }).storeOf('..')).toThrow(RangeError);
  });
});

describe.skipIf(endpoint === undefined)('the files in a real storage', () => {
  const bucketOf = async () => {
    const bucket = `test-${crypto.randomUUID()}`;
    const url = new URL(`/${bucket}`, endpoint);
    const now = Temporal.Now.instant();
    const made = await fetch(url, { method: 'PUT', headers: await signedHeaders('PUT', url, {}, { ...place, now }) });

    expect(made.status).toBe(200);

    return bucket;
  };

  let bucket = '';

  beforeAll(async () => {
    bucket = await bucketOf();
  });

  it('keep the contract', async () => {
    const empty = await bucketOf();

    await fileStoreContract(() => s3Files({ ...place, bucket: empty }).storeOf);
  });

  it('are downloads by their name, shown only where nothing runs, and given in parts', async () => {
    const store = s3Files({ ...place, bucket }).storeOf('acme');

    await store.put('f1', new File(['0123456789'], 'old'));

    const url = await store.url(plan) ?? '';
    const shown = await fetch(url, { headers: { Range: 'bytes=2-4' } });

    expect([shown.status, await shown.text()]).toEqual([206, '234']);
    expect(shown.headers.get('Content-Type')).toBe('application/pdf');
    expect(shown.headers.get('Content-Disposition')).toBe(
      'inline; filename="Pl_n.pdf"; filename*=UTF-8\'\'Pl%C3%A4n.pdf',
    );

    const page = await fetch(await store.url({ id: 'f1', name: 'a\'(1)*.html', type: 'text/html' }) ?? '');

    expect(page.headers.get('Content-Disposition')).toMatch(/^attachment/);
    expect((await fetch(url.replace('/acme/', '/zeta/'))).status).toBe(403);
    expect((await fetch(url.split('?')[0] ?? '')).status).toBe(403);
  });

  it('are at no address that is too old', async () => {
    const clock = () => Temporal.Now.instant().subtract({ minutes: 5 });
    const store = s3Files({ ...place, bucket, clock, urlLifetime: Temporal.Duration.from({ minutes: 4 }) })
      .storeOf('acme');

    await store.put('f1', new File(['x'], 'x'));
    expect((await fetch(await store.url(plan) ?? '')).status).toBe(403);
  });

  it('are deleted, however many', async () => {
    const store = s3Files({ ...place, bucket }).storeOf('many');
    const ids = Array.from({ length: 25 }, (_, index) => `f${index}`);

    await Promise.all(ids.map((id) => store.put(id, new File(['x'], 'x'))));
    await store.remove(ids);

    expect(await Promise.all(ids.map((id) => store.url({ ...plan, id })))).toEqual(ids.map(() => undefined));
  });
});
