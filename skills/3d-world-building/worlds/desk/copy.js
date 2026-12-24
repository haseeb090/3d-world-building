// The words of each page, keyed like its journey's beats. Placeholder copy that says what the
// example shows: replace every word with the subject's own, from the brief.
export const HOME_COPY = {
  hero: {
    title: "An evening at the desk",
    lede: "A still life you can walk into. The browser draws all of it, at ten times its size, and the pen writes as you scroll.",
    action: ["Come to the window", "/about"],
  },
  glass: ["Look through the glasses", "Each lens bends the lines that lie under it. Behind them are a cup with its steam and four old books, and the view comes to rest on one thing after another, as an eye does."],
  writing: ["Written as you scroll", "The pen moves only when you do. The ink goes down wet, shines, and dries to matt behind the nib."],
  page: ["The page, on the desk", "This page is open on the laptop. Its screen shows this view and these words, as they are now."],
}

export const ABOUT_COPY = {
  intro: {
    title: "Rain at the window",
    lede: "Drops gather on the glass, hang, and run. Each one holds the lights of the town upside down.",
  },
  more: ["One lamp", "Its shade is green glass laid over white, so it glows above and throws clean light below. It lights almost everything on the desk.", ["Back to the desk", "/"]],
}

// What an address that is not there says (app/not-found.js).
export const LOST_COPY = {
  title: "A blank page",
  lede: "Nothing has been written at this address.",
  action: ["Back to the desk", "/"],
}
