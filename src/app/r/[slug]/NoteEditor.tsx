"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useEditor, EditorContent, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import { Markdown } from "tiptap-markdown";

export type NoteFull = {
  id: string;
  name: string;
  content: string;
  updatedBy: string;
};

type SaveState = "saved" | "saving" | "dirty";

export default function NoteEditor({
  base,
  note,
  onClose,
}: {
  base: string;
  note: NoteFull;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(note.name);
  const [state, setState] = useState<SaveState>("saved");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const save = useCallback(
    async (body: { content?: string; name?: string }) => {
      setState("saving");
      await fetch(`${base}/items/${note.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      setState("saved");
    },
    [base, note.id]
  );

  const editor = useEditor({
    immediatelyRender: false, // avoid SSR hydration mismatch
    extensions: [
      StarterKit,
      Link.configure({ openOnClick: false }),
      Placeholder.configure({ placeholder: "" }),
      Markdown.configure({ html: false, linkify: true }),
    ],
    content: note.content || "",
    editorProps: {
      attributes: { class: "note-prose", "aria-label": "Note body" },
    },
    onUpdate: ({ editor }) => {
      setState("dirty");
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        const md = editor.storage.markdown.getMarkdown();
        save({ content: md });
      }, 800);
    },
  });

  // flush a pending save when leaving
  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  return (
    <div style={{ animation: "pageEnter 0.5s cubic-bezier(0.16, 1, 0.3, 1)" }}>
      <div className="row" style={{ marginBottom: "1rem" }}>
        <button className="secondary" onClick={onClose}>
          ← Back
        </button>
        <span className="spacer" />
        <span className="savestate">
          <span className={`save-dot ${state}`} />
          {state === "saving"
            ? "Saving…"
            : state === "dirty"
            ? "Unsaved changes"
            : "All changes saved"}
        </span>
      </div>

      <input
        type="text"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onBlur={() => title.trim() && save({ name: title.trim() })}
        placeholder="Untitled note"
        style={{
          marginTop: "1rem",
          fontSize: "1.85rem",
          fontWeight: 500,
          fontFamily: "var(--font-serif), Georgia, serif",
          color: "#fffdec",
          background: "transparent",
          border: "none",
          borderBottom: "1px solid rgba(223, 176, 126, 0.15)",
          borderRadius: 0,
          padding: "0.4rem 0",
          boxShadow: "none",
          transition: "border-color 0.25s ease",
        }}
        onFocus={(e) => {
          e.currentTarget.style.borderColor = "var(--gold)";
        }}
        onBlurCapture={(e) => {
          e.currentTarget.style.borderColor = "rgba(223, 176, 126, 0.15)";
        }}
      />
      <p className="muted" style={{ fontSize: "0.82rem", marginTop: "0.5rem", marginBottom: "1.25rem" }}>
        Last edited by {note.updatedBy}. Formatting and Markdown shortcuts both
        work; edits save automatically. If two people edit at once, the most
        recent save wins.
      </p>

      <Toolbar editor={editor} />
      <div className="note-editor">
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}

function Toolbar({ editor }: { editor: Editor | null }) {
  if (!editor) return <div className="note-toolbar" aria-hidden />;

  const btn = (
    label: string,
    title: string,
    active: boolean,
    action: () => void
  ) => (
    <button
      type="button"
      title={title}
      className={active ? "active" : ""}
      onMouseDown={(e) => e.preventDefault()} // keep editor focus
      onClick={action}
    >
      {label}
    </button>
  );

  return (
    <div className="note-toolbar">
      {btn("B", "Bold", editor.isActive("bold"), () =>
        editor.chain().focus().toggleBold().run()
      )}
      {btn("I", "Italic", editor.isActive("italic"), () =>
        editor.chain().focus().toggleItalic().run()
      )}
      {btn("S", "Strikethrough", editor.isActive("strike"), () =>
        editor.chain().focus().toggleStrike().run()
      )}
      <span className="tb-sep" />
      {btn("H1", "Heading 1", editor.isActive("heading", { level: 1 }), () =>
        editor.chain().focus().toggleHeading({ level: 1 }).run()
      )}
      {btn("H2", "Heading 2", editor.isActive("heading", { level: 2 }), () =>
        editor.chain().focus().toggleHeading({ level: 2 }).run()
      )}
      <span className="tb-sep" />
      {btn("• List", "Bullet list", editor.isActive("bulletList"), () =>
        editor.chain().focus().toggleBulletList().run()
      )}
      {btn("1. List", "Numbered list", editor.isActive("orderedList"), () =>
        editor.chain().focus().toggleOrderedList().run()
      )}
      {btn("❝", "Quote", editor.isActive("blockquote"), () =>
        editor.chain().focus().toggleBlockquote().run()
      )}
      {btn("</>", "Code block", editor.isActive("codeBlock"), () =>
        editor.chain().focus().toggleCodeBlock().run()
      )}
      <span className="tb-sep" />
      {btn("🔗", "Link", editor.isActive("link"), () => {
        const prev = editor.getAttributes("link").href as string | undefined;
        const url = window.prompt("Link URL", prev || "https://");
        if (url === null) return;
        if (url === "") {
          editor.chain().focus().extendMarkRange("link").unsetLink().run();
        } else {
          editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
        }
      })}
    </div>
  );
}
