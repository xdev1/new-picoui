export { bodyOf, isAppId, statusOf };

/** Of any app, also one the server does not know: those with a build of their own are only in the shell's list. */
const isAppId = (text: string) => /^[a-z][a-z0-9-]{0,63}$/.test(text);

const statusOf = (status: number) => new Response(null, { status });

/** The body as an object; an empty one for anything else. */
async function bodyOf(request: Request): Promise<Partial<Record<string, unknown>>> {
  const body: unknown = await request.json().catch(() => null);

  return typeof body === 'object' && body !== null && !Array.isArray(body) ? body : {};
}
