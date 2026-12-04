/**
 * Screen positions of the hotspots, computed in the render loop (3D side)
 * and read by the interface (DOM side). This avoids one React root per
 * point of interest.
 */
export const hotspotScreen = new Map<string, { x: number; y: number; visible: boolean }>();
