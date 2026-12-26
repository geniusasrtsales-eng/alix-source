import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import vm from "node:vm";

test("profile hides a duplicate website but retains distinct custom links", () => {
  const source = fs.readFileSync("worker-deployed/public/assets/alix-features.js", "utf8");
  const start = source.indexOf("function ProfileExtras(props) {");
  const end = source.indexOf("\nconst ACCENTS", start);
  assert.ok(start >= 0 && end > start);
  const links = [
    { label: "Website", url: "https://example.com/" },
    { label: "Another website", url: "https://another.example/" },
    { label: "Contact", url: "https://example.com/#contact" },
  ];
  const node = (type, props) => ({ type, props });
  const render = vm.runInNewContext(source.slice(start, end) + "\nProfileExtras", {
    URL,
    ALIX: { Fragment: "fragment", jsx: node, jsxs: node },
    useState: () => [false, () => {}],
    useApi: () => ({ data: { customization: { links } } }),
    IconLink: "link-icon",
  });
  const collect = (element) => {
    if (!element || typeof element !== "object") return [];
    if (Array.isArray(element)) return element.flatMap(collect);
    return [...(element.type === "a" ? [element.props.href] : []), ...collect(element.props?.children)];
  };
  assert.deepEqual(collect(render({ username: "person", website: "https://www.example.com" })), [
    "https://another.example/",
    "https://example.com/#contact",
  ]);
  assert.equal(collect(render({ username: "person", website: "" })).length, 3);
});
