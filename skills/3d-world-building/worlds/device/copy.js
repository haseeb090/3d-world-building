// The words of each page, keyed like its journey's beats. They are the words of a made-up app
// (Neap, a tide app), written as its own page would be: replace every one with the owner's, from
// the brief.
export const SCREENS = [["tide", "Tide"], ["weather", "Weather"], ["shore", "Shore"]]

export const HOME_COPY = {
  hero: {
    kicker: "Neap, a tide app",
    title: "Know the tide before you leave the house",
    lede: "High and low water for your stretch of coast, the weather over it, and the dry way down to the shore.",
    action: ["See the three screens", "#journey-screens"],
  },
  screens: ["Tide, weather, shore", "Three screens, a swipe apart: today's tide and tomorrow's, the wind and the swell, and a map of the cove with the way round at low water. Pick one."],
  layers: ["It tells you when it turns", "A notice lifts over whatever you are doing when the tide turns, and the three places you go are always under your thumb."],
  wide: ["The same on a desk", "Open Neap on a laptop and the three screens sit side by side: a week of mornings planned at a glance."],
  yours: ["On your phone by the weekend", "Neap is a made-up app, drawn for this example. Drag the phone to turn it, then see how its screens fit every device.", ["How it fits every screen", "/about"]],
}

export const ABOUT_COPY = {
  intro: {
    title: "One app, three sizes",
    lede: "A phone, a tablet and a laptop, each with the screen that was made for it.",
  },
  set: ["Phone, tablet, laptop", "The phone takes the tall layout, the tablet a squarer one, the laptop the wide one. Each is laid on its screen at its own shape, so nothing is pulled out of true."],
  shape: ["When a screen does not fit", "Open the phone's layout on the tablet and it is not stretched to fill it. It stands whole in the middle of the screen, on a dark ground of its own.", ["Back to the phone", "/"]],
}
