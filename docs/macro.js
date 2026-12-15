'use strict';
// The species share an articulated swimming model, but have separate
// cross sections and fin attachments. Positions below are atlas pixels.
const fishAnatomy = (() => {
  const defaults = [
    {
      id: 'codex',
      sheet: 0,
      width: 1774,
      height: 887,
      crop: [68, 449],
      lip: 209,
      fan: 0.113,
      nose: 16,
      tail: 1765,
      axis: 266,
      depth: 0.49,
      eye: [144, 251, 35],
      shoulder: [335, 326],
      rings: [
        [17, 221, 221],
        [22, 211, 239],
        [31, 207, 258],
        [46, 217, 286],
        [54, 200, 296],
        [68, 201, 312],
        [103, 210, 338],
        [141, 212, 353],
        [191, 206, 368],
        [244, 194, 376],
        [317, 176, 378],
        [393, 168, 380],
        [471, 166, 382],
        [620, 170, 378],
        [764, 173, 378],
        [923, 175, 378],
        [999, 178, 369],
        [1075, 180, 351],
        [1190, 195, 328],
        [1289, 204, 313],
        [1407, 213, 303],
        [1460, 218, 305],
        [1502, 221, 312],
        [1536, 215, 325],
        [1563, 204, 336],
      ],
      fins: [
        [1053, 1244, -1, 77],
        [614, 778, 1, 437],
        [948, 1452, 1, 415],
      ],
      fork: 1496,
      top: 117,
      bottom: 426,
    },
    {
      id: 'cursor',
      sheet: 0,
      width: 1774,
      height: 887,
      crop: [502, 838],
      lip: 660,
      fan: 0.115,
      nose: 16,
      tail: 1763,
      axis: 678,
      depth: 0.7,
      eye: [175, 658, 31],
      shoulder: [367, 727],
      rings: [
        [18, 665, 665],
        [23, 655, 678],
        [34, 651, 687],
        [40, 644, 693],
        [72, 637, 711],
        [105, 633, 725],
        [169, 624, 743],
        [240, 615, 756],
        [319, 608, 765],
        [407, 604, 770],
        [486, 603, 773],
        [620, 603, 772],
        [723, 603, 768],
        [893, 602, 764],
        [1036, 604, 760],
        [1145, 610, 753],
        [1240, 615, 732],
        [1352, 618, 713],
        [1429, 621, 709],
        [1502, 623, 712],
        [1534, 621, 719],
        [1562, 611, 731],
        [1593, 597, 745],
      ],
      fins: [
        [1023, 1255, -1, 522],
        [715, 879, 1, 824],
        [1122, 1435, 1, 797],
      ],
      fork: 1519,
      top: 520,
      bottom: 819,
    },
    {
      id: 'hermes',
      sheet: 1,
      width: 1774,
      height: 887,
      crop: [48, 350],
      lip: 193,
      fan: 0.085,
      nose: 18,
      tail: 1754,
      axis: 203,
      depth: 0.44,
      eye: [87, 186, 25],
      shoulder: [217, 210],
      rings: [
        [20, 189, 189],
        [25, 182, 199],
        [36, 174, 208],
        [55, 166, 222],
        [86, 156, 240],
        [120, 149, 257],
        [167, 142, 276],
        [205, 135, 289],
        [264, 130, 303],
        [325, 125, 315],
        [388, 132, 304],
        [460, 133, 290],
        [535, 136, 282],
        [631, 143, 270],
        [715, 151, 263],
        [802, 162, 255],
        [925, 173, 248],
        [1034, 179, 237],
        [1163, 184, 228],
        [1296, 189, 222],
        [1449, 192, 217],
        [1550, 193, 211],
        [1635, 191, 206],
        [1683, 187, 202],
        [1702, 181, 204],
      ],
      fins: [
        [316, 448, -1, 61],
        [345, 1642, 1, 336],
      ],
      fork: 1676,
      top: 160,
      bottom: 218,
    },
    {
      id: 'opencode',
      sheet: 1,
      width: 1774,
      height: 887,
      crop: [386, 580],
      lip: 490,
      fan: 0.059,
      nose: 20,
      tail: 1755,
      axis: 484,
      depth: 0.75,
      eye: [115, 481, 22],
      shoulder: [245, 495],
      rings: [
        [22, 496, 496],
        [27, 489, 504],
        [36, 474, 509],
        [62, 463, 516],
        [98, 451, 525],
        [130, 444, 531],
        [177, 435, 537],
        [235, 435, 540],
        [316, 434, 543],
        [418, 433, 543],
        [565, 432, 545],
        [710, 432, 544],
        [848, 433, 542],
        [1000, 436, 539],
        [1091, 437, 532],
        [1172, 443, 523],
        [1306, 450, 516],
        [1444, 455, 508],
        [1561, 457, 503],
        [1617, 453, 505],
        [1647, 448, 511],
      ],
      fins: [
        [1051, 1228, -1, 397],
        [967, 1179, 1, 555],
      ],
      fork: 1608,
      top: 411,
      bottom: 546,
    },

    {
      id: 'claude',
      sheet: 2,
      width: 1774,
      height: 887,
      crop: [19, 298],
      lip: 158,
      fan: 0.103,
      nose: 30,
      tail: 1752,
      axis: 176,
      depth: 0.57,
      eye: [127, 172, 36],
      shoulder: [300, 221],
      rings: [
        [32, 159, 159],
        [38, 155, 173],
        [48, 153, 189],
        [53, 145, 191],
        [84, 136, 215],
        [115, 127, 232],
        [175, 116, 250],
        [209, 112, 257],
        [267, 106, 260],
        [346, 99, 265],
        [443, 95, 268],
        [575, 93, 267],
        [712, 93, 262],
        [822, 94, 257],
        [918, 103, 252],
        [1012, 111, 251],
        [1094, 117, 242],
        [1214, 126, 224],
        [1330, 132, 215],
        [1408, 133, 213],
        [1464, 128, 218],
        [1508, 115, 228],
        [1540, 103, 237],
      ],
      fins: [
        [793, 1074, -1, 26],
        [723, 931, 1, 294],
        [1002, 1261, 1, 296],
      ],
      fork: 1446,
      top: 42,
      bottom: 291,
    },
    {
      id: 'gemini',
      sheet: 2,
      width: 1774,
      height: 887,
      crop: [299, 581],
      lip: 465,
      fan: 0.11,
      nose: 30,
      tail: 1751,
      axis: 456,
      depth: 0.64,
      eye: [187, 446, 36],
      shoulder: [357, 502],
      rings: [
        [32, 473, 473],
        [36, 461, 481],
        [46, 449, 488],
        [64, 440, 496],
        [126, 418, 514],
        [200, 400, 530],
        [275, 386, 537],
        [348, 375, 545],
        [431, 369, 547],
        [542, 364, 545],
        [665, 363, 541],
        [804, 365, 542],
        [933, 379, 536],
        [1069, 386, 533],
        [1121, 391, 524],
        [1228, 400, 502],
        [1324, 407, 494],
        [1415, 412, 492],
        [1463, 411, 498],
        [1503, 404, 508],
        [1540, 394, 520],
      ],
      fins: [
        [786, 1070, -1, 300],
        [754, 974, 1, 576],
        [1090, 1320, 1, 565],
      ],
      fork: 1441,
      top: 332,
      bottom: 577,
    },
    {
      id: 'copilot',
      sheet: 2,
      width: 1774,
      height: 887,
      crop: [584, 877],
      lip: 739,
      fan: 0.107,
      nose: 30,
      tail: 1753,
      axis: 741,
      depth: 0.71,
      eye: [150, 739, 35],
      shoulder: [328, 786],
      rings: [
        [31, 743, 743],
        [37, 735, 756],
        [41, 728, 761],
        [60, 715, 779],
        [87, 705, 794],
        [120, 695, 806],
        [181, 678, 817],
        [274, 662, 827],
        [330, 655, 833],
        [409, 649, 836],
        [519, 646, 835],
        [650, 646, 832],
        [757, 648, 830],
        [838, 649, 828],
        [974, 662, 825],
        [1090, 670, 819],
        [1149, 673, 810],
        [1279, 681, 795],
        [1381, 689, 791],
        [1450, 691, 796],
        [1506, 684, 805],
        [1546, 672, 817],
      ],
      fins: [
        [810, 1056, -1, 589],
        [739, 961, 1, 864],
        [1095, 1320, 1, 863],
      ],
      fork: 1451,
      top: 616,
      bottom: 866,
    },
  ];
  const sheetsByRow = [Object.fromEntries(defaults.map((p) => [p.id, p])), ...extraProfiles];
  const profiles = fishSlots.map((id) => {
    const { collection, row } = agents[id];
    // Give each active school a separate renderer key, even when the geometry is shared.
    return { ...sheetsByRow[collection][row], id };
  });
  const byId = Object.fromEntries(profiles.map((p) => [p.id, p]));
  // Revolve a variable ellipse around the spine. Independent dorsal, ventral
  // and caudal membranes meet it at their median plane.
  function mesh(profile) {
    const { nose, tail, axis, depth, rings, fins, fork, top, bottom } = profile;
    const length = tail - nose,
      vertices = [],
      indices = [];
    function point(x, y, z, ny, nz, fin) {
      vertices.push(
        (x - nose) / length,
        (y - axis) / length,
        z / length,
        x / profile.width,
        y / profile.height,
        ny,
        nz,
        fin,
      );
    }
    function grid(n, m, make) {
      const base = vertices.length / 8;
      for (let i = 0; i <= n; i++)
        for (let j = 0; j <= m; j++) {
          make(i, j);
          if (i < n && j < m) {
            const a = base + i * (m + 1) + j,
              b = a + m + 1;
            indices.push(a, b, a + 1, a + 1, b, b + 1);
          }
        }
    }
    function crossSection(x) {
      let i = 1;
      while (i < rings.length - 1 && rings[i][0] < x) i++;
      const a = rings[i - 1],
        b = rings[i],
        t = bound((x - a[0]) / (b[0] - a[0]), 0, 1);
      return [blend(a[1], b[1], t), blend(a[2], b[2], t)];
    }
    const stations = [];
    for (let i = 1; i < rings.length; i++) {
      const a = rings[i - 1][0],
        b = rings[i][0];
      const count = Math.ceil((b - a) / (a < 420 ? 14 : 44));
      for (let j = 0; j < count; j++) stations.push(blend(a, b, j / count));
    }
    stations.push(rings.at(-1)[0]);
    const [eyeX, eyeY, eyeRadius] = profile.eye;
    function flank(x, y, hi, lo) {
      const r = (lo - hi) / 2;
      const t = r ? (y - (lo + hi) / 2) / r : 0;
      const orbital = bell((hypot(x - eyeX, y - eyeY) / eyeRadius) * 1.24);
      const muzzle = 1 + 0.55 * bell((x - nose - 54) / 96);
      return (r * depth * muzzle + orbital * eyeRadius * 0.5) * sqrt(max(0, 1 - t * t));
    }
    grid(stations.length - 1, 48, (i, j) => {
      const x = stations[i],
        [hi, lo] = crossSection(x);
      const r = (lo - hi) / 2,
        phi = (j * 2 * Math.PI) / 48;
      const taper = 1 - ease((x - fork) / (rings.at(-1)[0] - fork));
      const y = (lo + hi) / 2 + r * cos(phi);
      point(x, y, flank(x, y, hi, lo) * Math.sign(sin(phi)) * taper, cos(phi), sin(phi) / depth, 0);
    });
    for (const [a, b, sign, end] of fins) {
      grid(28, 4, (i, j) => {
        const x = blend(a, b, i / 28),
          edge = crossSection(x)[sign < 0 ? 0 : 1];
        // Membranes bend most near their tips. Match the body normal at the root.
        const v = j / 4;
        point(x, blend(edge - sign * 4, end, v), 0, sign * (1 - ease(v * 2.6)), v, 1);
      });
    }
    grid(22, 12, (i, j) => {
      const x = blend(fork, tail, i / 22);
      const [hi, lo] = crossSection(x);
      const open = ease((x - fork) / (rings.at(-1)[0] - fork));
      point(x, blend(blend(hi, top, open), blend(lo, bottom, open), j / 12), 0, open, 1, 2);
    });
    // The two pectoral fans pivot on opposite shoulders. Store the radial
    // coordinate and ray number separately from the skin UVs.
    const [sx, sy] = profile.shoulder;
    const hinge = length * profile.fan * 0.16;
    for (const sign of [-1, 1]) {
      grid(10, 24, (i, j) => {
        const a = i / 10,
          v = j / 24;
        const x = sx + v * 9,
          y = sy + (v - 0.46) * hinge;
        const [hi, lo] = crossSection(x);
        point(x, y, sign * (flank(x, y, hi, lo) + 1.5), a, v, 3);
      });
    }
    return { vertices: new Float32Array(vertices), indices: new Uint16Array(indices) };
  }
  // Integrate equally spaced vertebrae along the tangent. The tail bends
  // into the current without stretching when it reverses direction.
  const spine = new Float32Array(25 * 4);
  function articulate(b, effort) {
    const flexible = agents[b.id]?.flexible;
    let x = 0,
      z = 0,
      previous = 0;
    for (let i = 0; i <= 24; i++) {
      const u = i / 24,
        rear = max(0, (u - 0.16) / 0.84);
      const wave = sin(b.phase - (flexible ? 6.85 : 5.7) * u);
      const angle =
        0.021 * sin(b.phase + 0.45) * (1 - u) ** 2 +
        rear * (flexible ? sqrt(rear) : rear) * ((0.14 + 3.9 * effort) * wave + 1.05 * b.bend);
      if (i) {
        x += cos((angle + previous) * 0.5) / 24;
        z += sin((angle + previous) * 0.5) / 24;
      }
      previous = angle;
      spine[i * 4] = x;
      spine[i * 4 + 1] = z;
      spine[i * 4 + 2] = cos(angle);
      spine[i * 4 + 3] = sin(angle);
    }
    return spine;
  }
  return { profiles, byId, mesh, articulate };
})();
const macro = (() => {
  const { profiles, mesh, articulate } = fishAnatomy;
  const layer = document.getElementById('closeup');
  // Loading just the chosen sheets keeps the original view light, including under file://.
  const sheets = [
    ['fish', () => fishAtlas],
    ['silver', () => silverAtlas],
    ['shoal', () => shoalAtlas],
    ['reed', () => reedAtlas],
    ['sand', () => sandAtlas],
    ['silt', () => siltAtlas],
    ['pool', () => poolAtlas],
    ['stone', () => stoneAtlas],
  ];
  const images = [];
  const pending = [];
  for (const index of new Set(profiles.map((p) => p.sheet))) {
    const [name, read] = sheets[index];
    const img = (images[index] = new Image());
    const script = document.createElement('script');
    script.src = 'assets/' + name + '-atlas.js';
    pending.push(
      new Promise((resolve, reject) => {
        script.onload = () => {
          img.src = read();
          resolve(img.decode());
        };
        script.onerror = () => reject(new Error('Cannot load fish texture ' + name));
      }),
    );
    document.head.append(script);
  }
  function portrait(canvas, id) {
    if (canvas.dataset.fish === id) return;
    canvas.dataset.fish = id;
    const p = fishAnatomy.byId[id],
      image = images[p.sheet];
    function draw() {
      if (canvas.dataset.fish !== id) return;
      const width = p.tail - p.nose,
        height = p.crop[1] - p.crop[0];
      canvas.width = 212;
      canvas.height = 120;
      const scale = min(canvas.width / width, canvas.height / height);
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(
        image,
        p.nose,
        p.crop[0],
        width,
        height,
        (canvas.width - width * scale) / 2,
        (canvas.height - height * scale) / 2,
        width * scale,
        height * scale,
      );
    }
    if (image.naturalWidth) draw();
    else image.addEventListener('load', draw, { once: true });
  }
  const vertex = `#version 300 es
    precision highp float;
    layout(location=0) in vec3 shape;
    layout(location=1) in vec2 uv;
    layout(location=2) in vec3 anatomy;
    uniform vec4 pose, screen, beat, light;
    uniform vec4 structure;
    uniform vec4 spine[25];
    uniform vec3 state;
    out vec2 tex;
    out vec3 normal;
    out float fin;
    out float along;
    out vec2 fan;
    out float valve;
    void main(){
      vec3 axis=normalize(-pose.xyz);
      vec3 side=normalize(cross(axis,vec3(0.,1.,0.)));
      vec3 down=cross(side,axis);
      float c=cos(pose.w),s=sin(pose.w);
      vec3 upDown=c*down+s*side, lateral=c*side-s*down;
      float u=shape.x;
      int i=clamp(int(u*24.),0,23);
      vec4 joint=mix(spine[i],spine[i+1],clamp(u*24.-float(i),0.,1.));
      vec3 rib=normalize(lateral*joint.z-axis*joint.w);
      vec3 tangent=normalize(axis*joint.z+lateral*joint.w);
      bool warm=light.w>.5;
      float inhale=.5-.5*cos(beat.x);
      // The gill cover opens just after the mouth starts to close.
      float release=pow(.5-.5*cos(beat.x-1.85),1.65);
      float chin=smoothstep(-.002,.005,shape.y-structure.x)*(1.-smoothstep(.005,.08,u));
      float operculum=exp(-pow(abs(u-structure.y)*29.,2.))*smoothstep(.003,.024,abs(shape.z));
      float jaw=.0046*inhale*chin;
      valve=release*operculum;
      float flex=anatomy.z==1.?anatomy.y:0.;
      float ray=sin(beat.y+u*4.-flex*1.4)*(.008+.05*abs(shape.y))*flex;
      float drift=flex*flex*.008*sin(beat.y*.79+u*5.);
      vec3 p=axis*(joint.x-.47)+lateral*joint.y+
        upDown*(shape.y*beat.w+jaw+.0017*valve)+
        rib*(shape.z*(1.+.10*valve)+ray)+tangent*(.003*valve-.001*chin*inhale+drift);
      float snout=(1.-smoothstep(.005,.18,u))*.86;
      normal=anatomy.z==2.?rib:normalize(upDown*anatomy.x+rib*anatomy.y-tangent*snout);
      fan=vec2(flex,anatomy.z==2.?anatomy.x:0.);
      if(anatomy.z>2.5){
        fan=anatomy.xy;
        float a=fan.x,v=fan.y,signZ=sign(shape.z);
        float cycle=beat.y+signZ*(.21+pose.w*1.7)-a*.64-v*.46;
        float open=.5+.5*sin(cycle);
        float brake=1.-beat.z;
        float reach=structure.z*(1.-.38*v*v-.11*pow(1.-v,5.)+.009*sin(53.*v));
        float sweep=.23+.19*brake+(.36+.36*brake)*open+signZ*pose.w*.48;
        float dip=(warm?-.13:-.025)+v*(.31+.31*open)+.15*cos(cycle);
        // A shallow cup in the membrane catches water on the power stroke.
        vec3 blade=cos(sweep)*tangent+signZ*sin(sweep)*rib+dip*upDown;
        p+=a*reach*normalize(blade)+rib*signZ*(.012*sin(a*3.14159)+.006*a*sin(v*3.14159));
        normal=normalize(rib*signZ*cos(sweep)-tangent*sin(sweep)+upDown*(v-.5));
      }
      tex=uv;fin=anatomy.z;along=u;
      gl_Position=vec4(screen.xy+p.xy*screen.zw,state.x+p.z*.006,1.);
    }`;
  const fragment = `#version 300 es
    precision highp float;
    uniform sampler2D skin;
    uniform vec3 state;
    uniform vec4 light,pose,beat;
    uniform vec4 structure, orbit, bounds;
    uniform float glass;
    in vec2 tex;
    in vec3 normal;
    in float fin;
    in float along;
    in vec2 fan;
    in float valve;
    out vec4 color;
    void main(){
      // The body has a far side too. Only composite its near skin once.
      if(fin<.5 && gl_FrontFacing)discard;
      if(fin>2.5){
        float a=fan.x,v=fan.y;
        float edge=smoothstep(0.,.055,v)*(1.-smoothstep(.92,1.,v));
        float spacing=v+.028*sin(a*3.14)+.064*v*v+.006*sin(v*23.);
        float rays=pow(.5+.5*cos(spacing*81.),5.)*(.78+.22*sin(17.*spacing));
        float rim=1.-smoothstep(.0,.095,v);
        float fade=1.-smoothstep(.75,1.,a);
        vec3 film=mix(vec3(.50,.67,.67),vec3(.83,.76,.60),light.w);
        float lit=.52+.42*abs(normal.z)+.16*rays;
        float alpha=(.18+.14*rays+.13*rim+.15*(1.-a))*fade*(.3+.7*edge)*(1.-state.z);
        color=vec4(film*lit*alpha,alpha);
        return;
      }
      vec2 uv=tex;
      // Isolate each atlas row during mipmap sampling.
      uv.y=clamp(uv.y,bounds.z,bounds.w);
      vec2 eye=(uv* bounds.xy - orbit.xy)/orbit.z;
      // Keep the bony orbit in place as the iris tracks a turn.
      float iris=1.-smoothstep(.39,.88,length(eye));
      uv.x+=iris*(.0048*max(0.,-pose.z)+.00086*sin(light.z*1.4));
      vec4 pixel=texture(skin,uv,state.y);
      if(fin<.5 && along<.029) {
        float gap=orbit.w-uv.y*bounds.y;
        float opening=1.-smoothstep(1.,3.5+.9*(1.-cos(beat.x)),abs(gap));
        vec3 lips=mix(vec3(.43,.45,.35),vec3(.97,.53,.25),light.w);
        // Repair the silhouette at the mouth with the animal's own cheek
        // colour so a head-on view does not reveal the water behind the jaw.
        if(structure.w>.5) {
          vec4 cheek=textureLod(skin,uv+vec2(.027,0.),1.);
          lips=cheek.rgb/max(cheek.a,.1);
        }
        pixel.rgb+=mix(lips,vec3(.1,.054,.041),opening)*(1.-pixel.a);
        pixel.a=1.;
      }
      if(pixel.a<.075)discard;
      vec3 rgb=pixel.rgb/max(pixel.a,.075);
      vec3 n=normalize(normal);
      float back=max(0.,-n.y);
      float fresnel=pow(1.-abs(n.z),3.);
      float ripple=.5+.5*sin(17.*along+light.z+2.2*n.y);
      float gleam=exp(-pow(abs(n.y+.29+.13*ripple)*6.,2.));
      float variation=.90+.1*sin(light.z*2.+15.*along)+.04*sin(71.*along+light.z);
      vec3 tint=mix(vec3(.74,.99,1.12),vec3(1.04,.96,.82),light.w);
      // Let the new warm-toned river fish keep their markings in blue water.
      if(structure.w>2.5) rgb=mix(vec3(dot(rgb,vec3(.21,.72,.07))),rgb,.80);
      rgb*=tint*(.83+.21*back+.16*variation-.21*max(0.,n.y));

      rgb+=vec3(.69,.93,1.)*(gleam*(.08+.26*light.x)*(.4+rgb.g)+.052*fresnel);
      if(fin<.5){
        vec2 px=uv*bounds.xy;
        vec2 glint=eye-vec2(-.21+.19*n.x,-.36+.08*sin(light.z));
        rgb+=vec3(.65,.84,.92)*.48*exp(-dot(glint,glint)*105.)*(1.-state.z);
        float seam=along-structure.y-.012+.021*pow(abs(px.y-orbit.y)/(orbit.z*2.4),2.);
        rgb*=1.-.31*valve*exp(-abs(seam)*281.);
        rgb+=vec3(.72,.89,.96)*.09*valve*exp(-abs(seam+.004)*260.);
      }
      float haze=clamp(.045+state.z*.52+(1.-light.y)*.26,.035,.78);
      rgb=mix(rgb,vec3(.033,.215,.337),haze);
      // Clearhead icefish transmit light through the flank, but the pupil
      // remains opaque. Its gill cover and spine scatter more light.
      float transmission=glass*smoothstep(.05,.24,along)*(1.-.54*abs(n.y));
      float opacity=pixel.a*(1.-.5*state.z)*(1.-transmission);
      // The tail and the last vertebra overlap. Avoid compositing the
      // translucent peduncle twice when the camera is broadside.
      if(fin>1.5)opacity*=smoothstep(0.,1.,fan.y);
      if(fin>.5)opacity*=fin>1.5?1.-.30*smoothstep(.83,.98,along):1.-.26*smoothstep(.0,.65,fan.x);
      color=vec4(rgb*opacity,opacity);
    }`;
  let renderer = null,
    amount = 0,
    order = 0;
  function setup() {
    const gl = layer.getContext('webgl2', {
      alpha: true,
      antialias: true,
      premultipliedAlpha: true,
    });
    if (!gl) return null;
    const program = gl.createProgram();
    for (const [type, src] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, src);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
        throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
      throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const uniform = (name) => gl.getUniformLocation(program, name);
    const pose = uniform('pose'),
      screen = uniform('screen'),
      beat = uniform('beat'),
      glass = uniform('glass'),
      structure = uniform('structure'),
      orbit = uniform('orbit'),
      bounds = uniform('bounds'),
      joints = uniform('spine[0]'),
      state = uniform('state'),
      light = uniform('light');
    const textures = images.map((atlas) => {
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      for (const param of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
        gl.texParameteri(gl.TEXTURE_2D, param, gl.CLAMP_TO_EDGE);
      return texture;
    });
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const models = new Map(
      profiles.map((profile) => {
        const { vertices, indices } = mesh(profile),
          vao = gl.createVertexArray();
        gl.bindVertexArray(vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
        for (const [id, num, offset] of [
          [0, 3, 0],
          [1, 2, 12],
          [2, 3, 20],
        ]) {
          gl.enableVertexAttribArray(id);
          gl.vertexAttribPointer(id, num, gl.FLOAT, false, 32, offset);
        }
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
        return [profile.id, { vao, count: indices.length, profile }];
      }),
    );
    return {
      begin() {
        if (layer.width !== surface.width || layer.height !== surface.height) {
          layer.width = surface.width;
          layer.height = surface.height;
        }
        gl.viewport(0, 0, layer.width, layer.height);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      },
      draw(b, len, aspect, offset, shine, glow, blur) {
        const warm = agents[b.id].tone ?? Number(!!agents[b.id].warm),
          model = models.get(b.id),
          p = model.profile,
          L = p.tail - p.nose;
        gl.bindTexture(gl.TEXTURE_2D, textures[p.sheet]);
        gl.uniform1f(glass, agents[p.id].translucent ? 0.28 : 0);
        gl.uniform4f(orbit, ...p.eye, p.lip);
        gl.uniform4f(
          bounds,
          p.width,
          p.height,
          (p.crop[0] + 1) / p.height,
          (p.crop[1] - 1) / p.height,
        );
        gl.uniform4f(
          structure,
          (p.lip - p.axis) / L,
          (p.shoulder[0] - p.nose) / L - 0.02,
          p.fan,
          p.sheet,
        );
        gl.bindVertexArray(model.vao);

        gl.uniform4f(pose, b.ux, b.uy, b.uz, b.bank);
        gl.uniform4f(
          screen,
          (2 * b.screenX) / WIDTH - 1,
          1 - (2 * b.screenY) / HEIGHT,
          (2 * len) / WIDTH,
          (-2 * len * aspect) / HEIGHT,
        );
        gl.uniform4fv(joints, articulate(b, offset));
        gl.uniform4f(beat, b.breath, b.stroke, b.active, b.span);
        gl.uniform3f(state, 0.985 - (1.96 * order++) / shoal.length, blur * 3.6 - 0.24, blur);
        gl.uniform4f(light, shine, glow, b.seed + clock * 0.54, warm);
        gl.drawElements(gl.TRIANGLES, model.count, gl.UNSIGNED_SHORT, 0);
      },
    };
  }
  // A projected centreline provides a lower-cost compatibility path on
  // computers without WebGL2. The near-side view uses the same atlas.
  function fallback(b, len, aspect, offset, shine, glow, blur) {
    const p = fishAnatomy.byId[b.id],
      atlas = images[p.sheet],
      width = p.tail - p.nose;
    const y = p.crop[0],
      h = p.crop[1] - y;
    pen.save();
    pen.translate(b.screenX, b.screenY);
    pen.scale((-Math.sign(b.ux || 1) * len) / width, (len * aspect) / width);
    pen.rotate(-Math.atan2(b.uy, max(0.12, abs(b.ux))));
    pen.globalAlpha =
      amount * (0.84 + 0.16 * glow) * (1 - 0.64 * blur) * (agents[b.id].translucent ? 0.82 : 1);
    const axis = sqrt(b.ux * b.ux + b.uy * b.uy + 0.012);
    const project = (u) => {
      const k = max(0, (u - 0.16) / 0.84),
        dip = offset * sin(b.phase - 5.4 * u) * k ** 3;
      return [width * ((u - 0.43) * axis + dip * b.uz), width * dip * sin(b.bank + 0.14)];
    };
    for (let i = 0; i < 36; i++) {
      const [x0, y0] = project(i / 36),
        [x1, y1] = project((i + 1) / 36);
      pen.save();
      pen.transform(((x1 - x0) * 36) / width, ((y1 - y0) * 36) / width, 0, b.span, x0, y0);
      pen.drawImage(
        atlas,
        p.nose + (i * width) / 36,
        y,
        width / 36 + 1,
        h,
        0,
        y - p.axis,
        width / 36 + 1,
        h,
      );
      pen.restore();
    }
    pen.restore();
  }
  let attempted = false;
  layer.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    renderer = null;
  });
  layer.addEventListener('webglcontextrestored', () => {
    attempted = false;
  });
  function begin() {
    amount = images.every((image) => image.naturalWidth) ? ease((lens.zoom - 1) / 1.65) : 0;
    if (!amount) {
      if (layer.style.display !== 'none') layer.style.display = 'none';
      return;
    }
    if (!attempted) {
      attempted = true;
      try {
        renderer = setup();
      } catch (error) {
        console.warn('Zifeiyu close-up compatibility mode', error);
      }
    }
    layer.style.display = renderer ? 'block' : 'none';
    layer.style.opacity = amount;
    order = 0;
    renderer?.begin();
  }
  function draw(b, len, aspect, offset, shine, glow) {
    const f = lens.subject;
    const blur = f && f !== b ? ease((abs(b.z - f.z) + 12) / 108) * ease((lens.zoom - 2) / 9) : 0;
    (renderer?.draw || fallback)(b, len, aspect, offset, shine, glow, blur);
  }
  return {
    begin,
    portrait,
    ready: () => Promise.all(pending),
    draw,
    get amount() {
      return amount;
    },
    get gpu() {
      return !!renderer;
    },
  };
})();
