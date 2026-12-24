// Five stuffs of this world's own, as surfaces.js draws them: [how tall it stands, its lines].

// The rock of the mountains, read at three sizes, a wall and a whole flank. It is broken along flat
// planes: of the faces that stand out round a place, the one furthest out is the one that is seen.
export const CRAG = [0.16, /* glsl */ `
    vec2 q = p + vec2(0.02 * gn(p * vec2(4, 7), vec2(4, 7), 3.0), 0.05 * gn(p * vec2(2, 1), vec2(2, 1), 4.0));
    vec2 per = vec2(5, 4);
    float share = 1.0, high = 0.0, tone = 0.0, gap = 0.0;
    for (int o = 0; o < 4; o++) {
      float s = float(o) * 3.0;
      vec2 g = q * per, i = floor(g), f = g - i, own = vec2(0);
      float top = -9.0, under = -9.0;
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
        vec2 c = vec2(x, y), id = mod(i + c, per), lean = hash(id, 15.0 + s) - 0.5, e = hash(id, 26.0 + s);
        vec2 d = f - c - 0.5 - 0.96 * (hash(id, 5.0 + s) - 0.5);
        float face = 0.55 * e.x + dot(d, lean * vec2(1.7, 0.8) - vec2(0.0, 0.3)) - dot(d * d, o == 0 ? vec2(0.5, 0.6) : vec2(0.62, 0.8));
        if (face > top) { under = top; top = face; own = e; } else if (face > under) under = face;
      }
      high += share * (top + 0.24 * own.y);
      tone += share * (own.y - 0.5);
      gap = max(gap, (1.0 - smoothstep(0.0, 0.05, top - under)) * share * step(0.3, own.y));
      per *= o == 0 ? vec2(2, 4) : o == 1 ? vec2(3, 2) : vec2(2, 3);
      share *= 0.38;
    }
    float fine = fbm(p * 50.0, vec2(50), 4, 8.0), broad = fbm(p * vec2(3, 2), vec2(3, 2), 4, 4.0);
    h = 0.4 * high + 0.25 * broad + 0.03 * fine - 0.05 * gap;
    float stain = smoothstep(0.55, 0.85, vn(p * vec2(23, 2), vec2(23, 2), 6.0) * 0.7 + 0.3 * vn(p * vec2(61, 3), vec2(61, 3), 7.0));
    t = 0.6 + 0.34 * tone + 0.4 * (fine - 0.5) + 0.5 * (broad - 0.5) - 0.3 * stain - 0.35 * gap;
    r = 0.9;`]

// A wood from above, crown by crown; the last number is each tree's own, for which kind it is.
export const CROWNS = [0.075, /* glsl */ `
    vec4 one = cells(p * 15.0, vec2(15), 0.85, 3.0), other = cells(p * 15.0 + 0.5, vec2(15), 0.85, 9.0);
    float a = 1.0 - 1.55 * one.x, b = 0.92 - 1.55 * other.x, ragged = 0.3 * (fbm(p * 90.0, vec2(90), 3, 5.0) - 0.5);
    vec2 own = a > b ? one.zw : other.zw;
    float top = max(max(a, b) + ragged, 0.0);
    h = top; t = top * (0.75 + 0.5 * own.x); r = own.y;`]

// Lacquered plate, a metre of it: a row of rivets along its foot and its head, one on each side of
// the seam where it meets the next.
export const RIVETED = [0.0065, /* glsl */ `
    float pitch = 15.0;
    vec2 run = vec2((fract(p.x * pitch) - 0.5) / pitch, (fract(p.y * pitch) - 0.5) / pitch);
    float d = min(length(vec2(run.x, abs(p.y - 0.5) - 0.462)), length(vec2(abs(p.x - 0.5) - 0.468, run.y)));
    float dome = sqrt(max(0.0, 1.0 - d * d / 0.00011));
    float seam = 1.0 - smoothstep(0.0008, 0.0022, min(p.x, 1.0 - p.x));
    float ripple = fbm(p * 3.0, vec2(3), 3, 4.0);
    h = 0.5 + 0.12 * (ripple - 0.5) + 0.46 * dome - 0.5 * seam;
    t = 0.92 - 0.5 * seam - 0.18 * (1.0 - smoothstep(0.0105, 0.016, d)) * (1.0 - dome) + 0.1 * (ripple - 0.5); r = 0.5 + 0.2 * (ripple - 0.5);`]

// The stone the viaduct is built of. Courses of three heights, stones of many lengths, each split rough on its face, with a dressed
// margin and a sunk joint; no two in 9.6 metres alike.
export const ASHLAR = [0.0052, /* glsl */ `
    float rows = 24.0;
    // The courses come in pairs, one tall and one low.
    float pair = floor(p.y * rows / 2.0), inPair = fract(p.y * rows / 2.0);
    float split = 0.42 + 0.16 * hash(vec2(pair, 1), 11.0).x;
    float upper = step(split, inPair), row = pair * 2.0 + upper;
    float high = (upper > 0.5 ? 1.0 - split : split) * 2.0 / rows;
    float y = (upper > 0.5 ? inPair - split : inPair) * 2.0 / rows;
    // Along the course: stones whose joints are shifted, each by its own.
    vec2 own = hash(vec2(row, 5), 17.0);
    float many = 9.0 + floor(own.y * 4.0);
    float x = fract(p.x + own.x) * many, cell = floor(x), f = fract(x);
    float a = 0.36 * (hash(vec2(cell, row), 23.0).x - 0.5), b = 0.36 * (hash(vec2(mod(cell + 1.0, many), row), 23.0).x - 0.5);
    float from = a, to = 1.0 + b;
    if (f < a) { cell = mod(cell - 1.0 + many, many); from = 0.36 * (hash(vec2(cell, row), 23.0).x - 0.5) - 1.0; to = a; }
    else if (f > 1.0 + b) { cell = mod(cell + 1.0, many); from = 1.0 + b; to = 2.0 + 0.36 * (hash(vec2(mod(cell + 1.0, many), row), 23.0).x - 0.5); }
    vec2 id = hash(vec2(cell, row), 31.0), id2 = hash(vec2(cell, row), 47.0);
    vec2 size = vec2((to - from) / many, high);
    vec2 q = vec2((f - from) / many, y);
    float wander = 0.0011 * gn(p * 60.0, vec2(60), 3.0);
    float edge = min(min(q.x, size.x - q.x), min(q.y, size.y - q.y)) + wander;
    float joint = smoothstep(0.0009, 0.0021, edge);
    // The face: broken back in a few planes, standing out in the middle.
    vec2 lie = (id2 - 0.5) * 1.1;
    float swell = smoothstep(0.001, 0.011, edge);
    float broken = fbm(p * 26.0 + id * 9.0, vec2(26), 4, 5.0), fine = fbm(p * 120.0, vec2(120), 3, 9.0);
    float face = 0.5 + 0.34 * swell * (0.5 + 1.5 * (broken - 0.5) + dot(q / size - 0.5, lie)) + 0.1 * (fine - 0.5);
    h = joint * face;
    float worn = 0.5 + 0.55 * (id.x - 0.5) + 0.7 * (broken - 0.5) + 0.35 * (fine - 0.5) - 0.18 * (1.0 - swell);
    t = two(joint, worn); r = mix(0.98, 0.84 + 0.1 * broken, joint);`]

// The face of one stone, dressed with a pointed hammer: small dints side by side, grains of quartz and
// dark mica, a chip gone here and there.
export const DRESSED = [0.0075, /* glsl */ `
    vec4 dint = cells(p * 34.0, vec2(34), 0.9, 3.0), wide = cells(p * 9.0, vec2(9), 1.0, 5.0);
    float broad = fbm(p * 4.0, vec2(4), 4, 7.0), fine = fbm(p * 90.0, vec2(90), 3, 9.0);
    float chip = (1.0 - smoothstep(0.1, 0.34, wide.x)) * step(0.72, wide.z);
    h = 0.4 * smoothstep(0.0, 0.75, dint.x) + 0.5 * (broad - 0.5) + 0.22 * fine + 0.3 - 0.35 * chip;
    float grain = vn(p * 260.0, vec2(260), 2.0);
    t = 0.55 + 0.7 * (broad - 0.5) + 0.3 * (dint.w - 0.5) + 0.5 * (fine - 0.5) + 0.25 * smoothstep(0.8, 0.95, grain) - 0.5 * smoothstep(0.86, 0.97, 1.0 - grain) - 0.12 * chip;
    r = 0.9;`]
