// The address to open on a phone on the same network as this machine, for the device check
// (kits/devices, references/devices.md). It prints one address for each of this machine's
// network connections; the phone takes the one on its own network (most often 192.168.x.x).
//
//   node <skill>/scripts/lan.cjs [port] [route]          default port 3000, home page
//
// The site must be served to the network, not only to this machine: `next start` and `next dev`
// are by default; `next start -H 0.0.0.0` says so outright. A firewall may ask, the first time,
// whether to let the server be reached: on a private network, yes. Nothing is sent anywhere: this
// only reads this machine's own addresses.
const os = require("os")

const [port = "3000", route = ""] = process.argv.slice(2)
if (!/^\d+$/.test(port)) {
  console.error("usage: node lan.cjs [port] [route]")
  process.exit(1)
}
const path = "/" + route.replace(/^\/+/, "")
const all = Object.entries(os.networkInterfaces())
  .flatMap(([name, addresses]) => (addresses || []).map((address) => ({ name, ...address })))
  .filter((address) => address.family === "IPv4" && !address.internal && !address.address.startsWith("169.254."))
// A virtual machine's or container's own network is no phone's: listed only when there is no other.
const virtual = /vEthernet|WSL|Hyper-V|VirtualBox|VMware|docker|^veth|^br-|^utun|^awdl|^llw/i
const found = all.some((address) => !virtual.test(address.name)) ? all.filter((address) => !virtual.test(address.name)) : all
if (!found.length) {
  console.error("This machine has no network address a phone could reach: is it on Wi-Fi or a cable?")
  process.exit(1)
}
console.log("Open on the phone, on the same network as this machine:\n")
for (const { name, address } of found) console.log(`  http://${address}:${port}${path}?devicecheck    (${name})`)
console.log("\nThe page rides itself and shows its report on the phone. Copy the line it gives and send it back.")
console.log("It is plain http, so the phone's browser may say the page is not secure: that is expected on a home network.")
