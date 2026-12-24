// The words of each page, keyed like its journey's beats. They are the words of a made-up secrets
// manager (Tarnhold), written as its own page would be: replace every one with the owner's.
//
// The title is two halves, one each side of the wheel. Each beat has a heading and its words in two
// columns; the last thing in a beat may be a link.
export const HOME_COPY = {
  hero: {
    title: ["Shut by", "default"],
    words: ["Tarnhold keeps the keys, tokens and passwords your software runs on.", "Whatever you put in it starts out locked, and stays locked until someone you have named asks for it."],
    action: ["Open the door", "#journey-bolts"],
  },
  bolts: ["One turn, every bolt", "Asking for a secret turns the wheel. Each rule you have set draws back in order: who is asking, from where, and for how long.", "If one rule holds, the door does not move."],
  open: ["Then it opens", "The secret goes to whoever asked, for as long as you said, and to nobody standing near them.", "Everything else stays where it was."],
  box: ["A box for each secret", "A database password, a signing key, a token for one script. Every one has a box of its own, with its own short list of people who may open it.", ["See the works from behind", "/about"]],
}

export const ABOUT_COPY = {
  intro: {
    title: "The works, from behind",
    words: ["The same door, seen from inside. The back is glass, so that what holds it shut can be looked at.", "Turn the wheel and the great ring turns with it, and all twenty-four rods come in together."],
  },
  more: ["It keeps its own time", "Three clocks, each able to open the door alone if the other two should stop. Tarnhold is made up for this example; the clocks, the ring and the rods are drawn in code, a tooth at a time.", ["Back to the door", "/"]],
}

// What an address that is not there says (app/not-found.js).
export const LOST_COPY = {
  title: "No box by that name",
  lede: "There is no page at this address, locked or open.",
  action: ["Back to the door", "/"],
}
