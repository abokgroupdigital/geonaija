import Image from "next/image";

/** The official GeoNaija symbol (pin + G + map of Nigeria), cut from the supplied logo. Never redrawn. */
export default function BrandMark({ size = 36, className = "" }: { size?: number; className?: string }) {
  return <Image src="/brand/geonaija-symbol-128.png" width={size} height={size} alt="GeoNaija logo" priority className={className} />;
}
