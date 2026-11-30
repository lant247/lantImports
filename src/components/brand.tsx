import Link from "next/link";
import Image from "next/image";

export function Brand() {
  return (
    <Link href="/" className="brand" aria-label="Lant Imports home">
      <span className="brand-logo" aria-hidden="true">
        <Image src="/assets/lant-imports-logo.webp" alt="" width={37} height={37} />
      </span>
      <span>Lant Imports</span>
    </Link>
  );
}
