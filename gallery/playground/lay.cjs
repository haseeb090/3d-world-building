// Makes the can's product site into the playground: its ride and its pages out, this folder's site
// laid over it. gallery/build.cjs does it for the gallery.
const fs = require("fs")
const path = require("path")

module.exports = function layPlayground(site) {
  // about.js and the routes stand in the can's own set, which the playground's world file replaces.
  for (const part of ["app/(journey)", "app/site.css", "components/journey/journeys/about.js", "components/journey/routes", "public/posters"]) {
    fs.rmSync(path.join(site, part), { recursive: true, force: true })
  }
  fs.cpSync(path.join(__dirname, "site"), site, { recursive: true })
}
