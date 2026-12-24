// The words of each page, keyed like its journey's beats. Placeholder copy that says what the
// example shows: replace every word with the subject's own, from the brief.
export const HOME_COPY = {
  hero: {
    title: "The Picture Palace",
    lede: "A wet evening, a lit marquee, and the doors are open.",
    action: ["See the projection room", "/about"],
  },
  marquee: ["Come in out of the rain", "The front of a house makes a promise. Let yours say what is on tonight, when it begins, and that there is still a seat."],
  auditorium: ["Sit where you like", "Sixteen rows of velvet, a gilded arch, and lamps hidden in every fold of the ceiling."],
  screen: ["The picture has begun", "All the page before this has led people to their seats. What they came to see goes here, and beside it the way to book.", ["Go up to the projection room", "/about"]],
}

export const ABOUT_COPY = {
  intro: {
    title: "The projection room",
    lede: "Up a narrow stair at the back of the house, one machine makes the whole evening.",
  },
  more: ["Down the beam", "A second page can show the work behind the front: the people, the craft, the tools.", ["Back to the street", "/"]],
}

// What an address that is not there says (app/not-found.js).
export const LOST_COPY = {
  title: "No picture showing",
  lede: "There is no page at this address. The film is on downstairs.",
  action: ["Back to your seat", "/"],
}
