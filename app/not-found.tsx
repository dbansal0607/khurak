import Link from "next/link";
export default function NotFound() {
  return (
    <main id="main" className="narrow panel">
      <h1>Card unavailable</h1>
      <p lang="hi">यह कार्ड उपलब्ध नहीं है। नया कार्ड माँगें।</p>
      <p>
        The link may have expired, or this private draft belongs to another
        browser.
      </p>
      <Link href="/">Return to Khurak</Link>
    </main>
  );
}
