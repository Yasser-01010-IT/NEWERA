/**
 * Tiny floating labels anchored in 3D. The 3D components declare them
 * (useTag), the Projector computes their screen position every frame and the
 * DOM layer (TagLayer) displays them. No React root lives inside the canvas.
 */

import { useEffect, useRef, useSyncExternalStore } from 'react';
import * as THREE from 'three';

export interface Tag {
  id: string;
  text: string;
  sub?: string;
  tone?: string;
  /** Position fixe, ou fonction suivant un objet animé. */
  pos: THREE.Vector3 | (() => THREE.Vector3);
  on: boolean;
  el: HTMLElement | null;
}

const tags = new Map<string, Tag>();
const listeners = new Set<() => void>();
let snapshot: Tag[] = [];

function emit() {
  snapshot = [...tags.values()];
  listeners.forEach(l => l());
}

export function allTags() {
  return tags;
}

export function useTagList() {
  return useSyncExternalStore(
    cb => { listeners.add(cb); return () => listeners.delete(cb); },
    () => snapshot,
  );
}

interface TagOptions {
  sub?: string;
  tone?: string;
}

/** Déclare une étiquette ; `on` peut changer à chaque rendu. */
export function useTag(id: string, pos: Tag['pos'], text: string, on: boolean, opts: TagOptions = {}) {
  const ref = useRef<Tag | null>(null);
  useEffect(() => {
    const tag: Tag = { id, text, pos, on, el: null, ...opts };
    ref.current = tag;
    tags.set(id, tag);
    emit();
    return () => { tags.delete(id); ref.current = null; emit(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  const tag = ref.current;
  if (tag) {
    tag.pos = pos;
    tag.on = on;
    if (tag.text !== text || tag.sub !== opts.sub) {
      tag.text = text;
      tag.sub = opts.sub;
      if (tag.el) {
        const t = tag.el.querySelector('b');
        const s = tag.el.querySelector('small');
        if (t) t.textContent = text;
        if (s) s.textContent = opts.sub ?? '';
      }
    }
  }
}
