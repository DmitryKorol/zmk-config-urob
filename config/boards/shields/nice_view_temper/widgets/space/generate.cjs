// SPDX-License-Identifier: MIT
// Run with Node.js to regenerate the two LVGL I1 frame strips (no dependencies).
const fs = require('node:fs');
const path = require('node:path');
const { abs, sin, cos, exp, hypot, atan2, log, max, min, PI } = Math;
const COUNT = 24;
const TAU = 2 * PI;

// A repeatable dither pattern keeps faint surface details stable during motion.
function grain(x, y, seed = 0) {
    let a = Math.imul(x + 137, 0x82e74ec7) ^ Math.imul(y + 215, 0x7571cc83) ^ Math.imul(seed + 9, 0xc0ebe237);
    a = Math.imul(a ^ (a >>> 16), 0x6ab5a29b);
    a = Math.imul(a ^ (a >>> 12), 0xba44ffc3);
    return ((a ^ (a >>> 15)) >>> 0) / 4294967296;
}

const craters = [
    [14, 85, 6.7, 3.8], [28, 91, 2.8, 1.8], [38, 91, 4.1, 2.5],
    [47, 109, 6.2, 4.5], [6, 105, 3.0, 2.2], [57, 123, 2.9, 1.9],
    [24, 111, 3.1, 2.0], [5, 76, 2.4, 1.4], [46, 103, 1.8, 1.1],
];

// An icy planet fills the bottom left, with a star rising beyond its limb.
function planet(x, y, phase) {
    const cx = -9, cy = 144, radius = 79;
    const d = radius - hypot(x - cx, y - cy);
    const angle = -1.02 + .295 * sin(phase);
    const altitude = 8 - 11 * cos(phase);
    const sx = cx + (radius + altitude) * cos(angle);
    const sy = cy + (radius + altitude) * sin(angle);
    const u = abs(x - sx), v = abs(y - sy);
    const distance = hypot(u, v);
    const light = exp(-distance / 22);
    const noise = grain(x, y, 3);
    if (d < -.5) {
        if (altitude < -1.4) return false;
        const glow = min(1, (altitude + 1.5) / 7);
        const ray = min(u, v) < .57 && distance < 3 + 9 * glow;
        const diagonal = abs(u - v) < .55 && distance < 6 * glow;
        return ray || diagonal || distance < 1.3 + 3.1 * glow ||
            noise < .28 * glow * exp(-distance / 5.4);
    }
    if (d < 1.15 + 1.4 * light) return true;
    const relief = .91 + .23 * cos(x * .6 + y * .21) + .25 * sin(x * .3 - y * .64);
    let density = (.83 + 1.4 * light) * relief * exp(-d / (6.2 + 3.1 * light));
    for (const [mx, my, rx, ry] of craters) {
        const a = atan2(my - cy, mx - cx) + PI / 2;
        const p = (x - mx) * cos(a) + (y - my) * sin(a);
        const q = (y - my) * cos(a) - (x - mx) * sin(a);
        const r = hypot(p / rx, q / ry);
        if (r < .79) return false;
        if (abs(r - 1) * ry < .68) density = q > 0 ? .98 : .36;
    }
    return noise < density;
}

// Two arms have half-turn symmetry, so 24 steps close a seamless loop.
function galaxy(x, y, phase) {
    const dx = x - 33.5, dy = y - 81.5, tilt = .48;
    const u = dx * cos(tilt) - dy * sin(tilt);
    const v = (dy * cos(tilt) + dx * sin(tilt)) / .74;
    const r = hypot(u, v);
    if (r > 33) return false;
    const angle = atan2(v, u) - phase / 2 - 3.86 * log((r + 4) / 8.4) - .22;
    const gap = abs(atan2(sin(2 * angle), cos(2 * angle))) / 2;
    const width = .20 + 1.6 / (r + 1);
    const spiral = exp(-((gap / width) ** 2));
    const falloff = min(1, (33 - r) / 9);
    const haze = exp(-((gap / .63) ** 2)) * .34;
    const core = 1.9 * exp(-((r / 5.85) ** 2));
    return grain(x, y, 11) < core + falloff * (1.14 * spiral + haze + .022);
}
const stars = {
    planet: [[5, 34], [17, 58], [45, 28], [59, 41], [63, 66], [50, 78], [64, 101]],
    galaxy: [[7, 47], [25, 30], [49, 37], [61, 53], [9, 115], [50, 138], [36, 152], [63, 127]],
};

function frame(side, index) {
    const left = side === 'planet';
    const height = left ? 112 : 136;
    const draw = left ? planet : galaxy;
    const phase = TAU * index / COUNT;
    // Zephyr inverts LVGL pixels on this MONO01 panel. Index 0 is black in LVGL,
    // so the controller displays it as white. Rotate for the portrait mount.
    const bytes = Buffer.alloc(8 + height * 68 / 8, 255);
    bytes.fill(0, 0, 3);
    function light(x, y) {
        const bit = x * height + height - 1 - (y - 24);
        bytes[8 + (bit >> 3)] &= ~(128 >> (bit & 7));
    }
    for (let x = 0; x < 68; x++) {
        for (let y = 24; y < 24 + height; y++) {
            if (draw(x, y, phase)) light(x, y);
        }
    }
    for (const [x, y] of stars[side]) light(x, y);
    return bytes;
}
if (require.main === module) {
    for (const side of Object.keys(stars)) {
        const frames = Array.from({length: COUNT}, (_, i) => frame(side, i));
        fs.writeFileSync(path.join(__dirname, side + '.i1'), Buffer.concat(frames));
    }
}
module.exports = { frame, COUNT };
