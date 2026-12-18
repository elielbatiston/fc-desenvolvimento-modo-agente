import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TagCombobox } from "./tag-combobox";

describe("TagCombobox", () => {
  it("renders_combobox_input", () => {
    const markup = renderToStaticMarkup(
      <TagCombobox availableTags={[{ id: "t1", name: "lecture", usageCount: 0 }]} onChange={() => undefined} selected={[]} />,
    );

    expect(markup).toContain("data-testid=\"tag-combobox-input\"");
  });

  it("renders_each_already_selected_tag_pill", () => {
    const markup = renderToStaticMarkup(
      <TagCombobox
        availableTags={[]}
        onChange={() => undefined}
        selected={[
          { id: "t1", name: "lecture" },
          { id: "t2", name: "rnn" },
        ]}
      />,
    );

    expect(markup).toContain("data-testid=\"tag-combobox-selected-lecture\"");
    expect(markup).toContain("data-testid=\"tag-combobox-selected-rnn\"");
  });
});
