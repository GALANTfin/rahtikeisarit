// Fixed-camera fleet illustrations. Details and bookings always use the source photographs.
export const slides = [2, 3, 1, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]

// Visible bounds and tyre centres (nearest tyre first) in the source PNG coordinates.
const poses = {
  1: [[18,28,1483,1019], [[708,1019,115],[165,929,80],[1305,992,109]]],
  2: [[27,27,1503,1015], [[713,1015,116],[174,881,76],[1320,979,100]]],
  3: [[42,69,1478,1009], [[910,1009,110],[232,833,75],[1278,939,70]]],
  4: [[85,15,1424,1018], [[660,1018,105],[228,873,70],[1282,996,89]]],
  5: [[30,25,1519,1015], [[781,1015,108],[232,878,80],[1253,970,90]]],
  6: [[68,16,1465,1021], [[635,1021,102],[224,925,65],[1190,1010,95]]],
  7: [[56,11,1475,1018], [[725,1018,107],[250,890,69],[1246,991,88]]],
  8: [[15,97,1510,1000], [[607,1000,117],[100,829,82],[1333,946,119]]],
  9: [[24,133,1511,973], [[614,973,116],[121,806,79],[1320,923,122]]],
  10: [[23,101,1510,976], [[644,976,117],[126,838,86],[1339,935,116]]],
  11: [[28,108,1709,869], [[1411,869,58],[310,617,85],[436,690,94]],1756,896],
  12: [[34,18,1495,1019], [[1194,1019,41],[336,988,98]]],
  13: [[76,32,1469,1018], [[1137,1018,49],[292,967,86]],1536,1024],
}

let frame = 0
export function cutout(v, card = false) {
  const [[left, top, right, bottom], contacts, width = 1536, height = 1024] = poses[v.id]
  const id = 'studio' + ++frame
  const stage = card ? 1600 : 1400
  const baseline = card ? 810 : 866
  const ratio = Math.min((stage - 100) / (right - left), (baseline - (card ? 70 : 25)) / (bottom - top))
  const x = stage / 2 - (left + right) * ratio / 2
  const y = baseline - bottom * ratio
  const [front, back, far] = contacts
  const trailers = {
    11: 'M100 509L491 425L1460 678L1300 705L1630 847L1430 868L1050 801L437 687L312 620Z',
    12: 'M78 925L440 783L1320 848L1190 932L1445 991L1210 1013L900 961L338 988Z',
    13: 'M98 890L427 726L1224 871L1030 922L1413 997L1152 1012L842 975L292 967Z',
  }
  const floor = trailers[v.id] ?? `M${left+40} ${back[1]-45} L${(left+right)/2} ${back[1]-140}
    L${right-40} ${far[1]-55} Q${right} ${far[1]+10} ${far[0]} ${far[1]}
    L${front[0]} ${front[1]} L${back[0]} ${back[1]}Z`
  const tyres = contacts.map(([cx, cy, r]) =>
    `<ellipse transform="translate(${cx} ${cy})" rx="${r*1.65}" ry="${r*.29}" fill="url(#${id}-rubber)"/>`
  ).join('')
  return `<svg viewBox="0 0 ${stage} 900" preserveAspectRatio="xMidYMax meet" role="img"
    aria-label="${v.model}" xmlns="http://www.w3.org/2000/svg">
    <title>${v.name}</title>
    <defs>
      <filter id="${id}-soft" x="-25%" y="-100%" width="150%" height="300%">
        <feGaussianBlur stdDeviation="33 19"/>
      </filter>
      <radialGradient id="${id}-rubber">
        <stop stop-color="#000"/>
        <stop offset=".35" stop-color="#000" stop-opacity=".95"/>
        <stop offset="1" stop-color="#000" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <g transform="translate(${x} ${y}) scale(${ratio})">
      <path d="${floor}" fill="#030305" stroke="#030305" stroke-width="20" stroke-linejoin="round" opacity=".92" filter="url(#${id}-soft)"/>
      ${tyres}
      <image href="img/studio/${v.id}.webp${v.id === 3 ? "?v=xl2" : ""}" width="${width}" height="${height}"/>
    </g>
  </svg>`
}
