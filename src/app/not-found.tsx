import Link from "next/link";
import { connection } from "next/server";
import { copy } from "@/components/manga/copy";
import "./(site)/manga.css";

/**
 * Unmatched addresses. Outside the site shell, so it carries its own way back.
 * Rendered per request (connection()), so its scripts carry the CSP nonce instead of being blocked as a prerender.
 */
export default async function NotFound() {
  await connection();
  return (
    <div className="site" data-theme="dark">
      <main className="lost">
        <div className="m-wrap lost-in">
          <p className="lost-code num">404</p>
          <h1 className="m-title">{copy.lost.title}</h1>
          <span className="m-rule" aria-hidden="true" />
          <p className="m-sub">{copy.lost.body}</p>
          <Link href="/" className="m-btn">
            {copy.lost.back}
          </Link>
        </div>
      </main>
    </div>
  );
}
