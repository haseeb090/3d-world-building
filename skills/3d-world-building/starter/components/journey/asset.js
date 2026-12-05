// A file of the site's own in public/, named by its path from the site's root
// ("/film/home/0001.webp"). A site served under a sub-path (next.config.mjs `basePath`: a project
// page such as example.com/name) finds it there. Any other address is left as it is.
export const asset = (path) => (typeof path === "string" && path.startsWith("/") && !path.startsWith("//") ? (process.env.NEXT_PUBLIC_BASE_PATH || "") + path : path)
