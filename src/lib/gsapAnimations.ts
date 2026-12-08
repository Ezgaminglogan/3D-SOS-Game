import gsap from "gsap";
import type { Object3D } from "three";

/** Letter piece drops in and slams onto the tile. */
export const slamDown = (obj: Object3D, restY: number) =>
  gsap.timeline()
    .fromTo(obj.position, { y: restY + 1.6 }, { y: restY, duration: 0.32, ease: "back.out(2)" }, 0)
    .fromTo(obj.scale, { x: 1.35, y: 1.35, z: 1.35 }, { x: 1, y: 1, z: 1, duration: 0.32, ease: "back.out(2)" }, 0);

/** Endless subtle pulse for the keyboard cursor frame. */
export const hoverPulse = (obj: Object3D) =>
  gsap.to(obj.scale, { x: 1.06, z: 1.06, duration: 0.55, ease: "sine.inOut", yoyo: true, repeat: -1 });

/** Strike beam slashes across the scored triplet. */
export const slash = (obj: Object3D, length: number, delay = 0) =>
  gsap.fromTo(obj.scale, { x: 0.001 }, { x: length, duration: 0.28, delay, ease: "power4.out" });

/** Camera/board punch on multi-SOS combos. */
export const shake = (obj: Object3D, strength = 0.12) => {
  const { x, z } = obj.position;
  return gsap.timeline()
    .to(obj.position, { x: x + strength, z: z - strength, duration: 0.04 })
    .to(obj.position, { x: x - strength, z: z + strength, duration: 0.05 })
    .to(obj.position, { x: x + strength / 2, duration: 0.04 })
    .to(obj.position, { x, z, duration: 0.12, ease: "power2.out" });
};

export const popIn = (el: Element | null) =>
  el && gsap.fromTo(el, { scale: 0.6, opacity: 0, y: 12 }, { scale: 1, opacity: 1, y: 0, duration: 0.3, ease: "back.out(2.4)" });

export const stamp = (el: Element | null) =>
  el && gsap.timeline()
    .fromTo(el, { scale: 2.4, rotate: -14, opacity: 0 }, { scale: 1, rotate: -6, opacity: 1, duration: 0.25, ease: "back.out(2)" })
    .to(el, { opacity: 0, scale: 0.9, duration: 0.25, delay: 0.75 });

export const bump = (el: Element | null) =>
  el && gsap.fromTo(el, { scale: 1.5 }, { scale: 1, duration: 0.35, ease: "back.out(3)" });
