const a = document.createElement("a");
a.href = "https://github.com/dretful/l12plus#readme";
a.textContent = "L12plus docs ↗";
a.target = "_blank";
a.rel = "noopener";
a.style.cssText =
  "position:fixed;bottom:10px;right:14px;z-index:9999;" +
  "font:12px sans-serif;color:#03a9f4;text-decoration:none;";
document.body.appendChild(a);
