// ==UserScript==
// @name         Topcoder Solved Highlighter
// @version      1.0.0
// @description  Hide unsolved topic tags and highlight solved problems
// @match        https://archive.topcoder.com/*
// @run-at       document-start
// @grant        GM_xmlhttpRequest
// @grant        GM_addStyle
// @connect      api.github.com
// ==/UserScript==

GM_addStyle(`
    .topic-tags span { display: none !important; }
    .topic-tags.solved span { display: inline !important; }

    .problem-card.solved { background: green !important; }
    .problem-card.skipped { background: gray !important; }
`);

(async () => {
  const SKIPPED_PROBLEM_NAMES = new Set(["CircuitWire"]);

  const PROBLEM_URL_TO_NAME = new Map([
    ["/SRM/ProblemStatement/pm/1680/index.html", "Dominoes2"],
  ]);

  const { tree } = await new Promise((resolve) =>
    GM_xmlhttpRequest({
      method: "GET",
      url: "https://api.github.com/repos/charles-wangkai/topcoder/git/trees/main?recursive=1",
      headers: { "Cache-Control": "no-cache" },
      onload: (r) => resolve(JSON.parse(r.responseText)),
    }),
  );

  const prefix = "lib/src/main/java/";
  const files = new Set(
    tree
      .filter((f) => f.type === "blob" && f.path.startsWith(prefix))
      .map((f) => f.path.slice(prefix.length)),
  );

  const update = () => {
    document.querySelectorAll(".problem-card").forEach((card) => {
      const name =
        PROBLEM_URL_TO_NAME.get(card.getAttribute("href")) ??
        card.querySelector(".problem-summary h2")?.textContent.trim();

      if (SKIPPED_PROBLEM_NAMES.has(name)) {
        card.classList.add("skipped");
      } else if (files.has(`${name}.java`)) {
        card.querySelector(".topic-tags")?.classList.add("solved");
        card.classList.add("solved");
      }
    });

    document.querySelectorAll(".crumb").forEach((crumb) => {
      const name = crumb.querySelector("span:last-child")?.textContent.trim();
      if (files.has(`${name}.java`)) {
        document.querySelector(".topic-tags")?.classList.add("solved");
      }
    });
  };

  new MutationObserver(update).observe(document, {
    childList: true,
    subtree: true,
  });

  update();
})();
