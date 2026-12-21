import type { ToolDefinition } from "../../types";

interface ToolHeaderProps {
  tool: ToolDefinition;
}

export function ToolHeader({ tool }: ToolHeaderProps) {
  return (
    <div className="tool-head">
      <div className="tool-meta-row">
        <span className="badge-initial">{tool.initial}</span>
        <span
          className={`tag-env ${tool.execution === "browser" ? "tag-local" : "tag-worker"}`}
        >
          {tool.subtitle}
        </span>
        <span className="mono format-tag">{tool.formats.join(" · ")}</span>
      </div>
      <h1>{tool.title}</h1>
      <p>{tool.description}</p>
    </div>
  );
}
