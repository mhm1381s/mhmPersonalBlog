import type { ImageLoaderProps } from "next/image";

export default function mediaLoader({src,width}:ImageLoaderProps) {
  return src + (src.includes("?") ? "&" : "?") + "w=" + width;
}
