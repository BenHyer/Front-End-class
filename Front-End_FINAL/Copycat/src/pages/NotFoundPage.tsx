import { usePageTitle } from "../lib/usePageTitle";

export default function NotFoundPage() {
  usePageTitle("Page not found")
  return <h1 className="text-3xl font-bold">Page not found</h1>
}
