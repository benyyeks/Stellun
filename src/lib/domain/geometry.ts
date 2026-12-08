/**
 * Re-export flow geometry so domain code and older imports stay in sync.
 * Single source of truth: @/lib/flow/geometry
 */
export {
  naca4Points,
  ellipsePoints,
  cylinderPoints,
  profilePolyline,
  rotatePolyline,
} from "@/lib/flow/geometry";
