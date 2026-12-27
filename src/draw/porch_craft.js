// Visual treatment of an already-modelled timber porch post. All dimensions
// stay inside the existing 0.115 m half-width post collider in physics.js.
export function timberPorchPost(post, detail, q, ang, half, fl, zb, timber, joint, peg) {
  const c = Math.cos(ang), s = Math.sin(ang), cut = half * .28;
  const at = (u, v) => [q[0] + c * u - s * v, q[1] + s * u + c * v];
  const outline = [
    [-half + cut, -half], [half - cut, -half],
    [half, -half + cut], [half, half - cut],
    [half - cut, half], [-half + cut, half],
    [-half, half - cut], [-half, -half + cut],
  ].map(([u, v]) => at(u, v));
  post.prism(outline, fl, zb, timber, .9, { top: false });

  // A short squared joint at the post/beam meeting, within the post collider.
  // It goes into a near-distance mesh; the structural post remains at all LODs.
  const edge = Math.min(.098, half + .023), low = zb - .09, high = zb;
  detail.box(q, ang, edge, edge, low, high, joint, .9, { top: false });
  const z = (low + high) / 2, r = .013, v = -edge - .001;
  detail.quad([...at(-r, v), z - r], [...at(r, v), z - r],
    [...at(r, v), z + r], [...at(-r, v), z + r], peg, .9);
}
