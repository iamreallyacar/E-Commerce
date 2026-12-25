import { acceptPaymentNotice } from "@/orders";

const MAX_WEBHOOK_BODY_BYTES = 256 * 1024;

async function readBodyWithinLimit(request: Request): Promise<{ ok: true; body: string } | { ok: false }> {
  if (request.body === null) {
    const body = await request.text();
    if (Buffer.byteLength(body, "utf8") > MAX_WEBHOOK_BODY_BYTES) {
      return { ok: false };
    }
    return { ok: true, body };
  }
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  try {
    let reading = true;
    while (reading) {
      const { done, value } = await reader.read();
      if (done) {
        reading = false;
        continue;
      }
      totalBytes += value.byteLength;
      if (totalBytes > MAX_WEBHOOK_BODY_BYTES) {
        await reader.cancel().catch(() => {});
        return { ok: false };
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  return { ok: true, body: Buffer.concat(chunks, totalBytes).toString("utf8") };
}

export async function POST(request: Request): Promise<Response> {
  const signature = request.headers.get("stripe-signature");
  if (signature === null || signature.length === 0) {
    return new Response(null, { status: 400 });
  }

  const contentLength = request.headers.get("content-length");
  if (contentLength !== null) {
    const parsedLength = Number.parseInt(contentLength, 10);
    if (Number.isFinite(parsedLength) && parsedLength > MAX_WEBHOOK_BODY_BYTES) {
      return new Response(null, { status: 413 });
    }
  }

  const readResult = await readBodyWithinLimit(request);
  if (!readResult.ok) {
    return new Response(null, { status: 413 });
  }

  const outcome = await acceptPaymentNotice(readResult.body, signature);
  if (!outcome.ok) {
    return new Response(null, { status: 400 });
  }
  return new Response(null, { status: 200 });
}
