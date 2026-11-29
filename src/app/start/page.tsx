import { Quiz } from "./quiz";

// Reads step/answers from the URL on every request.
export const instant = false;

export default async function StartPage({ searchParams }: PageProps<"/start">) {
  return <Quiz sp={await searchParams} />;
}
