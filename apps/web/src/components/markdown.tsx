import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";

export function Markdown({children}:{children:string}) {
  return <div className="prose"><ReactMarkdown skipHtml disallowedElements={["img"]}
    remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeHighlight]}
    components={{pre:({children}) => <pre dir="ltr" tabIndex={0}>{children}</pre>}}>
    {children}
  </ReactMarkdown></div>;
}
