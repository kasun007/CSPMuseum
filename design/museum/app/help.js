// "How to visit": a plain-language guide inside the museum, for visitors who are not used to 3D or games.
// Opened with the Help button (and shown once, on a first visit). Phones and tablets get touch instructions.
// English only for now: there is no Sinhala for it in museum-content.json yet, and the project does not
// machine-translate; in Sinhala the guide stays in English until CSP supplies a translation.
export function helpSections(touch) {
  return [
    {
      title: 'Walking around',
      items: touch ? [
        'Put your thumb on the round pad at the bottom left and push it the way you want to walk (pull it down to turn round).',
        'Slide a finger anywhere else on the screen to look around.',
        'Tap a spot on the floor and you will walk there by yourself.',
        'Outside, tap the museum building (the doors or the front) to walk up to it and go in.',
      ] : [
        'Use the arrow keys, or W A S D, to walk. S or ↓ turns you round to walk the other way. Hold Shift to walk faster.',
        'Click and drag with the mouse to look around.',
        'Click a spot on the floor and you will walk there by yourself.',
        'Outside, click the museum building (the doors or the front) to walk up to it and go in.',
      ],
    },
    {
      title: 'Exhibits',
      items: [
        `The small glowing dots mark the exhibits: portraits of philosophers and their books. ${touch ? 'Tap' : 'Click'} a dot (or the picture itself) to walk up to it and read about it.`,
        `In the library, the six books of the Colombo School of Philosophy stand on the reading tables, each with a sign above it (a book icon, or "Open book" when you are close). ${touch ? 'Tap' : 'Click'} the sign or the book: you walk up to it, see it close up, and get its card with a link to read more on csp.lk.`,
        `Close a card with the ✕ button${touch ? '' : ' or the Esc key'}.`,
      ],
    },
    {
      title: 'Let the museum guide you',
      items: [
        'Press "Guided tour" and you will be taken from room to room, with a short spoken introduction at each stop.',
        'Use "Next" to move on, "Pause" to stop for a while, and "Exit tour" to explore on your own again.',
      ],
    },
    {
      title: 'Finding your way',
      items: [
        'Press "Go to" to jump to any room: the entrance, the rotunda, the seven halls or the library.',
        touch ? 'Each hall shows its name and period as you enter it.' : 'The map at the bottom right shows where you are (the white arrow) and the name of every room. Click a room on the map to go there.',
        'The museum runs from the entrance, through the round rotunda, to seven halls in order of time — from ancient philosophy to today. The library opens off the rotunda.',
      ],
    },
    {
      title: 'The buttons at the top',
      items: [
        '"Eye view" shows the museum through your own eyes; "Visitor view" shows the person walking in front of you.',
        '"Contemporary" and "Futuristic" switch between the two designs of the building.',
        'In the Contemporary design, "Morning", "Sunset" and "Night" change the time of day.',
        'The language button switches between English and සිංහල.',
        '"Sound" turns the birds, the breeze and the footsteps on or off.',
        '"Shadows: soft / simple": choose "simple" if the museum feels slow on your computer.',
        ...(touch ? ['On a phone, the "⋯" button shows the rest of these buttons.'] : []),
      ],
    },
    {
      title: 'Good to know',
      items: [
        `When the museum opens, it shows the CSP logo over the doors, then your visitor runs inside. ${touch ? 'Tap the screen' : 'Press any key or click'} to skip this.`,
        'Each room downloads when you walk towards it. If you see "Loading…" at the bottom, wait a moment and the next room will appear.',
        'Portraits marked as stand-ins are placeholders until licensed portraits are added.',
        'Press "Help" at any time to see this guide again.',
      ],
    },
  ];
}
