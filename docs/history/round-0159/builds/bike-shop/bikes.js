/* The drawn bikes: seven kinds, in the paint the customer's bike has. Side view on a 200 by 130 grid, rear wheel on the left.
   SHOP_BIKE.hung() turns the bike on its tail and hangs it by the front wheel; .stand() clamps it in the repair stand. */
var SHOP_BIKE = (function () {
  var KINDS = {
    road: { clamp: [79, 35], bb: [92, 88], name: 'Road Bike', word: 'road bike', r: 34, x: [44, 156], tyre: 4,
      frame: 'M44 86 92 88 80 38H138L92 88M44 86 81 44M137 32 141 46 156 86', part: 'M80 38 77 28M66 28H88M137 32 150 30Q162 32 155 44' },
    mountain: { clamp: [79, 40], bb: [92, 86], name: 'Mountain Bike', word: 'mountain bike', r: 34, x: [42, 158], tyre: 9,
      frame: 'M42 84 92 86 82 50 136 40 92 86M42 84 84 56M133 32 139 48 158 84', part: 'M82 50 77 32M66 32H89M133 32 131 24M120 22 143 27' },
    city: { clamp: [76, 36], bb: [90, 90], name: 'City Bike', word: 'city bike', r: 34, x: [44, 156], tyre: 6,
      frame: 'M44 86 90 90 78 42M90 90Q120 80 137 42M44 86 81 54M134 34 140 50 156 86', part: 'M78 42 75 30M64 30H87M134 34 131 18Q126 13 112 18M144 30H170L166 50H147Z' },
    electric: { clamp: [77, 36], bb: [92, 90], name: 'Electric Bike', word: 'electric bike', r: 34, x: [44, 156], tyre: 8,
      frame: 'M44 86 92 90 78 42M92 90 138 44M44 86 81 54M80 48 136 40M134 32 140 48 156 86', part: 'M78 42 75 30M64 30H87M134 32 131 20M118 18 140 22', pack: 'M103 79 128 54' },
    kids: { clamp: [86, 58], bb: [97, 98], name: 'Kids’ Bike', word: 'kids’ bike', r: 24, x: [58, 142], tyre: 7,
      frame: 'M58 96 97 98 88 64 126 56 97 98M58 96 90 72M124 50 128 62 142 96', part: 'M88 64 85 54M75 54H97M124 50 120 34M108 32 130 37' },
    cargo: { clamp: [58, 41], bb: [70, 94], name: 'Cargo Bike', word: 'cargo bike', r: 28, x: [34, 174], tyre: 6, r2: 20,
      frame: 'M34 92 70 94 60 48 96 46 70 94M34 92 62 58M94 40 104 98H150L158 72 174 100', part: 'M60 48 57 36M46 36H69M94 40 90 24Q84 20 74 24', box: 'M106 58H154L147 90H109Z' },
    folding: { clamp: [79, 50], bb: [92, 96], name: 'Folding Bike', word: 'folding bike', r: 21, x: [52, 148], tyre: 5,
      frame: 'M52 99 92 96 138 78M92 96 84 74M52 99 88 84M134 66 139 80 148 99', part: 'M84 74 76 32M65 32H87M134 66 127 28M114 27H138' }
  };
  /* paint goes by the categories' own names; no red, black or white among them, so each choice says what it stands for */
  var PAINTS = {
    plain: { name: 'Black or Silver', color: 'var(--md-sys-color-on-surface)' },
    blue: { name: 'Blue', color: 'var(--s4-category-1)' },
    pink: { name: 'Red or Pink', color: 'var(--s4-category-5)' },
    orange: { name: 'Orange', color: 'var(--s4-category-2)' },
    yellow: { name: 'Yellow', color: 'var(--s4-category-4)' },
    green: { name: 'Green', color: 'var(--s4-category-6)' },
    teal: { name: 'Teal', color: 'var(--s4-category-3)' }
  };
  function body(kind) {
    var k = KINDS[kind] || KINDS.city, base = 120;
    var wheels = k.x.map(function (x, i) {
      var r = i && k.r2 || k.r, y = base - r, s = r * 0.7;
      return '<circle class="ts-spoke" cx="' + x + '" cy="' + y + '" r="' + r * 0.55 + '"/>' +
        '<path class="ts-spoke" d="M' + (x - r) + ' ' + y + 'H' + (x + r) + 'M' + x + ' ' + (y - r) + 'V' + (y + r) + 'M' + (x - s) + ' ' + (y - s) + 'L' + (x + s) + ' ' + (y + s) + 'M' + (x - s) + ' ' + (y + s) + 'L' + (x + s) + ' ' + (y - s) + '"/>' +
        '<circle class="ts-tyre" cx="' + x + '" cy="' + y + '" r="' + r + '" stroke-width="' + k.tyre + '"/>';
    }).join('');
    return wheels + (k.box ? '<path class="ts-box" d="' + k.box + '"/>' : '') + '<path class="ts-part" d="' + k.part + '"/><path class="ts-frame" d="' + k.frame + '"/>' +
      (k.pack ? '<path class="ts-pack" d="' + k.pack + '"/>' : '') + '<circle class="ts-crank" cx="' + k.bb[0] + '" cy="' + k.bb[1] + '" r="7"/>';
  }
  function open(box, paint, cls) { return '<svg class="ts-bike ' + cls + '" viewBox="' + box + '" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMin" style="--ts-paint: ' + (PAINTS[paint] || PAINTS.plain).color + '">'; }
  return {
    kinds: KINDS, paints: PAINTS,
    side: function (kind, paint) { return open('0 0 200 130', paint, 'ts-side') + body(kind) + '</svg>'; },
    hung: function (kind, paint) {
      var k = KINDS[kind] || KINDS.city, r = k.r2 || k.r, x = 120 - r, top = 200 - (k.x[1] + r);   /* the front wheel's rim, once the bike stands on its tail */
      return open('0 0 130 200', paint, 'ts-hung') + '<g transform="translate(0 ' + (18 - top) + ') rotate(-90) translate(-200 0)">' + body(kind) + '</g>' +
        '<path class="ts-hook" d="M' + (x - 5) + ' 0V28a5 5 0 0 0 10 0V24"/></svg>';
    },
    stand: function (kind, paint) {
      var c = kind ? KINDS[kind].clamp : [79, 44], x = Math.max(14, c[0] - 30), y = c[1] + 8;   /* the arm holds the seat post, the wheels hang clear of the floor */
      return open('0 0 200 170', paint, 'ts-clamped') + '<path class="ts-post" d="M' + Math.max(4, x - 26) + ' 164H' + (x + 26) + 'M' + x + ' 164V' + y + 'H' + c[0] + '"/>' + (kind ? '<g transform="translate(0 8)">' + body(kind) + '</g>' : '') + '<circle class="ts-grip" cx="' + c[0] + '" cy="' + y + '" r="8"/></svg>';
    }
  };
})();
