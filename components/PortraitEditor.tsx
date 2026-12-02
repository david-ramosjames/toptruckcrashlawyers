"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { savePortrait } from "@/app/admin/google-reviews/actions";
export default function PortraitEditor({
  slug,
  name,
}: {
  slug: string;
  name: string;
}) {
  const router = useRouter();
  const [image, setImage] = useState(""),
    [source, setSource] = useState(""),
    [preview, setPreview] = useState(""),
    [ready, setReady] = useState(false),
    [status, setStatus] = useState("");
  const [busy, start] = useTransition();
  return (
    <details className="portrait-editor">
      <summary>Update attorney portrait</summary>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setReady(false);
          setStatus("");
          setPreview(image.trim());
        }}
      >
        <label>
          Attorney biography or portrait source
          <input
            type="url"
            pattern="https://.*"
            value={source}
            onChange={(e) => setSource(e.target.value)}
            required
          />
        </label>
        <label>
          Portrait image URL
          <input
            type="url"
            pattern="https://.*"
            value={image}
            onChange={(e) => {
              setImage(e.target.value);
              setPreview("");
              setReady(false);
            }}
            required
          />
        </label>
        <button className="secondary">Preview portrait</button>
      </form>
      {preview && (
        <figure>
          <img
            src={preview}
            alt={"Preview for " + name}
            width="128"
            height="160"
            referrerPolicy="no-referrer"
            onLoad={() => setReady(true)}
            onError={() => {
              setReady(false);
              setStatus("This image could not be loaded.");
            }}
          />
          <figcaption>Confirm this photo shows {name}.</figcaption>
        </figure>
      )}
      {ready && (
        <button
          className="btn"
          disabled={busy || !source.trim().startsWith("https://")}
          onClick={() =>
            start(async () => {
              try {
                await savePortrait(slug, preview, source);
                setStatus("Portrait saved to the public profile.");
                router.refresh();
              } catch {
                setStatus(
                  "Portrait could not be saved. Check both URLs and your editor session.",
                );
              }
            })
          }
        >
          {busy ? "Saving…" : "Save portrait"}
        </button>
      )}
      <p role="status">{status}</p>
    </details>
  );
}
