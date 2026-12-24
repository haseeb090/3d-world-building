import JourneyShell from "@/components/journey/JourneyShell"
import "../site.css"

// Every page of the site is a ride through one drawn world. The shell keeps that one scene
// running from page to page; each page hands it its own journey.
export default function JourneyLayout({ children }) {
  return <JourneyShell>{children}</JourneyShell>
}
