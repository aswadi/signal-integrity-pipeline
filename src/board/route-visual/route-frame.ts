import type { Viewbox } from "graphics-debug"

/** The fixed framing of one problem: the selected copper's focus, a pane slot beside it and their union. */
export interface RouteFrame {
  focus: Viewbox
  pane: Viewbox
  camera: Viewbox
  unit: number
}

/** Prefer a roughly 8:5 camera for a board and its stage pane. */
const CAMERA_ASPECT_RATIO = 1.6

/** Keep a small border around the copper and separate it from the pane. */
const CAMERA_BORDER = 0.06

const CAMERA_GAP = 0.03

/** Keep the stage pane legible in a compact camera. */
const MINIMUM_SIDE_PANE_HEIGHT_RATIO = 0.6

const MINIMUM_BOTTOM_PANE_WIDTH_RATIO = 0.35

/** A focus box with a pane slot on whichever side brings the camera closest to 1.6:1. */
export function routeFrame(box: Viewbox): RouteFrame {
  const margin =
    Math.max(box.maxX - box.minX, box.maxY - box.minY, 1e-3) * CAMERA_BORDER
  const focus = {
    minX: box.minX - margin,
    maxX: box.maxX + margin,
    minY: box.minY - margin,
    maxY: box.maxY + margin,
  }
  const width = focus.maxX - focus.minX
  const height = focus.maxY - focus.minY
  const gap = Math.max(width, height) * CAMERA_GAP
  const side = Math.max(
    MINIMUM_SIDE_PANE_HEIGHT_RATIO * height,
    CAMERA_ASPECT_RATIO * height - width,
  )
  const below = Math.max(
    MINIMUM_BOTTOM_PANE_WIDTH_RATIO * width,
    width / CAMERA_ASPECT_RATIO - height,
  )
  const sideAspect = (width + gap + side) / height
  const belowAspect = width / (height + gap + below)
  const right =
    Math.abs(Math.log(sideAspect / CAMERA_ASPECT_RATIO)) <=
    Math.abs(Math.log(belowAspect / CAMERA_ASPECT_RATIO))
  let pane = {
    minX: focus.minX,
    maxX: focus.maxX,
    minY: focus.minY - gap - below,
    maxY: focus.minY - gap,
  }
  if (right)
    pane = {
      minX: focus.maxX + gap,
      maxX: focus.maxX + gap + side,
      minY: focus.minY,
      maxY: focus.maxY,
    }
  const camera = {
    minX: Math.min(focus.minX, pane.minX),
    maxX: Math.max(focus.maxX, pane.maxX),
    minY: Math.min(focus.minY, pane.minY),
    maxY: Math.max(focus.maxY, pane.maxY),
  }
  return {
    focus,
    pane,
    camera,
    unit: Math.max(camera.maxX - camera.minX, camera.maxY - camera.minY) / 100,
  }
}
