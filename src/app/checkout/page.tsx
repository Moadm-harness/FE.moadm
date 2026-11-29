import { KitResult } from "./kit-result";

// Page depends entirely on the URL (answers or ?kit=), so render it per request.
export const instant = false;

export default async function CheckoutPage({ searchParams }: PageProps<"/checkout">) {
  return <KitResult sp={await searchParams} />;
}
