import { useState, useEffect, type ReactNode } from "react";
import { proxyImageUrl } from "@/lib/proxy-image-url";

interface ResilientProductImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  loading?: "eager" | "lazy";
  fallback: ReactNode;
}

/**
 * Renders a proxied storage image with one automatic cache-busting retry
 * before falling back to a clean placeholder instead of a broken image icon.
 */
const ResilientProductImage = ({
  src,
  alt,
  className,
  loading = "lazy",
  fallback,
}: ResilientProductImageProps) => {
  const proxiedSrc = proxyImageUrl(src);
  const [retryCount, setRetryCount] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setRetryCount(0);
    setFailed(false);
  }, [proxiedSrc]);

  if (!proxiedSrc || failed) {
    return <>{fallback}</>;
  }

  const resolvedSrc =
    retryCount > 0
      ? `${proxiedSrc}${proxiedSrc.includes("?") ? "&" : "?"}retry=${retryCount}`
      : proxiedSrc;

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      className={className}
      loading={loading}
      decoding="async"
      onError={() => {
        if (retryCount < 1) {
          setRetryCount((count) => count + 1);
        } else {
          setFailed(true);
        }
      }}
    />
  );
};

export default ResilientProductImage;
