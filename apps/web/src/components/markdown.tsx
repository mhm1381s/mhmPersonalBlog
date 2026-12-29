import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import type { Locale } from "@mh/core";
import { messages } from "@mh/i18n";
import { articleTree } from "./article-tree";
import { InlineFigure, Lightbox, type Slide } from "./lightbox";

export function Markdown({
  children,
  slides,
  locale = "en",
}: {
  children: string;
  slides?: Slide[];
  locale?: Locale;
}) {
  const t = messages[locale];
  const content = (
    <div className="prose">
      <ReactMarkdown
        skipHtml
        disallowedElements={["img"]}
        remarkPlugins={[remarkGfm]}
        rehypePlugins={
          slides ? [articleTree(slides, t.contents, t.figure), rehypeHighlight] : [rehypeHighlight]
        }
        components={{
          figure: ({ node }) => {
            const slide = slides?.[Number(node?.properties.index)];
            return slide ? (
              <InlineFigure slide={slide} caption={String(node?.properties.title || "")} />
            ) : null;
          },
          pre: ({ children }) => (
            <pre dir="ltr" tabIndex={0}>
              {children}
            </pre>
          ),
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
  return slides?.length ? <Lightbox slides={slides}>{content}</Lightbox> : content;
}
