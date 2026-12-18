// ==UserScript==
// @name         Topcoder Parser
// @version      1.0.0
// @description  Parse Topcoder problem
// @match        https://archive.topcoder.com/SRM/ProblemStatement/pm/*
// @run-at       document-start
// ==/UserScript==

const findMethodSignature = () => {
  const label = [...document.querySelectorAll("dl dt")].find((dt) =>
    dt.textContent.trim().toLowerCase().includes("method signature"),
  );
  if (!label) return null;

  const value = label.nextElementSibling;
  return value?.querySelector("span")?.textContent.trim();
};

const parseMethodSignature = (signature) => {
  const match = signature?.match(
    /^([^\s]+)\s+[A-Za-z_$][\w$]*\s*\(([^)]*)\)\s*$/,
  );
  if (!match) return null;

  const parameters = match[2].trim()
    ? match[2].split(",").map((parameter) => {
        const match = parameter.match(/^(.*\S)\s+[A-Za-z_$][\w$]*\s*$/);
        return { type: match?.[1].trim() ?? parameter.trim() };
      })
    : [];

  return { returnType: match[1], parameters };
};

const formatByType = (value, type) => {
  return type.includes("[") ? `new ${type}${value}` : value;
};

const findExamplesList = (heading) => {
  let element = heading.nextElementSibling;
  while (element) {
    if (element.tagName === "OL") return element;
    element = element.nextElementSibling;
  }
  return null;
};

const addDefinitionCopyButton = () => {
  const definitionHeading = [
    ...document.querySelectorAll("h1,h2,h3,h4,h5,h6"),
  ].find(
    (heading) => heading.textContent.trim().toLowerCase() === "definition",
  );
  if (!definitionHeading) return;

  const signature = findMethodSignature();
  if (!signature) return;

  let definitionCopyButton = document.querySelector(
    ".topcoder-definition-copy",
  );
  if (!definitionCopyButton) {
    definitionCopyButton = document.createElement("button");
    definitionCopyButton.type = "button";
    definitionCopyButton.className = "topcoder-definition-copy";
    definitionCopyButton.textContent = "Copy";

    definitionCopyButton.addEventListener("click", async () => {
      await navigator.clipboard.writeText(
        definitionCopyButton.methodSignatureText,
      );
      definitionCopyButton.textContent = "Copied";
      setTimeout(() => {
        definitionCopyButton.textContent = "Copy";
      }, 2000);
    });
  }
  definitionCopyButton.methodSignatureText = `public ${signature}`;

  if (definitionHeading.previousElementSibling !== definitionCopyButton) {
    definitionHeading.insertAdjacentElement(
      "beforebegin",
      definitionCopyButton,
    );
  }
};

const addExamplesCopyButton = () => {
  const examplesHeading = [
    ...document.querySelectorAll("h1,h2,h3,h4,h5,h6"),
  ].find((heading) => heading.textContent.trim().toLowerCase() === "examples");
  if (!examplesHeading) return;

  const examplesList = findExamplesList(examplesHeading);
  if (!examplesList) return;

  const signature = parseMethodSignature(findMethodSignature());
  if (!signature) return;

  const cases = [...examplesList.querySelectorAll(":scope > li")].map(
    (item) => {
      const preElements = [...item.querySelectorAll("pre")];
      const returnElement = preElements.find((pre) =>
        /^Returns:\s*/i.test(pre.textContent.trim()),
      );

      const inputs = preElements
        .filter((pre) => pre !== returnElement)
        .map((pre, index) =>
          formatByType(pre.textContent, signature.parameters[index]?.type),
        );
      const returnText = returnElement.textContent
        .trim()
        .replace(/^Returns:\s*/i, "");

      return `Arguments.of(new Input(${inputs.join(",")}), new Output(${formatByType(returnText, signature.returnType)}))`;
    },
  );
  if (cases.length === 0) return;

  let examplesCopyButton = document.querySelector(".topcoder-examples-copy");
  if (!examplesCopyButton) {
    examplesCopyButton = document.createElement("button");
    examplesCopyButton.type = "button";
    examplesCopyButton.className = "topcoder-examples-copy";
    examplesCopyButton.textContent = "Copy";

    examplesCopyButton.addEventListener("click", async () => {
      await navigator.clipboard.writeText(examplesCopyButton.testCasesText);
      examplesCopyButton.textContent = "Copied";
      setTimeout(() => {
        examplesCopyButton.textContent = "Copy";
      }, 2000);
    });
  }
  examplesCopyButton.testCasesText = cases.join(",\n");

  if (examplesHeading.previousElementSibling !== examplesCopyButton) {
    examplesHeading.insertAdjacentElement("beforebegin", examplesCopyButton);
  }
};

const update = () => {
  addDefinitionCopyButton();
  addExamplesCopyButton();
};

new MutationObserver(update).observe(document, {
  childList: true,
  subtree: true,
});

update();
