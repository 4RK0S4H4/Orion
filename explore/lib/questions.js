/* The questions for every review demo, in one place so the hub and the pages agree.
   A page adds behaviour (e.g. capturing tuned values) through S4Review.page(id, { capture: { 'qid:v': fn } }). */
window.S4_REVIEW_DEMOS = [
  {
    id: 'copy-boxes', title: 'Copy Boxes', href: 'explore/review-copy-boxes.html',
    questions: [
      { id: 'box', label: 'The plain copy box', help: 'A value people copy: an order number, a tracking link, an address.',
        options: [{ v: 'A', label: 'Value Row, Copy Button at the End' }, { v: 'B', label: 'The Whole Box Copies' }, { v: 'C', label: 'Copy Chip in the Text' }, { v: 'D', label: 'Labelled Box' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'feedback', label: 'What you see after copying',
        options: [{ v: 'A', label: 'A Check for a Moment (Today)' }, { v: 'B', label: 'A Flash and a Check' }, { v: 'C', label: 'A Copied Snackbar' }, { v: 'D', label: 'Stays Marked Until It Changes' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'fields', label: 'Fields you type in',
        options: [{ v: 'A', label: 'Copy Always in the Field' }, { v: 'B', label: 'Copy Once There Is Text' }, { v: 'C', label: 'Only Long Text, a Button Below' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'formall', label: 'Copy All Fields gives',
        options: [{ v: 'A', label: 'Values, One per Line' }, { v: 'B', label: 'Label: Value Lines' }, { v: 'C', label: 'One Spreadsheet Row' }, { v: 'D', label: 'A Menu With All Three' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'table', label: 'Copying from a table', help: 'A row always copies as cells (tab-separated), so it pastes into Excel or Sheets as one row.',
        options: [{ v: 'A', label: 'In the Column Menu' }, { v: 'B', label: 'Copy Icon in Each Header' }, { v: 'C', label: 'Select, Then Copy' }, { v: 'D', label: 'Tap Any Cell' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'batch', label: 'Batch helper', help: 'Your pro tools: values going from one app into another.',
        options: [{ v: 'A', label: 'List With Copy All' }, { v: 'B', label: 'Copy Next Queue' }, { v: 'C', label: 'Paste In, Copy Out' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'keys', label: 'Keyboard for batch work (desktop)',
        options: [{ v: 'A', label: 'Focus a Box, Then Ctrl or Cmd C' }, { v: 'B', label: 'Number Keys Copy Box 1 to 9' }, { v: 'C', label: 'One Key for Copy Next' }, { v: 'D', label: 'All Three' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'random', label: 'Generated text', help: 'A password, an ID, a coupon code.',
        options: [{ v: 'A', label: 'New Beside Copy' }, { v: 'B', label: 'New in a Menu' }, { v: 'C', label: 'A New One After Each Copy' }, { v: 'Other', label: 'Describe in notes' }] }
    ]
  },
  {
    id: 'states-shape', title: 'States and Shape', href: 'explore/states-shape.html',
    questions: [
      { id: 'states', label: 'States', help: 'How hover, press, focus and selection look.',
        options: [{ v: 'A', label: 'M3, secondary focus ring' }, { v: 'B', label: 'Neutral focus and rows' }, { v: 'C', label: 'Primary-tinted' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'shape', label: 'Shape', help: 'The corner scale across components.',
        options: [{ v: 'A', label: 'Stock M3 Expressive' }, { v: 'B', label: 'S4 Material softer corners' }, { v: 'C', label: 'Expressive, rounder' }, { v: 'D', label: 'S4 Glass radii' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'color', label: 'Default color', help: 'The color Orion uses when an app doesn’t pick its own seed.',
        options: [{ v: 'Mono', label: 'Black and white' }, { v: 'Mono + Red', label: 'Black and white with a red accent' }, { v: 'Indigo', label: '' }, { v: 'Teal', label: '' }, { v: 'Orange', label: '' }, { v: 'Other', label: 'Describe in notes' }] }
    ]
  },
  {
    id: 'motion', title: 'Motion Lab', href: 'explore/motion.html',
    questions: [
      { id: 'feel', label: 'Motion feel', help: 'Choose “My Tuned Values” to save the feel, stiffness and bounce currently set in the lab.',
        options: [{ v: 'A', label: 'Fluid' }, { v: 'B', label: 'Crisp' }, { v: 'C', label: 'Liquid Settle' }, { v: 'D', label: 'M3 Expressive' }, { v: 'Tuned', label: 'My tuned values' }] }
    ]
  }
  ,
  {
    id: 'transitions', title: 'Transitions Lab', href: 'explore/transitions.html',
    questions: [
      { id: 'menus', label: 'Menus', options: [{ v: 'A', label: 'Origin (S4 Material)' }, { v: 'B', label: 'Unfold' }, { v: 'C', label: 'Drop' }, { v: 'D', label: 'Fade' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'dialogs', label: 'Dialogs', options: [{ v: 'A', label: 'Origin (S4 Material)' }, { v: 'B', label: 'Container transform' }, { v: 'C', label: 'Lean' }, { v: 'D', label: 'Scale and fade' }, { v: 'E', label: 'Fade' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'sheets', label: 'Bottom sheets', options: [{ v: 'A', label: 'Origin (S4 Material)' }, { v: 'B', label: 'Container transform' }, { v: 'C', label: 'Slide from edge' }, { v: 'D', label: 'Short rise' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'peers', label: 'Switching views', options: [{ v: 'A', label: 'Shared axis' }, { v: 'B', label: 'Fade through' }, { v: 'C', label: 'Crossfade' }, { v: 'D', label: 'Push' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'detail', label: 'List to detail', options: [{ v: 'A', label: 'Origin (S4 Material)' }, { v: 'B', label: 'Container transform' }, { v: 'C', label: 'Shared axis Z' }, { v: 'D', label: 'Push' }, { v: 'E', label: 'Fade through' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'snackbar', label: 'Snackbars', options: [{ v: 'A', label: 'Origin' }, { v: 'B', label: 'Slide from edge' }, { v: 'C', label: 'Rise and fade' }, { v: 'Other', label: 'Describe in notes' }] }
    ]
  }
  ,
  {
    id: 'glass', title: 'Glass Lab', href: 'explore/glass.html',
    questions: [
      { id: 'material', label: 'Glass material', options: [{ v: 'A', label: 'Frosted (84%)' }, { v: 'B', label: 'Clear (72%)' }, { v: 'C', label: 'Very clear (60%), guaranteed' }, { v: 'D', label: 'Very clear (60%), unguarded' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'edge', label: 'Glass edge', options: [{ v: 'A', label: 'None' }, { v: 'B', label: 'Hairline' }, { v: 'C', label: 'Rim' }, { v: 'D', label: 'Specular' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'backdrop', label: 'Backdrop', options: [{ v: 'A', label: 'Flat' }, { v: 'B', label: 'Soft blooms' }, { v: 'C', label: 'Tonal wash' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'surfaces', label: 'Where glass goes', options: [{ v: 'A', label: 'Chrome and overlays' }, { v: 'B', label: 'Chrome only' }, { v: 'C', label: 'Overlays only' }, { v: 'Other', label: 'Describe in notes' }] }
    ]
  }
  ,
  {
    id: 'liquid', title: 'Liquid Glass Lab', href: 'explore/liquid-glass.html',
    questions: [
      { id: 'raised', label: 'Material with liquid glass: raised surfaces', options: [{ v: 'A', label: 'Bars, menus, sheets, dialogs' }, { v: 'B', label: 'Also the FAB' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'frost', label: 'Frost level', options: [{ v: 'A', label: 'Light frost' }, { v: 'B', label: 'Frosted' }, { v: 'C', label: 'Heavy frost' }, { v: 'Tuned', label: 'My tuned values' }] },
      { id: 'look', label: 'Refraction', options: [{ v: 'A', label: 'Subtle' }, { v: 'B', label: 'Liquid' }, { v: 'C', label: 'Extra liquid' }, { v: 'D', label: 'Keep today’s glass (no refraction)' }, { v: 'Tuned', label: 'My tuned values' }] },
      { id: 'text', label: 'Keeping text readable', options: [{ v: 'A', label: 'Fixed tint (today’s guarantee)' }, { v: 'B', label: 'Adaptive tint' }, { v: 'C', label: 'Apple-clear, not guaranteed' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'melt', label: 'Shapes melting together', options: [{ v: 'A', label: 'Melt' }, { v: 'B', label: 'Stay separate' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'where', label: 'Where liquid glass goes', options: [{ v: 'A', label: 'Every glass surface' }, { v: 'B', label: 'Floating pills and buttons only' }, { v: 'C', label: 'Opt-in per app' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'device', label: 'On your iPhone', options: [{ v: 'A', label: 'Smooth and right' }, { v: 'B', label: 'Looks right but slow' }, { v: 'C', label: 'Looks wrong or broken' }, { v: 'Other', label: 'Describe in notes' }] }
    ]
  }
  ,
  {
    id: 'icons', title: 'Icon Lab', href: 'explore/icons.html',
    questions: [
      { id: 'glyphs', label: 'Glyphs in controls', options: [{ v: 'A', label: 'Boxed (today)' }, { v: 'B', label: 'Plain' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'menu', label: 'Menu button', options: [{ v: 'A', label: 'Boxed hamburger' }, { v: 'B', label: 'Dots' }, { v: 'Other', label: 'Describe in notes' }] }
    ]
  }
  ,
  {
    id: 'style', title: 'Style Lab', href: 'explore/style.html',
    questions: [
      { id: 'field', label: 'Text fields', options: [{ v: 'A', label: 'Material (today)' }, { v: 'B', label: 'Quiet Box' }, { v: 'C', label: 'Underline' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'check', label: 'Checkboxes', options: [{ v: 'A', label: 'Material (today)' }, { v: 'B', label: 'Round Ink' }, { v: 'C', label: 'Soft Square' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'table', label: 'Tables', options: [{ v: 'A', label: 'Material (today)' }, { v: 'B', label: 'Hairline' }, { v: 'C', label: 'Soft Rows' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'tabs', label: 'Tab headers', options: [{ v: 'A', label: 'Material (today)' }, { v: 'B', label: 'Ink Pills' }, { v: 'C', label: 'Quiet Underline' }, { v: 'D', label: 'Segmented Tray' }, { v: 'Other', label: 'Describe in notes' }] }
    ]
  }
  ,
  {
    id: 'style2', title: 'Style Lab 2', href: 'explore/style2.html',
    questions: [
      { id: 'group', label: 'Button groups', options: [{ v: 'A', label: 'Connected (today)' }, { v: 'B', label: 'Capsule' }, { v: 'C', label: 'Squishy Pills' }, { v: 'D', label: 'Notched' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'slider', label: 'Sliders', options: [{ v: 'A', label: 'Material (today)' }, { v: 'B', label: 'Glass Bead' }, { v: 'C', label: 'Fine Line' }, { v: 'D', label: 'Fill Bar' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'sheet', label: 'Sheets on a phone', options: [{ v: 'A', label: 'Bottom Sheet (today)' }, { v: 'B', label: 'Floating Card' }, { v: 'C', label: 'Full Page' }, { v: 'D', label: 'Centered Card' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'glass', label: 'Glass edge', options: [{ v: 'A', label: 'Blur Only (today)' }, { v: 'B', label: 'Light Rim' }, { v: 'C', label: 'Thick Pane' }, { v: 'Other', label: 'Describe in notes' }] }
    ]
  }
  ,
  {
    id: 'liquid3', title: 'Liquid Glass Lab 3', href: 'explore/liquid3.html',
    questions: [
      { id: 'glass', label: 'Glass over moving content', options: [{ v: 'A', label: 'Blur Only (today)' }, { v: 'B', label: 'Magnified Rim' }, { v: 'C', label: 'Thick Pane' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'device', label: 'On your iPhone', options: [{ v: 'A', label: 'Smooth and right' }, { v: 'B', label: 'Looks right but slow' }, { v: 'C', label: 'Looks wrong or broken' }, { v: 'Other', label: 'Describe in notes' }] }
    ]
  }
  ,
  {
    id: 'liquid4', title: 'Liquid Glass Lab 4', href: 'explore/liquid4.html',
    questions: [
      { id: 'glass', label: 'WebGL glass over a real page', options: [{ v: 'A', label: 'Liquid Frost' }, { v: 'B', label: 'Heavy Frost' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'device', label: 'On your iPhone', options: [{ v: 'A', label: 'Shows and follows scrolling, smooth' }, { v: 'B', label: 'Shows but slow or laggy' }, { v: 'C', label: 'Glass missing, blank or wrong' }, { v: 'Other', label: 'Describe in notes' }] }
    ]
  },
  {
    id: 'liquid5', title: 'Liquid Glass Lab 5', href: 'explore/liquid5.html',
    questions: [
      { id: 'glass', label: 'Liquid glass on the real bars', options: [{ v: 'A', label: 'Today (blur only)' }, { v: 'B', label: 'Soft Liquid' }, { v: 'C', label: 'Liquid Lens' }, { v: 'D', label: 'Extra Lens' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'device', label: 'On your iPhone', options: [{ v: 'A', label: 'Bends, follows scrolling, smooth' }, { v: 'B', label: 'Bends but scrolling is laggy' }, { v: 'C', label: 'No bend (looks like plain blur)' }, { v: 'D', label: 'Broken (blank, misplaced or doubled)' }, { v: 'Other', label: 'Describe in notes' }] }
    ]
  },
  {
    id: 'transparency', title: 'Transparency Lab', href: 'explore/transparency.html',
    questions: [
      { id: 'glass', label: 'Glass transparency and edge (CSS only)', options: [{ v: 'A', label: 'Today' }, { v: 'B', label: 'Clearer' }, { v: 'C', label: 'Clearer + Lit Edge' }, { v: 'D', label: 'Light-Gathering Rim' }, { v: 'E', label: 'Specular Arcs' }, { v: 'F', label: 'Bevel Hairlines' }, { v: 'G', label: 'Prism Edge' }, { v: 'H', label: 'Bright Band' }, { v: 'I', label: 'Frost Bevel' }, { v: 'J', label: 'Everything Together' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'clarity', label: 'How clear should glass be', options: [{ v: 'A', label: 'More tint than shown' }, { v: 'B', label: 'About as shown' }, { v: 'C', label: 'Clearer than shown' }, { v: 'Other', label: 'Describe in notes' }] }
    ]
  },
  {
    id: 'transparency2', title: 'Transparency Lab 2', href: 'explore/transparency2.html',
    questions: [
      { id: 'edge', label: 'The thin, slightly frostier edge line', options: [{ v: 'A', label: 'No Edge' }, { v: 'B', label: 'Frost Hairline' }, { v: 'C', label: 'Fainter Hairline' }, { v: 'D', label: 'Hairline + Soft Inner Fade' }, { v: 'E', label: 'Hairline + Hint of Top Light' }, { v: 'F', label: 'Hairline + Outer Hairline' }, { v: 'G', label: 'Thicker Frost Line' }, { v: 'H', label: 'C + D: Tight' }, { v: 'I', label: 'C + D: Fainter' }, { v: 'J', label: 'C + D: Softer Fade' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'clarity', label: 'How clear should glass be', options: [{ v: 'A', label: 'More tint than shown' }, { v: 'B', label: 'About as shown' }, { v: 'C', label: 'Clearer than shown' }, { v: 'Other', label: 'Describe in notes' }] }
    ]
  },
  {
    id: 'transparency3', title: 'Transparency Lab 3', href: 'explore/transparency3.html',
    questions: [
      { id: 'edge', label: 'Thin frost line (no fade) on the real UI', options: [{ v: '20', label: 'Frost Line 20%' }, { v: '30', label: 'Frost Line 30%' }, { v: '40', label: 'Frost Line 40%' }, { v: '50', label: 'Frost Line 50%' }, { v: '30o', label: '30% + Outer Hairline' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'shadow', label: 'Shadows under raised things', options: [{ v: 'none', label: 'No Shadows' }, { v: 'glass', label: 'No Shadow on Glass Only' }, { v: 'today', label: 'Keep Today\'s Shadows' }, { v: 'Other', label: 'Describe in notes' }] }
    ]
  },
  {
    id: 'transparency4', title: 'Transparency Lab 4', href: 'explore/transparency4.html',
    questions: [
      { id: 'items', label: 'Outline-only items on glass (outlined button, unselected chips)', options: [{ v: 'A', label: 'Today' }, { v: 'B', label: 'Keep Their Own Outline' }, { v: 'C', label: 'Frost Line Outline' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'fill', label: 'How much of each item\'s color stays', options: [{ v: '70', label: '70%' }, { v: '55', label: '55%' }, { v: '40', label: '40%' }, { v: 'Other', label: 'Describe in notes' }] }
    ]
  },
  {
    id: 'transparency5', title: 'Transparency Lab 5', href: 'explore/transparency5.html',
    questions: [
      { id: 'frost', label: 'How frosted should glass be', options: [{ v: 'A', label: 'Today' }, { v: 'B', label: 'Calmer Color' }, { v: 'C', label: 'Frosted' }, { v: 'D', label: 'Heavy Frost' }, { v: 'E', label: 'Heavy Frost, Clearer' }, { v: 'Other', label: 'Describe in notes' }] }
    ]
  },
  {
    id: 'menumotion', title: 'Menu Motion Lab', href: 'explore/menu-motion.html',
    questions: [
      { id: 'motion', label: 'How a menu opens', options: [{ v: 'A', label: 'Quiet Unfold (before)' }, { v: 'D', label: 'Container Transform, Button Stays' }, { v: 'H', label: 'D, With the Shape Below the Button' }, { v: 'Other', label: 'Describe in notes' }] }
    ]
  }
  ,
  {
    id: 'direction', title: 'Direction Lab', href: 'explore/direction.html',
    questions: [
      { id: 'surface', label: 'Flat surfaces', options: [{ v: 'A', label: 'Tone Steps' }, { v: 'B', label: 'Hairlines' }, { v: 'C', label: 'Islands' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'corner', label: 'Corners', options: [{ v: 'A', label: 'Soft' }, { v: 'B', label: 'Round' }, { v: 'C', label: 'Squircle' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'controls', label: 'Controls', options: [{ v: 'A', label: 'Ink' }, { v: 'B', label: 'Tonal' }, { v: 'C', label: 'Ink and Ghost' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'depth', label: 'Depth (the blur)', options: [{ v: 'A', label: 'Frost (today)' }, { v: 'B', label: 'Deep Frost' }, { v: 'C', label: 'Blurred Page' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'nav', label: 'Navigation bar (phone)', options: [{ v: 'A', label: 'Floating Pill' }, { v: 'B', label: 'Full-Width Bar (today)' }, { v: 'C', label: 'Icon Dock' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'type', label: 'Type voice', options: [{ v: 'A', label: 'Plain (today)' }, { v: 'B', label: 'Tight and Bold' }, { v: 'C', label: 'Light Numbers, Caps Labels' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'motion', label: 'Motion', options: [{ v: 'A', label: 'Fade and Rise' }, { v: 'B', label: 'Fade and Settle' }, { v: 'C', label: 'Fade Only' }, { v: 'D', label: 'Slide' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'pack', label: 'Framework shape', options: [{ v: 'A', label: 'Drop-In CSS and JS (today)' }, { v: 'B', label: 'Plus Web Components' }, { v: 'C', label: 'Plus Framework Packages' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'names', label: 'Token names', options: [{ v: 'A', label: 'Own Names' }, { v: 'B', label: 'Keep Material Names (today)' }, { v: 'Other', label: 'Describe in notes' }] }
    ]
  }
  ,
  {
    id: 'direction-2', title: 'Design Direction', href: 'explore/review-direction.html',
    questions: [
      { id: 'direction', label: 'Overall direction', help: 'The general character of the design language. Once you pick, I apply it everywhere and take it from there.',
        options: [{ v: 'A', label: 'Keep as it is' }, { v: 'B', label: 'Bold and Graphic' }, { v: 'C', label: 'Soft and Quiet' }, { v: 'D', label: 'Expressive Shapes' }, { v: 'Other', label: 'Describe in notes' }] }
    ]
  }
  ,
  {
    id: 'icon-set', title: 'Icon Set', href: 'explore/review-icon-set.html',
    questions: [
      { id: 'iconset', label: 'Icon set', help: 'Phosphor has no bold duotone; C is composed to get closest to Solar.',
        options: [{ v: 'A', label: 'Solar Bold Duotone (today)' }, { v: 'B', label: 'Phosphor Duotone' }, { v: 'C', label: 'Phosphor Bold Duotone' }, { v: 'Other', label: 'Describe in notes' }] }
    ]
  }
  ,
  {
    id: 'window-icons', title: 'Window Control Icons', href: 'explore/review-window-icons.html',
    questions: [
      { id: 'icons', label: 'Window control icons', help: 'Line duotone, bold duotone circles or the current squares, on Minimize, Maximize, Restore and Close.',
        options: [{ v: 'C', label: 'Line duotone (proposed)' }, { v: 'D', label: 'Line duotone, circled' }, { v: 'A', label: 'Round' }, { v: 'B', label: 'Square (current)' }, { v: 'Other', label: 'Describe in notes' }] }
    ]
  }
  ,
  {
    id: 'button-group', title: 'Button Groups', href: 'explore/review-button-group.html',
    questions: [
      { id: 'group', label: 'Button group', help: 'A group where you pick a value. Rounded, filled, and not tabs.',
        options: [{ v: 'A', label: 'Rounded Tray (today)' }, { v: 'B', label: 'Pill Tray' }, { v: 'C', label: 'Separate Pills' }, { v: 'D', label: 'Soft Segments' }, { v: 'E', label: 'Joined Capsule' }, { v: 'Other', label: 'Describe in notes' }] }
    ]
  }
  ,
  {
    id: 'button-group-2', title: 'Button Groups, Round 2', href: 'explore/review-button-group-2.html',
    questions: [
      { id: 'take', label: 'Connected button group', help: 'Orion\u2019s own take, not Material\u2019s. Keep is today\u2019s Joined Capsule.',
        options: [{ v: 'A', label: 'Ink Track' }, { v: 'B', label: 'Lone Pill' }, { v: 'C', label: 'Linked Beads' }, { v: 'D', label: 'Break Out' }, { v: 'E', label: 'Lifted Tone' }, { v: 'Keep', label: 'Joined Capsule (today)' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'pairs', label: 'Pairs', help: 'Should a group of exactly two options get its own form?',
        options: [{ v: 'Same', label: 'Same As The Take' }, { v: 'Switch', label: 'Pair Switch' }] }
    ]
  }
  ,
  {
    id: 'light-edge', title: 'Light Mode Glass Edge', href: 'explore/review-light-edge.html',
    questions: [
      { id: 'lightedge', label: 'Light mode glass edge', help: 'Dark mode is unchanged. How should the edge of glass read on a pale page?',
        options: [{ v: 'A', label: 'Today' }, { v: 'B', label: 'Hairline Outline' }, { v: 'C', label: 'Shaded Rim' }, { v: 'D', label: 'Edge Shade' }, { v: 'Other', label: 'Describe in notes' }] }
    ]
  }
,
  {
    id: 'edge-refract', title: 'Glass Rim Line', href: 'explore/review-edge-refract.html',
    questions: [
      { id: 'refract', label: 'Glass rim line', help: 'Should the edge line be clear glass that shows and brightens the backdrop?',
        options: [{ v: 'A', label: 'Today' }, { v: 'B', label: 'Clear Hairline' }, { v: 'C', label: 'Bright Clear Rim' }, { v: 'D', label: 'Wide Clear Rim' }, { v: 'Other', label: 'Describe in notes' }] }
    ]
  }
,
  {
    id: 'glass-depth', title: 'Depth With Glass', href: 'explore/review-depth.html',
    questions: [
      { id: 'gdepth', label: 'Glass and depth', help: 'How should glass and the solid base layer combine to show elevation?',
        options: [{ v: 'A', label: 'Chrome Only' }, { v: 'B', label: 'Base, Content, Glass' }, { v: 'C', label: 'One Glass Hero' }, { v: 'D', label: 'Glass Sheet' }, { v: 'Other', label: 'Describe in notes' }] }
    ]
  }
  ,
  {
    id: 'motion-liquid', title: 'Liquid Motion', href: 'explore/motion-liquid.html',
    questions: [
      { id: 'rows', label: 'Row hover and selection', help: 'Issue 7.', options: [{ v: 'A', label: 'Today' }, { v: 'B', label: 'Subtle Liquid' }, { v: 'C', label: 'More Liquid' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'chevron', label: 'Accordion and chevron', help: 'Issue 11.', options: [{ v: 'A', label: 'Today' }, { v: 'B', label: 'Subtle Liquid (bend over)' }, { v: 'C', label: 'More Liquid (fold flat)' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'radio', label: 'Radio buttons', help: 'Issue 19.', options: [{ v: 'A', label: 'Today' }, { v: 'B', label: 'Subtle Liquid' }, { v: 'C', label: 'More Liquid' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'snackbar', label: 'Snackbar', help: 'Issue 28.', options: [{ v: 'A', label: 'Today' }, { v: 'B', label: 'Subtle Liquid (glass, rises)' }, { v: 'C', label: 'More Liquid (glass drop spreads)' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'tooltip', label: 'Tooltip', help: 'Issue 29.', options: [{ v: 'A', label: 'Today' }, { v: 'B', label: 'Subtle Liquid (fast rise)' }, { v: 'C', label: 'More Liquid (grows from a drop)' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'menu', label: 'Menu', help: 'Issue 31.', options: [{ v: 'A', label: 'Today' }, { v: 'B', label: 'Subtle Liquid (pours from the button)' }, { v: 'C', label: 'More Liquid' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'loading', label: 'Skeleton and progress', help: 'Issues 25-27.', options: [{ v: 'A', label: 'Today' }, { v: 'B', label: 'Subtle Liquid' }, { v: 'C', label: 'More Liquid' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'overall', label: 'Did I get "liquid but subtle" right?', help: 'Looking at B and C together.', options: [{ v: 'Yes', label: 'That is it' }, { v: 'Close', label: 'Close; see notes' }, { v: 'No', label: 'Not what I mean; see notes' }] }
    ]
  }
  ,
  {
    id: 'motion-liquid-2', title: 'Liquid Motion 2', href: 'explore/motion-liquid-2.html',
    questions: [
      { id: 'rows2', label: 'Row hover: the edges of the box', help: 'Issue 7.', options: [{ v: 'A', label: 'Today' }, { v: 'B', label: 'Edges Settle' }, { v: 'C', label: 'Edges Lean' }, { v: 'D', label: 'Corners Melt' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'radio2', label: 'Radio: ink under the surface', help: 'Issue 19.', options: [{ v: 'A', label: 'Today' }, { v: 'B', label: 'Ink Drop Under Windows' }, { v: 'C', label: 'Ink Disc Under Windows' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'menu2', label: 'Menu: glass, plain', help: 'Issue 31.', options: [{ v: 'A', label: 'Today' }, { v: 'B', label: 'Settle in Place' }, { v: 'C', label: 'Items Follow' }, { v: 'D', label: 'Fade Only' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'speed', label: 'How fast', help: 'Accordion and snackbar at three speeds.', options: [{ v: 'A', label: 'Lab 1 Speed' }, { v: 'B', label: '15% Faster' }, { v: 'C', label: '30% Faster' }] },
      { id: 'split', label: 'Liquid for ink, plain for glass?', help: 'Ink = fills that show state; glass = surfaces.', options: [{ v: 'Yes', label: 'Right' }, { v: 'No', label: 'Not quite; see notes' }] }
    ]
  },
  {
    id: 'orion-2', title: 'Overhaul Review', href: 'explore/review-orion-2.html',
    questions: [
      { id: 'color', label: 'Color with an accent', help: 'Issue 22.', options: [{ v: 'A', label: 'Neutral surfaces' }, { v: 'B', label: 'Tinted surfaces' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'density', label: 'Size on a computer', options: [{ v: 'A', label: 'Compact with a mouse, opt-in' }, { v: 'B', label: 'Touch size everywhere' }, { v: 'C', label: 'Compact by default on computers' }] },
      { id: 'chip', label: 'Selected chips', help: 'Issue 17.', options: [{ v: 'A', label: 'Accent fill' }, { v: 'B', label: 'Dot slot' }, { v: 'C', label: 'Soft tint' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'panels', label: 'Floating panels instead of sheets', options: [{ v: 'Yes', label: 'Keep it' }, { v: 'No', label: 'Not quite; see notes' }] },
      { id: 'rail', label: 'Side navigation', options: [{ v: 'Yes', label: 'Keep it' }, { v: 'No', label: 'Not quite; see notes' }] },
      { id: 'onglass', label: 'Things on glass', options: [{ v: 'Yes', label: 'Keep it' }, { v: 'No', label: 'Not quite; see notes' }] },
      { id: 'errors', label: 'Error fields', options: [{ v: 'Yes', label: 'Keep it' }, { v: 'No', label: 'Not quite; see notes' }] },
      { id: 'controls', label: 'Checkbox, radio, switch, slider', options: [{ v: 'Yes', label: 'Keep it' }, { v: 'No', label: 'Not quite; see notes' }] },
      { id: 'date', label: 'Date picker', options: [{ v: 'Yes', label: 'Keep it' }, { v: 'No', label: 'Not quite; see notes' }] },
      { id: 'desktop', label: 'Desktop app template', options: [{ v: 'Yes', label: 'Keep it' }, { v: 'No', label: 'Not quite; see notes' }] }
    ]
  },
  {
    id: 'palette', title: 'Palette Review', href: 'explore/review-palette.html',
    questions: [
      { id: 'neutral', label: 'The base grays', options: [{ v: 'A', label: 'Today' }, { v: 'B', label: 'Crisper' }, { v: 'C', label: 'Crisper and cool' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'controls', label: 'Empty checkboxes and radios', options: [{ v: 'Yes', label: 'Keep it' }, { v: 'No', label: 'Too heavy; see notes' }] }
    ]
  }
  ,
  {
    id: 'ideas', title: 'What To Build Next', href: 'explore/ideas.html',
    questions: [
      { id: 'palette', label: 'Command palette', options: [{ v: 'Yes', label: 'Build It' }, { v: 'Later', label: 'Not Yet' }, { v: 'No', label: 'Not For Orion' }] },
      { id: 'panes', label: 'Resizable panes', options: [{ v: 'Yes', label: 'Build It' }, { v: 'Later', label: 'Not Yet' }, { v: 'No', label: 'Not For Orion' }] },
      { id: 'states', label: 'Designed states (empty, loading, error, offline)', options: [{ v: 'Yes', label: 'Build It' }, { v: 'Later', label: 'Not Yet' }, { v: 'No', label: 'Not For Orion' }] },
      { id: 'forms', label: 'Forms that behave', options: [{ v: 'Yes', label: 'Build It' }, { v: 'Later', label: 'Not Yet' }, { v: 'No', label: 'Not For Orion' }] },
      { id: 'rewards', label: 'Small rewards', options: [{ v: 'Yes', label: 'Build It' }, { v: 'Later', label: 'Not Yet' }, { v: 'No', label: 'Not For Orion' }] },
      { id: 'direct', label: 'Direct manipulation (reorder, swipe, multi-select)', options: [{ v: 'Yes', label: 'Build It' }, { v: 'Later', label: 'Not Yet' }, { v: 'No', label: 'Not For Orion' }] },
      { id: 'charts', label: 'Charts', options: [{ v: 'Yes', label: 'Build It' }, { v: 'Later', label: 'Not Yet' }, { v: 'No', label: 'Not For Orion' }] },
      { id: 'templates', label: 'Next app template', options: [{ v: 'A', label: 'Editor' }, { v: 'B', label: 'Calendar' }, { v: 'C', label: 'Kanban Board' }, { v: 'D', label: 'Media Gallery' }, { v: 'E', label: 'Checkout' }, { v: 'F', label: 'Onboarding' }, { v: 'All', label: 'All Six' }, { v: 'None', label: 'None For Now' }] }
    ]
  }
  ,
  {
    id: 'design-review', title: 'Design Review', href: 'explore/design-review.html',
    questions: [
      { id: 'custom', label: 'How far an app may move from stock Orion', options: [{ v: 'A', label: 'Color Only', desc: 'As today: accent, neutral or tinted, density. Every app is clearly the same family.' }, { v: 'B', label: 'Brand Dials', desc: 'Also gray temperature, corner softness, typeface and motion energy, as checked presets. Filled, no shadows and the behaviours stay fixed.' }, { v: 'C', label: 'Everything Open', desc: 'Also outlines, shadows and sharp corners per app. Orion becomes a base kit more than a language.' }] },
      { id: 'shape', label: 'Corners per app', options: [{ v: 'A', label: 'Always Round', desc: 'Pills and today\u2019s radii in every app.' }, { v: 'B', label: 'Soft Range', desc: 'One dial from pills down to about 10, never sharp; still concentric (Pulse and Console above).' }, { v: 'C', label: 'Any Radius', desc: 'Down to crisp 4 to 6 as well (Field Notes above).' }] },
      { id: 'type', label: 'Typeface per app', options: [{ v: 'A', label: 'Inter Always' }, { v: 'B', label: 'App Picks The Display Face', desc: 'Headings and big numbers; text, labels and controls stay Inter.' }, { v: 'C', label: 'App Picks Both', desc: 'A display face and a text face, each with its own tuned spacing.' }] },
      { id: 'tracking', label: 'Letter spacing', options: [{ v: 'A', label: 'Material\u2019s Spacing (Today)' }, { v: 'B', label: 'Tuned For Inter' }] },
      { id: 'hierarchy', label: 'Hierarchy in neutral mode', options: [{ v: 'A', label: 'As Today' }, { v: 'B', label: 'Stronger Type', desc: 'Heavier, tighter headings and numbers.' }, { v: 'C', label: 'Page Tone', desc: 'White cards on a soft gray page, as an option per app.' }, { v: 'D', label: 'Both' }] },
      { id: 'web', label: 'Website kit', options: [{ v: 'Yes', label: 'Build It' }, { v: 'Later', label: 'Not Yet' }, { v: 'No', label: 'Orion Is For Apps' }] },
      { id: 'next', label: 'What comes first', options: [{ v: 'A', label: 'Tidy, Then Brand Dials' }, { v: 'B', label: 'Website Kit' }, { v: 'C', label: 'Rich Inputs And Data' }, { v: 'D', label: 'Desktop Anatomy' }, { v: 'E', label: 'Real Apps First', desc: 'Keep the roadmap as it is.' }] },
      { id: 'dist', label: 'Who Orion is for', options: [{ v: 'A', label: 'Only Me, Through The Skill', desc: 'No package, no typed API. Smaller bundles only where a page needs them.' }, { v: 'B', label: 'Others Too, Later', desc: 'Plan for a package, minified builds and typed API in 2.0.' }] }
    ]
  },
  {
    id: 'calm-dialogs', title: 'Calm Dialogs and Docked Glass', href: 'explore/calm-dialogs.html',
    questions: [
      { id: 'dialogs', label: 'A dialog on a phone', options: [{ v: 'A', label: 'Before' }, { v: 'B', label: 'After (in reach, calmer)' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'panels', label: 'A floating panel on a phone', options: [{ v: 'A', label: 'Before' }, { v: 'B', label: 'After (actions in reach)' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'docked', label: 'Docked glass bars', options: [{ v: 'A', label: 'Before (rim and glow)' }, { v: 'B', label: 'After (one hairline)' }, { v: 'Other', label: 'Describe in notes' }] }
    ]
  },
  {
    id: 'lens-edge', title: 'Lens Edge', href: 'explore/review-lens-edge.html',
    questions: [
      { id: 'overall', label: 'Overall', help: 'Today\u2019s edge, or a clear lens rim around the same glass, with or without a glow.',
        options: [{ v: 'A', label: 'Today' }, { v: 'B', label: 'Lens Rim, No Glow' }, { v: 'C', label: 'Lens Rim, Faint Glow' }, { v: 'D', label: 'Lens Rim, Today\u2019s Glow' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'width', label: 'Rim width', options: [{ v: 'A', label: '1.5px' }, { v: 'B', label: '3px' }, { v: 'C', label: '5px' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'strength', label: 'Rim strength', options: [{ v: 'A', label: 'Subtle' }, { v: 'B', label: 'Medium' }, { v: 'C', label: 'Strong' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'blur', label: 'Rim blur', options: [{ v: 'A', label: 'None' }, { v: 'B', label: 'A Little' }, { v: 'C', label: 'Same As The Body' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'docked', label: 'Docked bars', options: [{ v: 'A', label: 'Hairline (Today)' }, { v: 'B', label: 'Lens Rim On The Content Edge' }, { v: 'Other', label: 'Describe in notes' }] }
    ]
  },
  {
    id: 'lens-edge-2', title: 'Lens Edge 2', href: 'explore/review-lens-edge-2.html',
    questions: [
      { id: 'overall', label: 'Overall', help: 'Today\u2019s edge, or a thin rim in a slightly different tone of the glass, with or without a faint glow.',
        options: [{ v: 'A', label: 'Today' }, { v: 'B', label: 'Thin Rim, No Glow' }, { v: 'C', label: 'Thin Rim, Faint Glow' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'tone', label: 'Rim tone', options: [{ v: 'A', label: 'Lighter' }, { v: 'B', label: 'Darker' }, { v: 'C', label: 'Accent' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'boost', label: 'Color boost', options: [{ v: 'A', label: 'None' }, { v: 'B', label: 'Light' }, { v: 'C', label: 'Medium' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'width', label: 'Rim width', options: [{ v: 'A', label: 'Today\u2019s Width' }, { v: 'B', label: '1.5x' }, { v: 'Other', label: 'Describe in notes' }] }
    ]
  },
  {
    id: 'glass-glow', title: 'Glass Glow', href: 'explore/review-glass-glow.html',
    questions: [
      { id: 'strength', label: 'Glow strength', help: 'Today\u2019s glass and rim; only the glow (the shade on light glass) changes.',
        options: [{ v: 'A', label: 'Today' }, { v: 'B', label: '60%' }, { v: 'C', label: '35%' }, { v: 'D', label: '15%' }, { v: 'E', label: 'None (Rim Only)' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'depth', label: 'Depth on short surfaces', options: [{ v: 'A', label: 'Today\u2019s Fixed Depth' }, { v: 'B', label: 'Scaled To Height' }, { v: 'C', label: 'Thinner Fixed' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'combo', label: 'Combined pick', options: [{ v: 'A', label: 'Softer' }, { v: 'B', label: 'Calm' }, { v: 'C', label: 'Hint' }, { v: 'Other', label: 'Describe in notes' }] }
    ]
  },
  {
    id: 'touch-glass', title: 'Touch Glass', href: 'explore/review-touch-glass.html',
    questions: [
      { id: 'slider', label: 'A slider of our own', help: 'Press and drag each slider; Hold, Show Ends and Play Drag help with screenshots.',
        options: [{ v: 'F', label: 'Slim Glass Bar' }, { v: 'G', label: 'Original, Glass Chip' }, { v: 'H', label: 'Glass in Place' }, { v: 'Today', label: 'Keep Today\u2019s Slider' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'touch', label: 'What you move turns to glass', help: 'Press and drag the switch, button group, range, nav bar and the reorder rows in each phone.',
        options: [{ v: '1', label: 'Glass in Place (recommended)' }, { v: '2', label: 'Glass Only While Moving' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'where', label: 'Where touch glass goes',
        options: [{ v: 'A', label: 'Everything That Moves (recommended)' }, { v: 'B', label: 'Only Things You Drag' }, { v: 'C', label: 'Only the Slider' }, { v: 'D', label: 'Nowhere' }, { v: 'Other', label: 'Describe in notes' }] }
    ]
  },
  {
    id: 'slider-glass', title: 'Slider Glass Thumb', href: 'explore/review-slider-glass.html',
    /* answered 2026-12-11: bar-shaped standard glass on every slider (decision 0093); the page now shows what shipped */
    questions: [
      { id: 'thumb', label: 'The held thumb', help: 'Press and hold (or tap Hold) on each slider. At rest every draft is today\u2019s bar.',
        options: [{ v: 'A', label: 'Clear Lens' }, { v: 'B', label: 'Frosted Pill' }, { v: 'C', label: 'Lens Carries the Value' }, { v: 'D', label: 'Keep the Solid Bar' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'where', label: 'Which sliders', options: [{ v: 'A', label: 'Every Slider' }, { v: 'B', label: 'Only Sliders With Stops' }, { v: 'Other', label: 'Describe in notes' }] }
    ]
  },
  {
    id: 'flat-glass', title: 'Flat Glass Edge', href: 'explore/review-flat-glass.html',
    questions: [
      { id: 'edge', label: 'The edge', help: 'Same glass; only the edge of floating glass changes.',
        options: [{ v: 'A', label: 'Today' }, { v: 'B', label: 'Hairline All Round' }, { v: 'C', label: 'Firmer Line All Round' }, { v: 'D', label: 'Hairline And Today\u2019s Glow' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'line', label: 'Line color', options: [{ v: 'A', label: 'Docked Bar Line' }, { v: 'B', label: 'Tinted From The Accent' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'where', label: 'Where the line goes', options: [{ v: 'A', label: 'Floating Glass Only' }, { v: 'B', label: 'Same Line Everywhere' }, { v: 'Other', label: 'Describe in notes' }] }
    ]
  },
  {
    id: 'glass-clarity', title: 'Glass Clarity', href: 'explore/review-glass-clarity.html',
    questions: [
      { id: 'tint', label: 'Glass clarity', help: 'The glass with the new line (issue 141); only the tint changes. Blur and color boost stay.',
        options: [{ v: 'A', label: 'Today (75%)' }, { v: 'B', label: 'Clearer (65%)' }, { v: 'C', label: 'Clearest (55%)' }, { v: 'Other', label: 'Describe in notes' }] }
    ]
  },
  {
    id: 'stop-glide', title: 'Glide Between Stops', href: 'explore/review-stop-glide.html',
    questions: [
      { id: 'glide', label: 'Glide between stops', help: 'How a slider with stops follows a held finger.',
        options: [{ v: 'A', label: 'Today (35ms)' }, { v: 'B', label: 'Soft Glide' }, { v: 'C', label: 'Springy Glide' }, { v: 'D', label: 'Magnetic' }, { v: 'Other', label: 'Describe in notes' }] }
    ]
  },
  {
    id: 'glass-places', title: 'Glass Places', href: 'explore/review-glass-places.html',
    questions: [
      { id: 'knob', label: 'The switch knob while held', help: 'The switch stays as it is; only the held knob changes.',
        options: [{ v: 'A', label: 'Solid (Today)' }, { v: 'B', label: 'Glass While Held' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'pill', label: 'A New Items or Back to Top pill',
        options: [{ v: 'A', label: 'Solid Tonal Pill (Today)' }, { v: 'B', label: 'Glass Pill' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'pictures', label: 'Labels and controls over pictures', help: 'A caption, a video\u2019s controls and an image counter.',
        options: [{ v: 'A', label: 'Solid Scrim Chips' }, { v: 'B', label: 'Glass Chips' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'selection', label: 'The selection bar',
        options: [{ v: 'A', label: 'Docked Into the Top Bar (Today)' }, { v: 'B', label: 'Floating Glass Bar Near the Bottom' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'index', label: 'The fast-scroll index letter',
        options: [{ v: 'A', label: 'Solid Bubble' }, { v: 'B', label: 'Glass Bubble, Chip Shape' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'readout', label: 'A chart readout while you scrub',
        options: [{ v: 'A', label: 'Solid Readout' }, { v: 'B', label: 'Glass Readout' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'map', label: 'Map overlays',
        options: [{ v: 'A', label: 'Solid' }, { v: 'B', label: 'Glass' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'rule', label: 'Rule You\u2019d Like',
        options: [{ v: 'A', label: 'Floating, Plus Small Things You Hold' }, { v: 'B', label: 'Also Anything Laid Over Pictures or Maps' }, { v: 'C', label: 'Keep It as Today' }, { v: 'Other', label: 'Describe in notes' }] }
    ]
  },
  {
    id: 'feel', title: 'How It Feels', href: 'explore/review-feel.html',
    questions: [
      { id: 'momentum', label: 'Things you drag keep your speed', help: 'A swiped row, a pulled-down panel, a reordered row and the side rail.',
        options: [{ v: 'A', label: 'Today' }, { v: 'B', label: 'Keeps Your Speed' }, { v: 'C', label: 'Keeps Your Speed With a Little Give' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'shapes', label: 'Shapes that change form', help: 'A loading indicator, avatars and an app icon, and a pressed button.',
        options: [{ v: 'A', label: 'Today' }, { v: 'B', label: 'Morph Only in Loading' }, { v: 'C', label: 'Loading Plus Shaped Avatars' }, { v: 'D', label: 'Everywhere, Including Pressed Buttons' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'focus', label: 'A focus ring that travels', help: 'Tab on a computer.',
        options: [{ v: 'A', label: 'Today' }, { v: 'B', label: 'Glides Between Controls' }, { v: 'C', label: 'Glides, and Stretches Along the Way' }, { v: 'Other', label: 'Describe in notes' }] }
    ]
  },
  {
    id: 'app-pieces', title: 'App Pieces', href: 'explore/review-app-pieces.html',
    questions: [
      { id: 'hero', label: 'The lead card', help: 'The one big card that leads a screen.',
        options: [{ v: 'A', label: 'Picture Lead' }, { v: 'B', label: 'Accent Block' }, { v: 'C', label: 'Big Type' }, { v: 'D', label: 'Leave It to Each App' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'heading', label: 'A heading with an action', help: 'A section title with See All or add.',
        options: [{ v: 'A', label: 'Words at the End' }, { v: 'B', label: 'A Round Button at the End' }, { v: 'C', label: 'The Whole Heading Taps' }, { v: 'D', label: 'Leave It to Each App' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'stats', label: 'Number tiles', help: 'A few numbers with labels, side by side.',
        options: [{ v: 'A', label: 'Three Tiles' }, { v: 'B', label: 'One Pane, Many Numbers' }, { v: 'C', label: 'A Lead Tile and Two' }, { v: 'D', label: 'Leave It to Each App' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'days', label: 'A week of days', help: 'Seven days in a row, today and busy days marked.',
        options: [{ v: 'A', label: 'Pills With a Dot' }, { v: 'B', label: 'A Connected Week' }, { v: 'C', label: 'Tall Cells With a Count' }, { v: 'D', label: 'Leave It to Each App' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'steps', label: 'One step at a time', help: 'Big text, Back and Next, progress, an optional timer.',
        options: [{ v: 'A', label: 'The Step Is the Screen' }, { v: 'B', label: 'A Big Step Card' }, { v: 'C', label: 'All Steps, This One Open' }, { v: 'D', label: 'Leave It to Each App' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'photo', label: 'A picture with a fallback', help: 'What shows when the picture is missing or fails.',
        options: [{ v: 'A', label: 'A Quiet Tile' }, { v: 'B', label: 'A Drawn Plate' }, { v: 'C', label: 'The First Letter' }, { v: 'D', label: 'Leave It to Each App' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'strict', label: 'How strictly apps follow Orion', help: 'Whether an app may make pieces of its own.',
        options: [{ v: 'A', label: 'Orion for Everything It Has, Signature Pieces From Its Rules' }, { v: 'B', label: 'Orion Only as a Starting Kit' }, { v: 'C', label: 'Everything From Orion, No Custom Pieces' }, { v: 'Other', label: 'Describe in notes' }] }
    ]
  },
  {
    id: 'copy-motion', title: 'Copy Motion', href: 'explore/review-copy-motion.html',
    questions: [
      { id: 'icon', label: 'The copy icon turning into the check', help: 'Tap the copy buttons in each card.',
        options: [{ v: 'A', label: 'Shrink and Pop' }, { v: 'B', label: 'Turn Over' }, { v: 'C', label: 'A Round Fill Behind the Check' }, { v: 'D', label: 'Today’s Cross-Fade' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'flash', label: 'What the copy box does when you click it', help: 'Click each box several times.',
        options: [{ v: 'A', label: 'No Flash, Just the Icon' }, { v: 'B', label: 'A Soft, Slow Layer' }, { v: 'C', label: 'The Box Dips' }, { v: 'D', label: 'Today’s Brighter Flash' }, { v: 'Other', label: 'Describe in notes' }] }
    ]
  },
  {
    id: 'focus-fill-2', title: 'Focus That Fills In, Round 2', href: 'explore/review-focus-fill.html',
    questions: [
      { id: 'fill2', label: 'How the focus ring appears on the next control', help: 'Tab or arrow through the controls, or tap Step Focus.',
        options: [{ v: 'A', label: 'Dim Ring, Fills From the Near Point' }, { v: 'B', label: 'Trace From the Near Point' }, { v: 'C', label: 'Shimmer From the Near Point' }, { v: 'D', label: 'Dim Ring, Then Brightens' }, { v: 'Other', label: 'Describe in notes' }] }
    ]
  },
  {
    id: 'glass-numbers', title: 'Small Glass and Numbers', href: 'explore/review-glass-numbers.html',
    questions: [
      { id: 'small', label: 'One family of small glass pieces', help: 'The slider chip, letter bubble, New Items pill, chart readout and tooltip.',
        options: [{ v: 'A', label: 'Today' }, { v: 'B', label: 'One Shape, Three Sizes' }, { v: 'C', label: 'One Shape, One Size' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'numbers', label: 'Numbers as a feature', help: 'A stats row, a column of amounts and a big total that updates.',
        options: [{ v: 'A', label: 'Today' }, { v: 'B', label: 'Hero Figures' }, { v: 'C', label: 'Hero Figures With a Change Mark' }, { v: 'Other', label: 'Describe in notes' }] }
    ]
  },
  {
    id: 'dialogs-motion', title: 'Dialogs and Motion', href: 'explore/review-dialogs-motion.html',
    answersIntro: 'Pick one option per question. Question 3 is saved here as your notes. Answers save in this browser as you go, together with your answers from the other demos. Copy them here or from the hub, then paste them to Claude.',
    questions: [
      { id: 'where', label: 'Where a question appears', help: 'Tapping Delete on a bill, on a phone and in a wide window.',
        options: [{ v: 'Today', label: 'Today' }, { v: 'A', label: 'Anchored' }, { v: 'B', label: 'Bottom Card Everywhere' }, { v: 'C', label: 'In Place First' }, { v: 'D', label: 'Grows From Its Source' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'motion', label: 'One motion style for everything', help: 'A menu, a dialog, a snackbar, a tab switch and a FAB opening into a panel.',
        options: [{ v: 'Today', label: 'Today' }, { v: '1', label: 'One Spring, From the Source' }, { v: '2', label: 'One Spring, No Scaling' }, { v: '3', label: 'Liquid Everywhere' }, { v: 'Other', label: 'Describe in notes' }] }
    ]
  },
  {
    id: 'color-fit', title: 'Color From a Picture, and Fit to the Box', href: 'explore/review-color-fit.html',
    questions: [
      { id: 'color', label: 'Color from a picture', help: 'Where an app\u2019s accent comes from.',
        options: [{ v: 'A', label: 'Three Suggestions to Pick From' }, { v: 'B', label: 'Today (Type or Pick an Accent)' }, { v: 'C', label: 'The Most Colorful Color in the Picture' }, { v: 'D', label: 'The Picture\u2019s Main Color' }, { v: 'Other', label: 'Describe in Notes' }] },
      { id: 'fit', label: 'Fit to the box, not the window', help: 'How a piece lays itself out.',
        options: [{ v: 'A', label: 'Each Piece Fits Its Own Box' }, { v: 'B', label: 'Today (Follows the Window)' }, { v: 'C', label: 'As A, With Panes You Can Resize' }, { v: 'Other', label: 'Describe in Notes' }] }
    ]
  },
  {
    id: 'nav-selection', title: 'Tabs and Navigation: How Selected Looks', href: 'explore/review-nav-selection.html',
    questions: [
      { id: 'tabs', label: 'Tabs: how the selected tab looks', help: 'The pill is close to the bar behind it; the label is only bolder.',
        options: [{ v: 'A', label: 'A Stronger Neutral Indicator' }, { v: 'B', label: 'Today' }, { v: 'C', label: 'The Inverted Pill' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'nav', label: 'Navigation bar and rail: how the selected destination looks', help: 'The same highlight on a phone bar and a desktop rail.',
        options: [{ v: 'A', label: 'A Stronger Accent Highlight' }, { v: 'B', label: 'Today' }, { v: 'C', label: 'The Inverted Neutral Pill' }, { v: 'Other', label: 'Describe in notes' }] }
    ]
  },
  {
    id: 'selection', title: 'One Selection Language', href: 'explore/review-selection.html',
    questions: [
      { id: 'family', label: 'The family: what selected looks like everywhere', help: 'Chips, button groups, tabs, the navigation, rows and switches together.',
        options: [{ v: 'A', label: 'Accent for Where You Are, Neutral for What You Pick' }, { v: 'B', label: 'Accent for Where You Are, Inverse for Everything Else' }, { v: 'C', label: 'One Accent Family' }, { v: 'D', label: 'Today' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'rows', label: 'Rows: lists, the tree, menus and tables', help: 'How a selected or checked row reads.',
        options: [{ v: 'A', label: 'The Tabs\u2019 Strong Neutral' }, { v: 'B', label: 'Inverted, Like a Chip' }, { v: 'C', label: 'A Quiet Fill and a Dot' }, { v: 'D', label: 'Today\u2019s Soft Accent Tint' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'motion', label: 'Selection motion', help: 'One sliding fill, or rows that fill in place.',
        options: [{ v: 'A', label: 'Strips Slide, Rows Fill in Place' }, { v: 'B', label: 'One Sliding Fill, Rows Too' }, { v: 'Other', label: 'Describe in notes' }] }
    ]
  },
  {
    id: 'mono-selection', title: 'Selection in Mono, Toggles and the Pick on Glass', href: 'explore/review-mono-selection.html',
    questions: [
      { id: 'mono', label: 'Mono: where you are and what you pick', help: 'With no accent, the navigation, the filled button and every pick are near-black.',
        options: [{ v: 'A', label: 'A Mid Gray for Where You Are' }, { v: 'B', label: 'Picks One Step Lighter' }, { v: 'C', label: 'The Tabs\u2019 Strong Neutral for Where You Are' }, { v: 'D', label: 'Today' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'toggle', label: 'Standalone toggles', help: 'A pressed tonal toggle on its own: the inverted pill or a quieter fill.',
        options: [{ v: 'A', label: 'Every Pressed Toggle Inverts' }, { v: 'B', label: 'A Quieter Pressed Toggle' }, { v: 'C', label: 'Today' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'glass', label: 'The pick on glass', help: 'How a picked row in a glass menu looks (decision 0125).',
        options: [{ v: 'A', label: 'Keep 0125: the Solid Inverted Row' }, { v: 'B', label: 'A Lighter Solid Neutral and a Check' }, { v: 'C', label: 'The Strong Neutral, Solid, With a Check' }, { v: 'D', label: 'A Check Mark Only' }, { v: 'Other', label: 'Describe in notes' }] }
    ]
  },
  {
    id: 'native-chrome', title: 'The Scrollbar and the Text Selection', href: 'explore/native-chrome.html',
    questions: [
      { id: 'scrollbar', label: 'Scrollbar behaviour', help: 'How a scrollbar looks and behaves on a computer (an iPhone keeps its own).',
        options: [{ v: 'A', label: 'A Thin Pill Where You Point or Scroll' }, { v: 'B', label: 'Always Visible, Quiet' }, { v: 'C', label: 'The System Scrollbar, Tinted' }, { v: 'Other', label: 'Describe in notes' }] },
      { id: 'selection', label: 'Text selection color', help: 'The highlight behind words you select.',
        options: [{ v: 'A', label: 'The Accent\u2019s Selection Tone' }, { v: 'B', label: 'Strong Neutral' }, { v: 'C', label: 'The System\u2019s' }, { v: 'Other', label: 'Describe in notes' }] }
    ]
  },
  {
    id: 'content-first', title: 'Words First', href: 'explore/feel-content-first.html',
    answersIntro: 'One question. Copy your answer here and paste it to Claude.',
    questions: [
      { id: 'feel', label: 'Does After feel right?', help: 'Or do you want some of the old overlap back? If only one part feels abrupt, say which in the notes.',
        options: [{ v: 'A', label: 'After: Words at Once' }, { v: 'B', label: 'Before: Some of the Overlap Back' }] }
    ]
  },
  {
    id: 'look', title: 'Orion 3.0: The Look', href: 'explore/review-look.html',
    answersIntro: 'Pick one option per question. Your answers save in this browser as you go. Copy them here and paste them to Claude.',
    questions: [
      { id: 'page', label: 'The page', help: 'What cards and lists sit on in an app.',
        options: [{ v: 'A', label: 'White on a Soft Page' }, { v: 'B', label: 'Gray on White, as Today' }] },
      { id: 'nav', label: 'Your accent in the navigation', help: 'The place you are in, and the action above it on a computer.',
        options: [{ v: 'A', label: 'The Vivid Accent' }, { v: 'B', label: 'The Quiet Accent, as Today' }, { v: 'C', label: 'Your Exact Color' }] },
      { id: 'fab', label: 'The phone\u2019s main button', help: 'New Note, over the list.',
        options: [{ v: 'A', label: 'Solid' }, { v: 'B', label: 'See-Through Glass, as Today' }] },
      { id: 'rows', label: 'The open row and picked rows', help: 'The row open beside its details, and several picked at once.',
        options: [{ v: 'A', label: 'Inverted When Open' }, { v: 'B', label: 'A Soft Accent Tone' }, { v: 'C', label: 'Mid Gray, as Today' }] },
      { id: 'icons', label: 'Icons', help: 'Lines, or two-tone filled.',
        options: [{ v: 'A', label: 'One Voice' }, { v: 'B', label: 'Filled, Mixed, as Today' }] },
      { id: 'checks', label: 'Empty checkboxes and radios', help: 'What a choice you have not made looks like.',
        options: [{ v: 'A', label: 'A Thin Ring' }, { v: 'B', label: 'A Pale Patch' }, { v: 'C', label: 'Solid Gray, as Today' }] },
      { id: 'window', label: 'Desktop windows', help: 'How the content meets the bars around it.',
        options: [{ v: 'A', label: 'A Sheet in a Frame' }, { v: 'B', label: 'Square to the Edge, as Today' }] }
    ]
  },
  {
    id: 'sites-3', title: 'Sites That Can Be Anything', href: 'explore/sites-3.html',
    answersIntro: 'Pick one option per question. Your answers save in this browser as you go. Copy them here and paste them to Claude.',
    questions: [
      { id: 'open', label: 'How a site opens', help: 'The first screen a new site starts from.',
        options: [{ v: 'A', label: 'One Picture, Edge to Edge' }, { v: 'B', label: 'Giant Words' }, { v: 'C', label: 'Words, Then a Framed Picture, as Today' }] },
      { id: 'edge', label: 'What may touch the edge of the screen', help: 'Big pictures and blocks of color, further down the page.',
        options: [{ v: 'A', label: 'Edge to Edge' }, { v: 'B', label: 'Layered' }, { v: 'C', label: 'Rounded Frames, as Today' }] },
      { id: 'follow', label: 'What moves as you scroll', help: 'You always scroll at your own speed.',
        options: [{ v: 'A', label: 'The Picture Holds' }, { v: 'B', label: 'Things Arrive' }, { v: 'C', label: 'Still, as Today' }] },
      { id: 'change', label: 'From page to page', help: 'What happens when you tap a link.',
        options: [{ v: 'A', label: 'A Soft Change' }, { v: 'B', label: 'The Picture Comes Along' }, { v: 'C', label: 'A Plain Load, as Today' }] },
      { id: 'reach', label: 'How far a brand may go', help: 'Typeface, color, corners and page.',
        options: [{ v: 'A', label: 'A Whole Character' }, { v: 'B', label: 'Its Own Typeface and Color' }, { v: 'C', label: 'One Color on Orion, as Today' }] }
    ]
  },
  {
    id: 'motion-3', title: 'How Things Close', href: 'explore/motion-3.html',
    answersIntro: 'Pick one option per question. Your answers save in this browser as you go. Copy them here and paste them to Claude.',
    questions: [
      { id: 'menu', label: 'How a menu closes', help: 'Pickers, tips and messages close the same way.',
        options: [{ v: 'A', label: 'Slips Back as One' }, { v: 'B', label: 'Folds Up Into Its Button' }, { v: 'C', label: 'Words First, Then the Glass, as Today' }] },
      { id: 'panel', label: 'How a panel closes', help: 'From the bottom of a phone, or the side of a computer.',
        options: [{ v: 'A', label: 'Sinks and Fades as One' }, { v: 'B', label: 'Slides Out Past the Edge' }, { v: 'C', label: 'Words First, Then the Glass, as Today' }] },
      { id: 'ask', label: 'How a question closes, back to its button', help: 'Which one tells you best where you are again?',
        options: [{ v: 'A', label: 'Sinks, and the Button Lights Up' }, { v: 'B', label: 'Steps Toward the Button' }, { v: 'C', label: 'Words First, Then the Glass, as Today' }] },
      { id: 'bar', label: 'How the bar for picked rows goes', help: 'When you let go of the last picked row.',
        options: [{ v: 'A', label: 'Sinks and Fades as One' }, { v: 'B', label: 'Slides Out Past the Edge' }, { v: 'C', label: 'Gone at Once, as Today' }] }
    ]
  }
];
