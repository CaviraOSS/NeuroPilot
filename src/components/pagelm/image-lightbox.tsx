// ImageLightbox — clean-room PageLM component inspired by the public Wensity
// Image Lightbox preview (https://ui.wensity.com/components/image-lightbox).
// No upstream source or icons were copied. Behaviour matched: full-viewport
// dim stage holding the image at its natural aspect, caption footer, zoom
// controls with a spring-animated scale, keyboard Escape / +/- / 0 shortcuts,
// focus return and scroll lock, reduced-motion crossfade.
'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import './image-lightbox.css';

export type ImageLightboxProps = {
  open: boolean;
  onClose: () => void;
  src: string | null;
  alt: string;
  title?: string;
  caption?: string;
  meta?: string;
  actions?: ReactNode;
  reducedMotion?: boolean;
};

const MIN_ZOOM = 0.6;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.25;

export function ImageLightbox({
  open,
  onClose,
  src,
  alt,
  title,
  caption,
  meta,
  actions,
  reducedMotion = false,
}: ImageLightboxProps) {
  const osReduced = useReducedMotion();
  const still = Boolean(reducedMotion || osReduced);
  const [zoom, setZoom] = useState(1);
  const closeRef = useRef<HTMLButtonElement>(null);
  const restoreRef = useRef<Element | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const clampZoom = (value: number) => Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Math.round(value * 100) / 100));

  const stepZoom = useCallback((delta: number) => {
    setZoom(prev => clampZoom(prev + delta));
  }, []);

  useEffect(() => {
    if (!open) return;
    restoreRef.current = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const timer = window.setTimeout(() => closeRef.current?.focus(), 20);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      } else if (event.key === '+' || event.key === '=') {
        event.preventDefault();
        stepZoom(ZOOM_STEP);
      } else if (event.key === '-') {
        event.preventDefault();
        stepZoom(-ZOOM_STEP);
      } else if (event.key === '0') {
        event.preventDefault();
        setZoom(1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
      const restore = restoreRef.current;
      if (restore instanceof HTMLElement) restore.focus({ preventScroll: true });
    };
  }, [open, onClose, stepZoom]);

  useEffect(() => {
    if (!open) setZoom(1);
  }, [open]);

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open && src ? (
        <motion.div
          className="pg-lb"
          role="dialog"
          aria-modal="true"
          aria-label={title ? `${title} preview` : 'Image preview'}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={still ? { duration: 0.12 } : { duration: 0.18 }}
          onPointerDown={event => {
            if (event.target === event.currentTarget) onClose();
          }}
        >
          <div className="pg-lb__top">
            <div className="pg-lb__heading">
              {title ? <strong>{title}</strong> : null}
              {meta ? <span>{meta}</span> : null}
            </div>
            <div className="pg-lb__controls">
              {actions}
              <button
                type="button"
                className="pg-lb__btn"
                aria-label="Zoom out"
                onClick={() => stepZoom(-ZOOM_STEP)}
                disabled={zoom <= MIN_ZOOM}
              >
                −
              </button>
              <button
                type="button"
                className="pg-lb__btn pg-lb__zoom"
                aria-label="Reset zoom"
                onClick={() => setZoom(1)}
              >
                {Math.round(zoom * 100)}%
              </button>
              <button
                type="button"
                className="pg-lb__btn"
                aria-label="Zoom in"
                onClick={() => stepZoom(ZOOM_STEP)}
                disabled={zoom >= MAX_ZOOM}
              >
                +
              </button>
              <button ref={closeRef} type="button" className="pg-lb__btn pg-lb__close" aria-label="Close preview" onClick={onClose}>
                Close
              </button>
            </div>
          </div>

          <motion.div
            className="pg-lb__stage"
            onPointerDown={event => {
              if (event.target === event.currentTarget) onClose();
            }}
          >
            <motion.img
              key={src}
              src={src}
              alt={alt}
              className="pg-lb__image"
              draggable={false}
              initial={still ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: zoom }}
              transition={
                still
                  ? { duration: 0.12 }
                  : { type: 'spring', stiffness: 360, damping: 30, mass: 0.7 }
              }
              onDoubleClick={() => setZoom(prev => (prev >= 1.6 ? 1 : 1.75))}
            />
          </motion.div>

          <div className="pg-lb__foot">
            <p>{caption || alt}</p>
            <span>Esc to close · double-click to zoom</span>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}

export default ImageLightbox;
