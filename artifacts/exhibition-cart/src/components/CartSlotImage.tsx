"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface CartSlotImageProps {
  src: string;
  alt?: string;
  crossOrigin?: "" | "anonymous" | "use-credentials";
  className?: string;
  layoutKey?: string;
}

/**
 * Renders an item image fitted inside its shelf/poster slot at its natural aspect ratio,
 * aligned to the bottom-center. Unlike relying solely on `object-fit: contain`, sizing the
 * <img> element itself to match the fitted ratio prevents html2canvas exports from
 * stretching images inside tall narrow slots (such as 3-column bunko shelves).
 */
export function CartSlotImage({
  src,
  alt = "",
  crossOrigin,
  className = "",
  layoutKey,
}: CartSlotImageProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const [fitMode, setFitMode] = useState<"width" | "height" | null>(null);

  const updateFitMode = useCallback(() => {
    const box = containerRef.current;
    const img = imgRef.current;
    if (!box || !img || !img.complete || img.naturalWidth === 0 || img.naturalHeight === 0) {
      return;
    }
    const boxW = box.clientWidth;
    const boxH = box.clientHeight;
    if (boxW === 0 || boxH === 0) return;

    const boxRatio = boxW / boxH;
    const imgRatio = img.naturalWidth / img.naturalHeight;
    setFitMode(imgRatio >= boxRatio ? "width" : "height");
  }, []);

  useEffect(() => {
    setFitMode(null);
    updateFitMode();
  }, [src, layoutKey, updateFitMode]);

  useEffect(() => {
    const box = containerRef.current;
    if (!box || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      updateFitMode();
    });
    observer.observe(box);
    return () => observer.disconnect();
  }, [updateFitMode]);

  const sizeClass =
    fitMode === "width"
      ? "w-full h-auto max-h-full"
      : fitMode === "height"
      ? "h-full w-auto max-w-full"
      : "w-full h-full";

  return (
    <div
      ref={containerRef}
      className="w-full h-full flex flex-col justify-end items-center overflow-hidden"
    >
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        crossOrigin={crossOrigin}
        onLoad={updateFitMode}
        className={`${sizeClass} object-contain object-bottom ${className}`.trim()}
      />
    </div>
  );
}

/**
 * Enforces natural aspect-ratio dimensions on `object-fit: contain` images inside cloned
 * html2canvas documents, because html2canvas ignores `object-fit` and stretches images
 * to their full CSS box.
 */
export function applyObjectContainDimensionsForExport(
  orig: HTMLElement,
  cloned: HTMLElement,
  computedStyle: CSSStyleDeclaration
) {
  if (orig.tagName !== "IMG" || computedStyle.objectFit !== "contain") return;
  if (!orig.closest("#export-cart-wrapper")) return;

  const origImg = orig as HTMLImageElement;
  const natW = origImg.naturalWidth;
  const natH = origImg.naturalHeight;
  if (!(natW > 0 && natH > 0)) return;

  const parent = origImg.parentElement;
  const parentStyle = parent ? window.getComputedStyle(parent) : null;
  const boxW = parentStyle ? parseFloat(parentStyle.width) : parseFloat(computedStyle.width);
  const boxH = parentStyle ? parseFloat(parentStyle.height) : parseFloat(computedStyle.height);
  if (!(boxW > 0 && boxH > 0)) return;

  const boxRatio = boxW / boxH;
  const imgRatio = natW / natH;
  const renderW = imgRatio >= boxRatio ? boxW : boxH * imgRatio;
  const renderH = imgRatio >= boxRatio ? boxW / imgRatio : boxH;

  cloned.style.setProperty("width", `${renderW}px`, "important");
  cloned.style.setProperty("height", `${renderH}px`, "important");
  cloned.style.setProperty("max-width", "none", "important");
  cloned.style.setProperty("max-height", "none", "important");
  cloned.style.setProperty("flex-shrink", "0", "important");
}
