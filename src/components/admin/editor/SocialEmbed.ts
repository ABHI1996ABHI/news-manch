import { Node, mergeAttributes } from "@tiptap/core";
import { Plugin } from "@tiptap/pm/state";
import {
  SOCIAL_DEFAULT_HEIGHT,
  SOCIAL_LABEL,
  SocialProvider,
  isAllowedSocialSrc,
  parseSocialUrl,
} from "@/lib/social-embed";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    socialEmbed: {
      /** Embed an Instagram or X post from its public link. */
      setSocialEmbed: (link: string) => ReturnType;
    };
  }
}

/**
 * Instagram / X post block:
 *   <div data-social-embed="instagram" data-url="…"><iframe src="…"></iframe></div>
 * Pasting a bare Instagram or X link on its own line embeds it automatically.
 */
export const SocialEmbed = Node.create({
  name: "socialEmbed",
  group: "block",
  atom: true,
  draggable: true,
  selectable: true,

  addAttributes() {
    return {
      provider: { default: "instagram" },
      src: { default: null },
      url: { default: "" },
    };
  },

  parseHTML() {
    return [
      {
        tag: "div[data-social-embed]",
        getAttrs: (el) => {
          const div = el as HTMLElement;
          const src = div.querySelector("iframe")?.getAttribute("src");
          if (!isAllowedSocialSrc(src)) return false;
          const provider = div.getAttribute("data-social-embed");
          if (provider !== "instagram" && provider !== "twitter") return false;
          return { provider, src, url: div.getAttribute("data-url") ?? "" };
        },
      },
    ];
  },

  renderHTML({ node, HTMLAttributes }) {
    const provider = node.attrs.provider as SocialProvider;
    const parsed = parseSocialUrl(node.attrs.url || "");
    return [
      "div",
      mergeAttributes({
        "data-social-embed": provider,
        "data-url": parsed?.url ?? "",
        class: `social-embed social-embed--${provider}`,
      }),
      [
        "iframe",
        {
          src: HTMLAttributes.src,
          title: SOCIAL_LABEL[provider] ?? "Embedded post",
          height: String(SOCIAL_DEFAULT_HEIGHT[provider] ?? 480),
          loading: "lazy",
          scrolling: "no",
          frameborder: "0",
          allowfullscreen: "true",
          allow: "encrypted-media; picture-in-picture; clipboard-write",
        },
      ],
    ];
  },

  addCommands() {
    return {
      setSocialEmbed:
        (link) =>
        ({ commands }) => {
          const parsed = parseSocialUrl(link);
          if (!parsed) return false;
          return commands.insertContent({
            type: this.name,
            attrs: { provider: parsed.provider, src: parsed.src, url: parsed.url },
          });
        },
    };
  },

  addProseMirrorPlugins() {
    const type = this.type;
    return [
      new Plugin({
        props: {
          // A single pasted Instagram/X link becomes an embed.
          handlePaste: (view, event) => {
            const text = event.clipboardData?.getData("text/plain")?.trim() ?? "";
            if (!text || /\s/.test(text)) return false;
            const parsed = parseSocialUrl(text);
            if (!parsed) return false;
            const node = type.create({ provider: parsed.provider, src: parsed.src, url: parsed.url });
            view.dispatch(view.state.tr.replaceSelectionWith(node).scrollIntoView());
            return true;
          },
        },
      }),
    ];
  },
});
