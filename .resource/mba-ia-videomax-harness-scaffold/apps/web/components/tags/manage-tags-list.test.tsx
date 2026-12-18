import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ManageTagsList } from "./manage-tags-list";

describe("ManageTagsList", () => {
  it("lists_every_tag_with_usage_count_alphabetically", () => {
    const markup = renderToStaticMarkup(
      <ManageTagsList
        initialTags={[
          { id: "t1", name: "rnn", usageCount: 2 },
          { id: "t2", name: "attention", usageCount: 1 },
          { id: "t3", name: "lecture", usageCount: 4 },
        ]}
      />,
    );

    const indexAttention = markup.indexOf("attention");
    const indexLecture = markup.indexOf("lecture");
    const indexRnn = markup.indexOf("rnn");
    expect(indexAttention).toBeGreaterThan(-1);
    expect(indexAttention).toBeLessThan(indexLecture);
    expect(indexLecture).toBeLessThan(indexRnn);
    expect(markup).toContain("4 videos");
    expect(markup).toContain("1 video");
  });

  it("renders_empty_state_when_no_tags", () => {
    const markup = renderToStaticMarkup(<ManageTagsList initialTags={[]} />);

    expect(markup).toContain("data-testid=\"manage-tags-empty\"");
  });
});
