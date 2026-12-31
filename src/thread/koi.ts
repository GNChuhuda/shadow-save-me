const gold = {
  edge: '#ffb541',
  pearl: '#fffced',
  flank: '#ffd675',
  tip: '#ff983252',
  ray: '#fff7ba',
  spot: '#f15b21',
  scale: '#bd6414',
  eye: '#472112',
};
const violet = {
  edge: '#ae82ff',
  pearl: '#fbf3ff',
  flank: '#d8b9ff',
  tip: '#775bff66',
  ray: '#f3e1ff',
  spot: '#6a43ec',
  scale: '#4f35a7',
  eye: '#25194d',
};

/** Top-down koi. The heading follows the nose; the tail wave lags behind the trunk. */
export function koi(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  heading: number,
  time: number,
  shadow: boolean,
  size = 1
): void {
  const p = shadow ? violet : gold;
  const phase = time * 6.8 + (shadow ? 1.3 : 0);
  const hip = 1.6 * Math.sin(phase);
  const root = 4 * Math.sin(phase - 0.65);
  const tip = 8 * Math.sin(phase - 1.45);
  const fan = 10.6 + 1.1 * Math.cos(phase * 2);

  c.save();
  c.translate(x, y);
  c.rotate(heading);
  c.scale(size, size);
  c.lineJoin = c.lineCap = 'round';
  const veil = c.createLinearGradient(-35, 0, -15, 0);
  veil.addColorStop(0, p.tip);
  veil.addColorStop(0.7, p.edge);
  veil.addColorStop(1, p.pearl);

  // Both lobes share a flexible spine, but open independently on each kick.
  for (const side of [-1, 1]) {
    const end = tip + side * fan;
    const crest = (tip + root) / 2 + side * 8;
    c.beginPath();
    c.moveTo(-14, root);
    c.bezierCurveTo(-21, root, -25, crest, -35, end);
    c.bezierCurveTo(-29, tip - side * 1.6, -25, root, -15, root - side);
    c.closePath();
    c.fillStyle = veil;
    c.fill();
    c.strokeStyle = p.ray;
    c.lineWidth = 0.72;
    c.stroke();
    c.beginPath();
    c.moveTo(-17, root);
    c.quadraticCurveTo(-24, root + side * 2, -31, end - side * 2);
    c.stroke();

    c.save();
    c.scale(1, side);
    const reach = -10 + 2 * Math.sin(phase + side);
    const fin = c.createLinearGradient(1, 4, -5, 13);
    fin.addColorStop(0, p.flank);
    fin.addColorStop(1, p.tip);
    c.fillStyle = fin;
    c.beginPath();
    c.moveTo(5, 4);
    c.bezierCurveTo(3, 10, -1, 14, reach, 13);
    c.quadraticCurveTo(-5, 11, -3, 4);
    c.moveTo(-6, 3 + hip * side);
    c.quadraticCurveTo(-10, 10 + hip * side, -16, 8 + root * side);
    c.lineTo(-10, 2 + hip * side);
    c.fill();
    c.stroke();
    c.beginPath();
    c.moveTo(2, 6);
    c.quadraticCurveTo(0, 10, reach + 3, 12);
    c.stroke();
    c.restore();
  }

  const body = c.createLinearGradient(0, -7, 0, 7);
  body.addColorStop(0, p.edge);
  body.addColorStop(0.35, p.pearl);
  body.addColorStop(0.7, p.pearl);
  body.addColorStop(1, p.flank);
  c.beginPath();
  c.moveTo(12, 0);
  c.bezierCurveTo(12, -6, 4, -9, -6, hip - 6);
  c.bezierCurveTo(-11, hip - 4, -14, root - 2, -18, root - 1.5);
  c.lineTo(-18, root + 1.5);
  c.bezierCurveTo(-14, root + 2, -11, hip + 4, -6, hip + 6);
  c.bezierCurveTo(4, 9, 12, 6, 12, 0);
  c.fillStyle = body;
  c.fill();
  c.lineWidth = 0.85;
  c.strokeStyle = p.ray;
  c.stroke();

  c.fillStyle = p.spot;
  c.beginPath();
  c.ellipse(6, -0.25, 3.1, 3.4, 0.2, 0, Math.PI * 2);
  c.moveTo(1, 6.4);
  c.bezierCurveTo(3, 2, -4, 4, -3, hip - 1);
  c.bezierCurveTo(-10, hip - 2, -7, hip + 4, -5, hip + 5.6);
  c.moveTo(-7, hip - 4.7);
  c.quadraticCurveTo(-8, hip + 1, -13, root - 2.2);
  c.fill();
  c.beginPath();
  c.moveTo(2.5, 0);
  c.quadraticCurveTo(-5, hip - 3.7, -12, root);
  c.quadraticCurveTo(-6, hip + 1.4, 2.5, 0);
  c.fillStyle = p.flank;
  c.fill();
  c.stroke();
  for (const side of [-1, 1]) {
    c.strokeStyle = p.scale;
    c.lineWidth = 0.55;
    c.beginPath();
    c.moveTo(4, 4 * side);
    c.quadraticCurveTo(1.5, 5 * side, 3, 6.5 * side);
    c.stroke();
    c.fillStyle = p.eye;
    c.beginPath();
    c.ellipse(8, 4.3 * side, 1.6, 1.22, -0.55 * side, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#fff';
    c.beginPath();
    c.arc(8.5, 4.3 * side - 0.25, 0.52, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}
