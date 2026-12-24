// The words of each page, keyed like its journey's beats, as few and as small as the labels in a museum.
// They say what the example shows: replace every one with the subject's own, from the brief.
export const HOME_COPY = {
  // The title is set on the wall of the hall itself (world.js ASSETS); the page's own shows where there is no scene.
  hero: {
    title: "Come closer",
    lede: "A museum by daylight: five paintings, three sculptures and one room of coloured light.",
    action: ["To the dark room", "/about"],
  },
  closer: ["This is paint", "Tide, from a hand\u2019s width away. One low light crosses it as you scroll, and every ridge throws its shadow."],
  forms: ["Worn gold", "The bronze is dark where it is left alone and gold where hands would find it. The stone is rough only at its foot. Above them three blades turn on one wire."],
  door: ["The last door", "Behind it there is no daylight and only one work: a field of coloured light, almost as wide as the room. The next page is that room.", ["Go in", "/about"]],
}

export const ABOUT_COPY = {
  intro: {
    title: "One colour at a time",
    lede: "The light goes from red to blue and back in about two minutes, and the walls and the floor go with it. There is a bench.",
  },
  more: ["Look again", "Salt hangs in the room you came through, and by day it is almost all one white. Rest on it here, and one low lamp comes on.", ["Back to the hall", "/"]],
}

// The painting the second page shows again as a picture of its own, and what lies under it.
export const PICTURE = {
  src: "/works/salt-day.webp",
  under: "/works/salt-raked.webp",
  width: 1040,
  height: 1040,
  alt: "Salt: broad strokes of chalk and ash laid down and across one another, and one thin line of ultramarine over them",
  underAlt: "The same painting in the dark, with one lamp low beside it: every stroke stands out by its shadow",
}

// What an address that is not there says (app/not-found.js).
export const LOST_COPY = {
  title: "No such room",
  lede: "There is no page at this address. The hall is through the door.",
  action: ["Back to the hall", "/", "text-link"],
}
