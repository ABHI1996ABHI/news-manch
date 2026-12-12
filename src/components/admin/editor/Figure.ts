import { Node } from "@tiptap/core";

export interface FigureAttrs {
  src: string;
  alt?: string;
  caption?: string;
}

/** Same rule as the editor's image panel: absolute http(s) or a site path. */
function isAllowedSrc(src: string | null): src is string {
  return !!src && (/^https?:\/\//i.test(src) || src.startsWith("/"));
}

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    figure: {
      /** Insert an image block with optional alt text and caption. */
      setFigure: (attrs: FigureAttrs) => ReturnType;
      /** Update the selected image block. */
      updateFigure: (attrs: Partial<FigureAttrs>) => ReturnType;
    };
  }
}

/**
 * Image block rendered as <figure><img><figcaption></figure>, the semantic
 * markup used for news photos. Pasted plain <img> tags become figures too.
 */
export const Figure = Node.create({
  name: "figure",
  group: "block",
  atom: true,
  draggable: true,
  selectable: true,

  addAttributes() {
    return {
      src: { default: null },
      alt: { default: "" },
      caption: { default: "" },
    };
  },

  parseHTML() {
    return [
      {
        tag: "figure",
        getAttrs: (el) => {
          const img = (el as HTMLElement).querySelector("img");
          if (!img || !isAllowedSrc(img.getAttribute("src"))) return false;
          return {
            src: img.getAttribute("src"),
            alt: img.getAttribute("alt") ?? "",
            caption:
              (el as HTMLElement).querySelector("figcaption")?.textContent ?? "",
          };
        },
      },
      {
        tag: "img[src]",
        getAttrs: (el) => {
          const src = (el as HTMLElement).getAttribute("src");
          if (!isAllowedSrc(src)) return false;
          return { src, alt: (el as HTMLElement).getAttribute("alt") ?? "", caption: "" };
        },
      },
    ];
  },

  renderHTML({ node }) {
    const { src, alt, caption } = node.attrs as FigureAttrs;
    const img = ["img", { src, alt: alt ?? "", loading: "lazy" }];
    return caption
      ? ["figure", { class: "article-figure" }, img, ["figcaption", {}, caption]]
      : ["figure", { class: "article-figure" }, img];
  },

  addCommands() {
    return {
      setFigure:
        (attrs) =>
        ({ commands }) =>
          commands.insertContent({ type: this.name, attrs }),
      updateFigure:
        (attrs) =>
        ({ commands }) =>
          commands.updateAttributes(this.name, attrs),
    };
  },
});
