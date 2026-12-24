// The words of each page, keyed like its journey's beats.
export const HOME_COPY = {
  hero: {
    title: ["First light", "on the line"],
    lede: "An example site: a steel works before the shift, with the low sun coming through its roof.",
    action: ["See the panels", "/about"],
  },
  line: [["The hall", "wakes"], "Its lamps come on bay by bay, and the robots start to weld in time with each other."],
  machines: [["Close to", "the arc"], "Cast arms, hoses, a torch and its wire, near enough to walk round."],
  dock: [["Into the", "morning"], "The dock door is up and the first panel stands in the sun."],
}

export const ABOUT_COPY = {
  intro: { title: ["Pressed", "to shape"], lede: "Every door stands between two robots, and both of them weld it at once." },
  more: [["Racked", "in rows"], "Doors and wings in polished steel, each giving back the light of the hall.", ["Back to the start", "/"]],
}

// What an address that is not there says (app/not-found.js).
export const LOST_COPY = {
  title: ["Off", "the line"],
  lede: "There is no page at this address.",
  action: ["Back to the line", "/"],
}
