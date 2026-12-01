import dns from "node:dns";

dns.setServers(["8.8.8.8", "8.8.4.4"]);

void (async () => {
	await import("./server.js");
})();