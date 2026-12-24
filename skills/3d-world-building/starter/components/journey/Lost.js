"use client"

import dynamic from "next/dynamic"

// The framework sends what app/not-found.js shows along with every page of the site. So the page for an
// address that is not there is fetched only where it is shown.
export default dynamic(() => import("./routes/LostRoute"))
