const http = require("http"), fs = require("fs"), path = require("path");
const html = fs.readFileSync(path.join(__dirname, "index.html"));
http.createServer((req, res) => {
  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache", "X-Content-Type-Options": "nosniff" });
  res.end(html);
}).listen(process.env.PORT || 3000);
