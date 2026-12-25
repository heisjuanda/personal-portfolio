import RESPONSIVE_IMAGES from "../../views/data/responsive.images.js";
import "./Picture.css";

const IMAGES_PREFIX = "/images/";

function normalizeSrc(src) {
  if (!src || /^(?:https?:)?\/\/|^data:/i.test(src)) return src;
  return src.startsWith("/") ? src : `/${src}`;
}

export function buildManifestSrcSet(src) {
  const normalized = normalizeSrc(src);
  if (!normalized?.startsWith(IMAGES_PREFIX)) return null;

  const key = normalized.slice(IMAGES_PREFIX.length);
  const entry = RESPONSIVE_IMAGES[key];
  if (!entry) return null;

  const base = normalized.replace(/\.avif$/i, "");
  const srcSet =
    entry.sizes.length > 1
      ? entry.sizes
          .map((w) => `${w === entry.width ? normalized : `${base}-${w}.avif`} ${w}w`)
          .join(", ")
      : undefined;

  return {
    src: normalized,
    srcSet,
    width: entry.width,
    height: entry.height,
  };
}

export default function Picture({
  src,
  srcSet,
  sizes,
  sources,
  type = "image/avif",
  width,
  height,
  decoding = "async",
  pictureClassName,
  ref,
  ...imgProps
}) {
  const normalizedSrc = normalizeSrc(src);
  const manifest = !sources && !srcSet ? buildManifestSrcSet(normalizedSrc) : null;
  const resolvedSrcSet = srcSet ?? manifest?.srcSet;
  const useManifestDims = width == null && height == null;
  const resolvedWidth = useManifestDims ? manifest?.width : width;
  const resolvedHeight = useManifestDims ? manifest?.height : height;

  const img = (
    <img
      ref={ref}
      src={normalizedSrc}
      width={resolvedWidth}
      height={resolvedHeight}
      decoding={decoding}
      {...imgProps}
    />
  );

  if (sources?.length) {
    return (
      <picture className={pictureClassName ?? "picture-contents"}>
        {sources.map((source) => (
          <source
            key={`${source.media ?? ""}|${source.type ?? ""}|${source.srcSet}`}
            {...source}
          />
        ))}
        {img}
      </picture>
    );
  }

  if (resolvedSrcSet) {
    return (
      <picture className={pictureClassName ?? "picture-contents"}>
        <source type={type} srcSet={resolvedSrcSet} sizes={sizes} />
        {img}
      </picture>
    );
  }

  return img;
}
