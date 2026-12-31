import { revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { dodo, PRODUCT, SPONSORS_TAG } from "@/features/sponsor/dodo";

// Where Dodo sends a brand after paying: straight to the library, with its name already up.
export async function GET(request: NextRequest) {
  const id = request.nextUrl.searchParams.get("subscription_id") ?? "";
  let paid = false;
  if (/^sub_\w+$/.test(id)) {
    try {
      const sub = await dodo<{ status: string; product_id: string }>(`/subscriptions/${id}`);
      paid = sub.status === "active" && sub.product_id === PRODUCT;
    } catch (error) {
      console.error("Could not check the new sponsor", error);
    }
  }
  if (paid) revalidateTag(SPONSORS_TAG, { expire: 0 });
  redirect(paid ? "/component" : "/sponsor?unpaid");
}
