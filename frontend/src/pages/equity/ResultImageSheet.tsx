import { useEffect, useState } from "react";
import { useMediaQuery } from "../../components/useMediaQuery";
import {
  createResultImage,
  type ImageSource,
  type ResultImage,
} from "./resultImage";

interface Props {
  source: ImageSource;
  onClose: () => void;
}

const canShare = (file: File) =>
  Boolean(navigator.canShare?.({ files: [file] }));

/** 保存用の画像を表示するシートの中身 */
export function ResultImageSheet({ source, onClose }: Props) {
  const [image, setImage] = useState<ResultImage | null>(null);
  const [failed, setFailed] = useState(false);
  const [shareFailed, setShareFailed] = useState(false);
  const touch = useMediaQuery("(pointer: coarse)");

  useEffect(() => {
    let active = true;
    createResultImage(source).then(
      (created) => active && setImage(created),
      () => active && setFailed(true),
    );
    return () => {
      active = false;
    };
  }, [source]);

  const share = async (file: File) => {
    setShareFailed(false);
    try {
      await navigator.share({ files: [file] });
    } catch (e) {
      // 利用者が共有を取りやめた場合はエラーとして扱わない
      if (!(e instanceof DOMException && e.name === "AbortError"))
        setShareFailed(true);
    }
  };

  const shareable = touch && image !== null && canShare(image.file);
  const downloadable = !shareable || shareFailed;

  let guide = "";
  if (failed)
    guide = "画像を作成できませんでした。閉じてもう一度お試しください。";
  else if (!image) guide = "画像を作成しています…";
  else if (shareFailed)
    guide =
      "共有できませんでした。ダウンロードするか、画像を長押しして保存してください。";
  else if (shareable) guide = "画像の長押しでも保存できます。";
  // LINE などのアプリ内ブラウザでは、共有・ダウンロード・長押しのどれも使えないことがある
  else if (touch)
    guide =
      "アプリ内のブラウザでは保存できないことがあります。その場合は、このページをChromeやSafariで開いてください。";

  return (
    <>
      <div className="flex items-center justify-between">
        <h2 id="image-title" className="font-bold">
          結果の画像
        </h2>
        <button
          type="button"
          className="btn-quiet w-11"
          aria-label="閉じる"
          onClick={onClose}
        >
          ✕
        </button>
      </div>
      <p role="status" className="mb-2 min-h-[1.25rem] text-sm text-muted">
        {guide}
      </p>
      {image && (
        <>
          {shareable && (
            <button
              type="button"
              className="btn-primary mb-3 w-full"
              onClick={() => share(image.file)}
            >
              共有・保存
            </button>
          )}
          {downloadable && (
            <a
              href={image.url}
              download={image.file.name}
              className="btn-primary mb-3 w-full"
            >
              ダウンロード
            </a>
          )}
          {/* 縦に長いため、ボタンを上に置いて画像は幅いっぱいに表示する */}
          <img
            src={image.url}
            width={image.width}
            height={image.height}
            alt="計算条件と結果をまとめた画像"
            className="h-auto w-full rounded-lg border border-line"
          />
        </>
      )}
    </>
  );
}
