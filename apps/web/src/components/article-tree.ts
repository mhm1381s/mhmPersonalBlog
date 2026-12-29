import type { Root, Element, ElementContent } from "hast";
import type { Slide } from "./lightbox";

const media = /^\/api\/media\/([\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12})(?:\?w=(?:640|1080|1920))?$/i;
function label(n: ElementContent): string {
  return n.type === "text" ? n.value : n.type === "element" ? n.children.map(label).join("") : "";
}
function element(
  tagName: string,
  children: ElementContent[],
  properties: Element["properties"] = {},
): Element {
  return { type: "element", tagName, properties, children };
}
const text = (value: string): ElementContent => ({ type: "text", value });

export function articleTree(slides: Slide[], contents: string, figure: string) {
  return () => (root: Root) => {
    const used = new Set<string>();
    const headings: Element[] = [];
    let number = 0;
    const figureNode = (i: number, caption = "") => element("figure", [], { index: i, title: caption });
    const cover = slides[0];
    if (cover) used.add(cover.id);
    // Only replace direct paragraph children. Code and ordinary linked text retain their structure.
    function paragraphs(p: Element): Element[] {
      const parts: Element[] = [];
      let run: ElementContent[] = [];
      function flush() {
        if (run.some((n) => n.type !== "text" || n.value.trim())) parts.push({ ...p, children: run });
        run = [];
      }
      for (const node of p.children) {
        if (node.type !== "element" || !["img", "a"].includes(node.tagName)) {
          run.push(node);
          continue;
        }
        const image = node.tagName === "img";
        const url = String(image ? node.properties.src : node.properties.href);
        const id = media.exec(url)?.[1];
        const index = id ? slides.findIndex((s) => s.id === id) : -1;
        const description = image ? String(node.properties.alt || "") : label(node);
        if (index < 0 || (!image && p.children.length > 1 && !/figure|شکل/i.test(description))) {
          run.push(image ? text(description) : node);
          continue;
        }
        flush();
        if (!used.has(slides[index].id)) {
          used.add(slides[index].id);
          number++;
          const caption = /figure\s*\d|شکل\s*[۰-۹0-9]/i.test(description)
            ? description.replace(/^(Open|مشاهده) /i, "")
            : figure + " " + number + " · " + (description || slides[index].alt);
          const fig = figureNode(index, caption);
          parts.push(fig);
        } else if (description) parts.push(element("p", [element("a", [text(description)], { href: url })]));
      }
      flush();
      return parts;
    }
    const body: Root["children"] = [];
    for (const node of root.children) {
      if (node.type !== "element") {
        body.push(node);
        continue;
      }
      if (
        node.tagName === "h2" &&
        !/^(contents|table of contents|فهرست( مطالب)?|محتوا)$/i.test(label(node).trim())
      ) {
        node.properties.id = "section-" + (headings.length + 1);
        headings.push(node);
      }
      if (node.tagName === "p") body.push(...paragraphs(node));
      else body.push(node);
    }
    const existing = body.findIndex((n) => n.type === "element" && n.tagName === "h2" && !n.properties.id);
    const list = body.slice(existing + 1).find((n) => n.type !== "text" || n.value.trim());
    const items =
      list?.type === "element" && ["ul", "ol"].includes(list.tagName)
        ? list.children.filter((c) => c.type === "element")
        : [];
    const reuse =
      existing >= 0 &&
      headings.length > 0 &&
      items.length === headings.length &&
      items.every((item) => item.children.every((c) => c.type === "text"));
    if (reuse && list) {
      body.splice(body.indexOf(list), 1);
      body.splice(existing, 1);
    }
    if (headings.length) {
      const links = headings.map((h, i) =>
        element("li", [
          element("a", [text(reuse ? label(items[i]) : label(h))], { href: "#" + h.properties.id }),
        ]),
      );
      body.unshift(
        element("details", [element("summary", [text(contents)]), element("ol", links)], {
          className: ["contents"],
        }),
      );
    }
    if (cover) body.unshift(figureNode(0));
    const rest = slides.flatMap((s, i) => (used.has(s.id) ? [] : [figureNode(i, s.alt)]));
    if (rest.length) body.push(element("div", rest, { className: ["supplement"] }));
    root.children = body;
  };
}
