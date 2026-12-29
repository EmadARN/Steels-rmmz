import Image, { type ImageProps } from "next/image";

export function ProductImage({
  src,
  alt,
  ...props
}: Omit<ImageProps, "src" | "unoptimized"> & { src: string }) {
  // Stored media may use an external origin or a versioned URL. Only plain local paths use the optimizer.
  const optimize = src.startsWith("/") && !src.startsWith("//") && !/[?#]/.test(src);
  return <Image {...props} src={src} alt={alt} unoptimized={!optimize} />;
}
