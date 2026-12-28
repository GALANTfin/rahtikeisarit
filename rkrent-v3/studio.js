// SVG coordinates follow the original photos fitted into 660 × 495.
// Put the first contact point on the same baseline in every frame. Positive
// rotation is clockwise. A negative scale turns a left-facing car to the right.
export const slides = [2, 3, 1, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]
const profiles = {
  1: {
    x: 454, angle: -6.3, scale: 1.64,
    contacts: [[403, 386, 38], [196, 323, 20]],
    floor: 'M159 301L293 269L564 348Q564 373 483 386L404 386L193 323Z',
    outline: 'M159 270L161 213Q165 154 178 151L304 127Q332 125 393 142Q414 148 433 169L486 226Q540 248 557 266L560 297L564 309L561 340L541 350L540 346Q515 370 440 363Q428 388 400 386Q372 384 364 354L353 355L352 342L215 307Q211 323 195 323Q181 322 181 302L175 301L174 291L162 287Z',
  },
  2: {
    x: 449, angle: -8.2, scale: 1.24,
    contacts: [[427, 396, 47], [156, 292, 20]],
    floor: 'M114 263L290 228L635 348Q635 390 535 403L428 396L154 292Z',
    outline: 'M104 217L102 174Q108 115 118 110Q207 87 313 69Q418 84 468 132L531 204Q602 231 620 253L620 281L648 280L645 309L632 313L634 329L627 344L624 355L605 368L598 365Q564 389 476 374L466 350Q467 395 430 396Q389 394 378 353L361 357L360 339L169 270Q167 295 155 292Q142 291 141 273L136 272L135 257Q96 250 104 217Z',
  },
  3: {
    x: 537, angle: 1.35, scale: 1.33,
    contacts: [[478, 364, 42], [188, 319, 26]],
    floor: 'M111 296L244 264L593 327Q605 352 530 358L477 364L184 318Z',
    outline: 'M95 134L329 96Q458 130 458 169L512 225Q583 241 588 259L597 271L592 323L580 334L513 343Q511 366 476 364Q449 362 440 333L429 333L351 320L346 301L210 285Q210 319 190 319Q167 319 165 293L154 294L151 295L131 295L131 271L105 267Z',
  },
  4: {
    x: 323, angle: 0.6, scale: 1.57,
    contacts: [[302, 378, 23], [214, 288, 13]],
    floor: 'M194 260L318 246L470 335Q461 364 369 381L302 379L214 287Z',
    outline: 'M181 150L221 100L366 121L372 165L371 169Q381 170 389 179L412 207L414 205L421 206L422 222L428 229Q451 240 463 255L470 277L473 310L472 315Q476 320 472 330L453 340L452 348L416 359L411 356Q357 373 320 361Q317 378 301 378Q285 375 280 339L273 338L271 324L246 304L245 299L240 301L221 285Q218 290 211 287Q206 284 207 270L205 268L205 257L187 246Z',
  },
  5: {
    photo: 'makipaan1',
    x: 468, angle: -0.75, scale: 1.99,
    contacts: [[382, 349, 22], [224, 318, 12]],
    floor: 'M169 302L290 265L495 312Q500 340 428 349L381 349L222 318Z',
    outline: 'M164 188L353 153L417 176L417 198Q436 197 452 200Q468 199 485 207L489 211L489 218L484 218L490 245L493 254L495 258L495 261L493 263L493 279L497 284L496 305L494 315Q475 332 451 337L402 330Q398 350 381 349Q361 346 359 323L351 322L350 328L343 328L343 322L247 303L243 303Q241 319 223 318Q216 318 213 310L207 310L207 296L194 296L193 288L183 281L169 278L164 274Z',
  },
  6: {
    x: 392, angle: -2.35, scale: 1.39,
    contacts: [[343, 392, 34], [164, 326, 16]],
    floor: 'M119 303L272 254L540 346Q548 381 426 396L341 392L162 325Z',
    outline: 'M118 165L301 64L338 76Q342 58 349 64L374 84L459 111L495 148L522 159L534 226L543 244L544 295L534 306L541 314L540 350Q451 388 412 380L409 374L369 366Q362 394 343 392Q314 389 309 361L298 362L296 337L175 307Q176 326 164 326Q153 327 150 309L149 303L133 299L138 285L116 277Z',
  },
  7: {
    x: 460, angle: -2.6, scale: 1.67,
    contacts: [[398, 358, 33], [195, 310, 18]],
    floor: 'M138 283L267 249L542 329Q545 354 475 361L397 358L195 309Z',
    outline: 'M135 166L357 102Q455 134 486 156L533 172L541 239L542 252L548 255L547 284L541 295L544 333Q514 364 430 347L424 336Q422 359 397 358Q368 355 362 337L355 337L352 331L209 299Q202 318 186 307L179 286L139 271L134 261Z',
  },
  8: {
    x: 443, angle: -5.8, scale: -1.50,
    contacts: [[292, 321, 43], [517, 256, 25]],
    floor: 'M131 279L420 198L547 237L517 255L295 321Q139 327 131 279Z',
    decals: [[369, 206, 33, 9, -17], [134, 253, 15, 15, 39]],
    outline: 'M125 227Q130 180 227 152Q301 99 365 98Q458 88 529 112L535 115L534 126L547 151L545 154Q554 185 545 216Q537 256 516 256Q498 255 494 238L343 278Q333 320 297 321Q270 322 257 307L244 309Q199 312 153 295L148 288L132 272Z',
  },
  9: {
    x: 449, angle: -3.3, scale: -1.5,
    contacts: [[292, 344, 44], [524, 290, 26]],
    floor: 'M140 300L397 218L550 266L523 289L292 344Q152 347 140 300Z',
    decals: [[375, 239, 29, 8, -14], [230, 203, 32, 11, -14], [139.5, 276, 9, 15, 45]],
    outline: 'M135 268Q137 235 156 224Q190 205 253 187Q322 147 355 147L431 148Q483 148 522 159L529 168L550 194L557 199L560 220L555 251Q548 292 521 290Q505 288 498 277L343 310Q328 344 291 344Q269 343 258 326L247 326L245 331Q190 326 160 309L140 295Z',
  },
  10: {
    x: 465, angle: -8.65, scale: -1.125,
    contacts: [[267, 393, 62], [570, 288, 30]],
    floor: 'M62 352L452 213L605 264L570 288L268 393Q74 408 62 352Z',
    decals: [[390, 229.5, 37, 10, -13]],
    outline: 'M48 248Q58 200 185 159Q289 93 335 95Q571 73 607 119L617 175L602 235L599 233Q593 290 568 288Q554 288 550 265L344 332L340 321Q322 391 267 393Q237 395 224 366L212 374Q81 378 65 343Z',
  },
  11: {
    x: 39, angle: 7.6, scale: 1.25,
    contacts: [[23, 356, 12], [11, 307, 10], [384, 276, 24], [420, 269, 21]],
    floor: 'M10 307L158 274L488 220L527 236L422 268L384 275L217 322L25 356L60 336L163 296Z',
    outline: 'M4 294L149 255L403 166L451 166L451 161L483 161L483 165L521 169L521 176L516 178L497 184L493 196L479 201L477 195L448 206L448 213L438 216L445 235L434 232Q438 270 417 269Q408 269 401 263Q393 280 373 276L350 271L350 251L221 300L224 316L215 320L186 301L21 356L17 338L174 288L151 274L10 307Z M160 266L220 247L245 257L180 274Z M227 245L281 227L304 234L253 255Z M289 224L328 211L357 216L312 232Z M337 208L380 194L411 198L367 212Z M388 191L444 173L472 175L419 195Z',
  },
  12: {
    x: 214, angle: 1.85, scale: 1.38,
    contacts: [[242, 356, 28], [491, 349, 9]],
    floor: 'M126 327L211 296L452 307L452 334L340 340L242 355L134 349Z M392 323L565 332L565 340L440 343Z',
    outline: 'M110 264L118 263L119 244L126 243L129 221L145 174Q151 164 161 161L177 156Q184 149 198 150L236 141Q246 137 261 137L285 135L313 133Q339 132 366 142Q391 148 401 161Q412 173 436 229L445 228L453 248L460 247L459 253L457 254L456 287L463 285L462 291L457 292L457 299L497 301L498 291L509 290L510 292L501 293L500 301L562 304L560 299L548 294L550 292L563 298L565 305L573 306L573 311L501 312L499 332Q501 345 494 348Q483 350 484 338Q485 326 497 331L498 312L435 313L417 318L335 315Q323 325 304 316L285 315L284 320L270 319L267 320Q264 353 243 356Q222 355 216 337L206 341L207 307L127 305L122 314L116 264Z',
  },
  13: {
    x: 517, angle: -1.1, scale: 1.2,
    contacts: [[478, 403, 20], [177, 339, 23]],
    floor: 'M131 310L263 269L447 319L309 372L176 339Z M276 357L402 331L515 383L592 393L590 404L472 400Z',
    outline: 'M119 88L254 32L410 69L446 111L441 299L406 308L472 334L497 326L498 319L503 320L503 342Q538 332 550 358L570 362Q580 353 560 343L562 341Q582 353 580 367L593 375L593 381L503 373Q500 406 475 403Q456 397 464 369L293 338L211 302L195 308Q191 338 177 339Q151 339 154 288L147 292L146 279L133 278Z M344 324L457 344L399 309Z',
  },
}

// Keep the small door lettering and plate markings readable on mirrored cars.
// Each window follows the angle of the printed surface in the photograph.
function markings(decals, id) {
  return decals.map(([x, y, w, h, slope], i) => {
    const local = `translate(${x} ${y}) skewY(${slope})`
    const inverse = `skewY(${-slope}) translate(${-x} ${-y})`
    return `<g transform="${local}">
      <clipPath id="${id}-label${i}"><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}"/></clipPath>
      <g clip-path="url(#${id}-label${i})"><use href="#${id}-photo" transform="scale(-1 1) ${inverse}"/></g>
    </g>`
  }).join('')
}

// Keep IDs unique while the outgoing and incoming frames share the stage.
let frame = 0
// Normalize the midtones without clipping highlights on the white panels.
const lighting = {
  1: [1.01, .94], 2: [1, .95], 3: [1.04, .81], 4: [1, .94],
  5: [1.02, .91], 6: [1.01, .86], 7: [1.04, .82], 8: [1.03, .86],
  9: [1, .99], 10: [.98, 1.03], 11: [1.02, .88], 12: [.99, .95], 13: [1.02, .9],
}
export function cutout(v, card = false) {
  const [gain, gamma] = lighting[v.id]
  const { x, angle, scale, contacts, floor, outline, decals = [] } = profiles[v.id]
  const photo = profiles[v.id].photo ?? v.photos[0]
  const [ax, ay] = contacts[0]
  const id = 'vehicle' + ++frame
  const touches = contacts.map(([cx, cy, radius]) =>
    `<ellipse transform="translate(${cx} ${cy}) rotate(${-angle * Math.sign(scale)})" rx="${radius * 1.5}" ry="${radius * 0.24}" fill="url(#${id}-rubber)"/>`
  ).join('')
  return `<svg viewBox="0 ${card ? -52 : -84} 720 540" preserveAspectRatio="xMidYMax meet" role="img" aria-label="${v.model}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <clipPath id="${id}-shape"><path clip-rule="evenodd" d="${outline}"/></clipPath>
      <filter id="${id}-soft" x="-35%" y="-70%" width="170%" height="240%">
        <feGaussianBlur stdDeviation="13 8"/>
      </filter>
      <filter id="${id}-light" color-interpolation-filters="sRGB" x="0" y="0" width="100%" height="100%">
        <feColorMatrix type="saturate" values=".9"/>
        <feComponentTransfer>
          ${['R','G','B'].map(channel => `<feFunc${channel} type="gamma" amplitude="${gain}" exponent="${gamma}" offset="0"/>`).join('')}
        </feComponentTransfer>
      </filter>
      <radialGradient id="${id}-rubber">
        <stop offset="0" stop-color="#000"/>
        <stop offset=".35" stop-color="#000" stop-opacity=".91"/>
        <stop offset="1" stop-color="#000" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <g transform="translate(${x} 446) rotate(${angle}) scale(${scale} ${Math.abs(scale)}) translate(${-ax} ${-ay})">
      <path d="${floor}" fill="#020203" stroke="#020203" stroke-width="9" stroke-linejoin="round" opacity=".9" filter="url(#${id}-soft)"/>
      ${touches}
      <g clip-path="url(#${id}-shape)" filter="url(#${id}-light)">
        <image id="${id}-photo" href="img/${photo}.webp" width="660" height="495"/>
        ${markings(decals, id)}
      </g>
    </g>
  </svg>`
}
