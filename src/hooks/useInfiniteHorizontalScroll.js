import { useEffect, useLayoutEffect, useRef } from "react";

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

export function getCopiesPerSide(itemCount) {
  if (itemCount < 2) return 0;
  if (itemCount <= 2) return 3;
  if (itemCount <= 5) return 2;
  return 1;
}

/**
 * High-performance infinite horizontal scroll for iOS Safari, Android Chrome, and desktop.
 * - Leaves touch/pen scrolling 100% native (no rAF scrollLeft mutations during momentum).
 * - Silently re-centers into the middle copy once scrolling settles (scrollend + debounce fallback).
 * - Adds mouse-only click-and-drag and step navigation with pending-target chaining.
 */
export default function useInfiniteHorizontalScroll({
  itemCount,
  copiesPerSide,
  reducedMotion,
}) {
  const trackRef = useRef(null);
  const metricsRef = useRef(null);
  const pendingTargetRef = useRef(null);
  const isDraggingRef = useRef(false);
  const suppressClickUntilRef = useRef(0);

  const canLoop = copiesPerSide > 0;

  useIsomorphicLayoutEffect(() => {
    const track = trackRef.current;
    if (!track || !canLoop) return;

    const measureMetrics = () => {
      const copy0 = track.querySelector('[data-copy-start="0"]');
      const copy1 = track.querySelector('[data-copy-start="1"]');
      if (!copy0 || !copy1) return null;

      const setStride = copy1.offsetLeft - copy0.offsetLeft;
      if (setStride <= 0) return null;

      const secondItem = copy0.nextElementSibling;
      const cardStride = secondItem
        ? secondItem.offsetLeft - copy0.offsetLeft
        : setStride;

      const metrics = {
        setStride,
        cardStride: cardStride > 0 ? cardStride : setStride,
        centerStart: copiesPerSide * setStride,
      };
      metricsRef.current = metrics;
      return metrics;
    };

    const jumpSilently = (targetLeft) => {
      const prevBehavior = track.style.scrollBehavior;
      track.style.scrollBehavior = "auto";
      track.scrollLeft = targetLeft;
      track.style.scrollBehavior = prevBehavior;
    };

    const normalizeScroll = () => {
      if (isDraggingRef.current) return;
      const metrics = metricsRef.current ?? measureMetrics();
      if (!metrics) return;

      const { setStride, centerStart } = metrics;
      const relative = track.scrollLeft - centerStart;
      const wrapped = ((relative % setStride) + setStride) % setStride;
      const target = centerStart + wrapped;

      if (Math.abs(track.scrollLeft - target) >= 1) {
        jumpSilently(target);
      }
    };

    const initialMetrics = measureMetrics();
    if (initialMetrics) {
      jumpSilently(initialMetrics.centerStart);
    }

    const supportsScrollEnd = "onscrollend" in window;
    let settleTimer = null;

    const handleScrollSettled = () => {
      if (
        pendingTargetRef.current !== null &&
        Math.abs(track.scrollLeft - pendingTargetRef.current) > 2
      ) {
        return;
      }
      pendingTargetRef.current = null;
      normalizeScroll();
    };

    const handleScroll = () => {
      const metrics = metricsRef.current ?? measureMetrics();
      if (metrics && !isDraggingRef.current && pendingTargetRef.current === null) {
        const { setStride } = metrics;
        const maxScroll = track.scrollWidth - track.clientWidth;
        const safetyMargin = setStride * 0.25;

        if (track.scrollLeft < safetyMargin) {
          jumpSilently(track.scrollLeft + setStride);
        } else if (maxScroll > 0 && track.scrollLeft > maxScroll - safetyMargin) {
          jumpSilently(track.scrollLeft - setStride);
        }
      }

      if (!supportsScrollEnd) {
        if (settleTimer) clearTimeout(settleTimer);
        settleTimer = setTimeout(handleScrollSettled, 140);
      }
    };

    const cancelPendingTarget = () => {
      pendingTargetRef.current = null;
    };

    // Mouse-only drag; touch and pen stay 100% native OS scroll.
    let dragPointerId = null;
    let dragStartX = 0;
    let dragStartScrollLeft = 0;
    let dragMoved = false;

    const handlePointerDown = (event) => {
      if (event.pointerType !== "mouse" || event.button !== 0) return;
      cancelPendingTarget();
      dragPointerId = event.pointerId;
      dragStartX = event.clientX;
      dragStartScrollLeft = track.scrollLeft;
      dragMoved = false;
    };

    const handlePointerMove = (event) => {
      if (dragPointerId !== event.pointerId) return;
      const deltaX = event.clientX - dragStartX;
      if (!dragMoved && Math.abs(deltaX) > 6) {
        dragMoved = true;
        isDraggingRef.current = true;
        track.classList.add("projects__archive-track--dragging");
        track.setPointerCapture(event.pointerId);
      }
      if (dragMoved) {
        track.scrollLeft = dragStartScrollLeft - deltaX;
      }
    };

    const finishDrag = (event) => {
      if (dragPointerId !== event.pointerId) return;
      if (dragMoved) {
        suppressClickUntilRef.current = performance.now() + 250;
        if (track.hasPointerCapture(event.pointerId)) {
          track.releasePointerCapture(event.pointerId);
        }
        track.classList.remove("projects__archive-track--dragging");
        isDraggingRef.current = false;
        normalizeScroll();
      }
      dragPointerId = null;
      dragMoved = false;
    };

    const handleResize = () => {
      const prevMetrics = metricsRef.current;
      const prevOffsetRatio =
        prevMetrics && prevMetrics.setStride > 0
          ? ((((track.scrollLeft - prevMetrics.centerStart) % prevMetrics.setStride) +
              prevMetrics.setStride) %
              prevMetrics.setStride) /
            prevMetrics.setStride
          : 0;

      const nextMetrics = measureMetrics();
      if (nextMetrics) {
        pendingTargetRef.current = null;
        jumpSilently(nextMetrics.centerStart + prevOffsetRatio * nextMetrics.setStride);
      }
    };

    track.addEventListener("scroll", handleScroll, { passive: true });
    if (supportsScrollEnd) {
      track.addEventListener("scrollend", handleScrollSettled, { passive: true });
    }
    track.addEventListener("touchstart", cancelPendingTarget, { passive: true });
    track.addEventListener("wheel", cancelPendingTarget, { passive: true });
    track.addEventListener("pointerdown", handlePointerDown);
    track.addEventListener("pointermove", handlePointerMove);
    track.addEventListener("pointerup", finishDrag);
    track.addEventListener("pointercancel", finishDrag);

    const resizeObserver =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(handleResize) : null;
    resizeObserver?.observe(track);

    return () => {
      if (settleTimer) clearTimeout(settleTimer);
      track.removeEventListener("scroll", handleScroll);
      if (supportsScrollEnd) {
        track.removeEventListener("scrollend", handleScrollSettled);
      }
      track.removeEventListener("touchstart", cancelPendingTarget);
      track.removeEventListener("wheel", cancelPendingTarget);
      track.removeEventListener("pointerdown", handlePointerDown);
      track.removeEventListener("pointermove", handlePointerMove);
      track.removeEventListener("pointerup", finishDrag);
      track.removeEventListener("pointercancel", finishDrag);
      track.classList.remove("projects__archive-track--dragging");
      resizeObserver?.disconnect();
    };
  }, [canLoop, copiesPerSide, itemCount]);

  const stepBy = (direction) => {
    const track = trackRef.current;
    if (!track) return;

    const metrics = metricsRef.current;
    const stepSize = metrics?.cardStride ?? 200;
    let targetLeft = (pendingTargetRef.current ?? track.scrollLeft) + direction * stepSize;

    if (canLoop && metrics) {
      const { setStride } = metrics;
      const maxScroll = track.scrollWidth - track.clientWidth;
      const margin = setStride * 0.5;

      if (targetLeft < margin) {
        const prevBehavior = track.style.scrollBehavior;
        track.style.scrollBehavior = "auto";
        track.scrollLeft += setStride;
        track.style.scrollBehavior = prevBehavior;
        targetLeft += setStride;
      } else if (maxScroll > 0 && targetLeft > maxScroll - margin) {
        const prevBehavior = track.style.scrollBehavior;
        track.style.scrollBehavior = "auto";
        track.scrollLeft -= setStride;
        track.style.scrollBehavior = prevBehavior;
        targetLeft -= setStride;
      }
    }

    pendingTargetRef.current = targetLeft;
    track.scrollTo({
      left: targetLeft,
      behavior: reducedMotion ? "auto" : "smooth",
    });

    if (reducedMotion) {
      pendingTargetRef.current = null;
    }
  };

  const shouldSuppressClick = () => performance.now() < suppressClickUntilRef.current;

  return { trackRef, stepBy, shouldSuppressClick };
}
