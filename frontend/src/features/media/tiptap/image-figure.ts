import { Node as TiptapNode, ReactNodeViewRenderer } from "@tiptap/react"
import { ImageFigureView } from "@/features/media/tiptap/image-figure-view"

/** Name of the node as stored in the editor schema and used by `insertContent`. */
export const IMAGE_FIGURE_NODE = "imageFigure"

/** A block-level photo with an optional caption, stored as plain `<figure><img><figcaption>` HTML. */
export const ImageFigure = TiptapNode.create({
  name: IMAGE_FIGURE_NODE,
  group: "block",
  atom: true,
  draggable: true,

  /** Declares the node's attributes. */
  addAttributes() {
    return {
      src: { default: null },
      alt: { default: "" },
      caption: { default: "" },
    }
  },

  /** Declares which HTML elements are read back as figures. */
  parseHTML() {
    // Bare `<img>` tags in older posts are read as figures without a caption.
    return [
      {
        tag: "figure",
        getAttrs: (element) => {
          const img = element.querySelector("img")
          if (!img) return false
          return {
            src: img.getAttribute("src"),
            alt: img.getAttribute("alt") ?? "",
            caption: element.querySelector("figcaption")?.textContent ?? "",
          }
        },
      },
      {
        tag: "img[src]",
        getAttrs: (element) => ({
          src: element.getAttribute("src"),
          alt: element.getAttribute("alt") ?? "",
          caption: "",
        }),
      },
    ]
  },

  /**
   * Serializes the figure to `<figure><img><figcaption>` HTML.
   *
   * @param node the figure node being serialized
   */
  renderHTML({ node }) {
    const { src, alt, caption } = node.attrs as { src: string; alt: string; caption: string }
    return caption ? ["figure", ["img", { src, alt }], ["figcaption", {}, caption]] : ["figure", ["img", { src, alt }]]
  },

  /** Renders the figure with the React view that has caption inputs. */
  addNodeView() {
    return ReactNodeViewRenderer(ImageFigureView)
  },
})
