import { acceptPaymentNotice } from "@/orders";

export async function POST(request: Request): Promise<Response> {
  const signature = request.headers.get("stripe-signature");
  if (signature === null || signature.length === 0) {
    return new Response(null, { status: 400 });
  }

  const body = await request.text();
  const outcome = await acceptPaymentNotice(body, signature);
  if (!outcome.ok) {
    return new Response(null, { status: 400 });
  }
  return new Response(null, { status: 200 });
}
