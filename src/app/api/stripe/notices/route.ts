import { acceptPaymentNotice } from "@/orders";

const MAX_WEBHOOK_BODY_BYTES = 256 * 1024;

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

  const body = await request.text();
  if (Buffer.byteLength(body, "utf8") > MAX_WEBHOOK_BODY_BYTES) {
    return new Response(null, { status: 413 });
  }

  const outcome = await acceptPaymentNotice(body, signature);
  if (!outcome.ok) {
    return new Response(null, { status: 400 });
  }
  return new Response(null, { status: 200 });
}
