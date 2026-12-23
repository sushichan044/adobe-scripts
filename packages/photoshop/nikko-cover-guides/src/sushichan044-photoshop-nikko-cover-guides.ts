import type { ExecutionContext } from "photoshop";
import { action, app, constants, core } from "photoshop";
import { script } from "uxp";
import * as v from "valibot";

declare global {
  interface HTMLDialogElement {
    // Photoshop adds this option to the UXP dialog API.
    showModal(options: { lockDocumentFocus: boolean }): Promise<unknown>;
  }
}

// UXP の型定義に sp-picker がないため、使うものだけを宣言する。
type SpectrumPicker = Element & { selectedIndex: number };

type BookFormat = {
  name: string;
  /**
   * 表紙 1 面の仕上がり幅
   */
  coverWidthMm: number;
  /**
   * 日光企画の表紙トンボのキャンバス幅
   */
  templateWidthMm: number;
};

// フルカラー表紙 (350 dpi) と色刷り表紙 (600 dpi) のトンボは同じ寸法。
// https://www.nikko-pc.com/site/home-hd-2/home-tombo/
const bookFormats: BookFormat[] = [
  { name: "A5判", coverWidthMm: 148, templateWidthMm: 350 },
  { name: "B5判", coverWidthMm: 182, templateWidthMm: 420 },
  { name: "B6判", coverWidthMm: 128, templateWidthMm: 310 },
  { name: "新書判", coverWidthMm: 105, templateWidthMm: 270 },
  { name: "文庫判", coverWidthMm: 105, templateWidthMm: 260 },
];

// どの表紙トンボも「背幅34mmまで対応」。
const MAX_SPINE_WIDTH_MM = 34;

type CoverSettings = {
  format: BookFormat;
  spineWidthMm: number;
};

async function askCoverSettings(canvasWidthMm: number): Promise<CoverSettings | undefined> {
  const invalidWidth = "背幅には 0 より大きい数値を入力してください。";
  const spineWidthSchema = v.pipe(
    v.string(invalidWidth),
    v.trim(),
    v.nonEmpty("背幅を入力してください。"),
    v.toNumber(invalidWidth),
    v.gtValue(0, invalidWidth),
    v.maxValue(MAX_SPINE_WIDTH_MM, `背幅は ${MAX_SPINE_WIDTH_MM} mm 以下にしてください。`),
  );
  // 開いているトンボの判型を初期値にする。該当がなければ未選択のままにする。
  const initialIndex = bookFormats.findIndex(
    ({ templateWidthMm }) => Math.abs(templateWidthMm - canvasWidthMm) < 1,
  );
  const formatItems = bookFormats.map(
    ({ name }, index) =>
      `<sp-menu-item${index === initialIndex ? " selected" : ""}>${name}</sp-menu-item>`,
  );
  const dialog = document.createElement("dialog") as HTMLDialogElement;

  dialog.innerHTML = `
    <sp-picker id="cover-format" placeholder="判型を選択">
      <sp-label slot="label" isrequired="true">判型</sp-label>
      <sp-menu slot="options">${formatItems.join("")}</sp-menu>
    </sp-picker>
    <sp-textfield id="cover-spine-width" type="number">
      <sp-label slot="label" isrequired="true">背幅 (mm)</sp-label>
    </sp-textfield>
    <sp-body id="cover-error" size="XS"></sp-body>
    <sp-button-group>
      <sp-button id="cover-cancel" variant="secondary">キャンセル</sp-button>
      <sp-button id="cover-add" variant="cta">ガイドを追加</sp-button>
    </sp-button-group>
  `;
  const formatPicker = dialog.querySelector("#cover-format") as SpectrumPicker;
  const input = dialog.querySelector("#cover-spine-width");
  const error = dialog.querySelector("#cover-error");
  const cancel = dialog.querySelector("#cover-cancel");
  const add = dialog.querySelector("#cover-add");

  const clearError = () => {
    input.removeAttribute("invalid");
    error.textContent = "";
  };

  cancel.addEventListener("click", () => {
    dialog.close();
  });
  add.addEventListener("click", () => {
    clearError();
    const format = bookFormats[formatPicker.selectedIndex];
    if (!format) {
      error.textContent = "判型を選択してください。";
      return;
    }
    const result = v.safeParse(spineWidthSchema, "value" in input ? input.value : undefined, {
      abortPipeEarly: true,
    });
    if (!result.success) {
      error.textContent = result.issues[0].message;
      input.setAttribute("invalid", "");
      return;
    }
    if (format.coverWidthMm * 2 + result.output > canvasWidthMm) {
      error.textContent = `${format.name}の表紙がキャンバスに収まりません。判型を確認してください。`;
      return;
    }
    dialog.close({ format, spineWidthMm: result.output } satisfies CoverSettings);
  });
  input.addEventListener("input", clearError);
  formatPicker.addEventListener("change", clearError);

  document.body.appendChild(dialog);
  if (initialIndex !== -1) formatPicker.selectedIndex = initialIndex;
  try {
    const result = await dialog.showModal({ lockDocumentFocus: true });
    return typeof result === "object" && result !== null ? (result as CoverSettings) : undefined;
  } finally {
    dialog.remove();
  }
}

async function main() {
  if (app.documents.length === 0) {
    await core.showAlert("表紙トンボを開いてから実行してください。");
    return;
  }

  const document = app.activeDocument;
  const { MM, PIXELS } = constants.Units;
  const canvasWidthMm = app.convertUnits(document.width, PIXELS, MM, document.resolution);
  const settings = await askCoverSettings(canvasWidthMm);
  if (settings === undefined) return;

  const [origin] = await action.batchPlay(
    [
      {
        _obj: "get",
        _target: [{ _property: "rulerOriginH" }, { _ref: "document", _id: document.id }],
      },
    ],
    {},
  );
  const rulerOrigin = origin?.["rulerOriginH"];
  if (typeof rulerOrigin !== "number") {
    await core.showAlert("定規の原点を取得できませんでした。");
    return;
  }
  if (rulerOrigin !== 0) {
    await core.showAlert("定規の左上の交点をダブルクリックして原点を戻し、再実行してください。");
    return;
  }

  const { coverWidthMm } = settings.format;
  const spineEdgeMm = settings.spineWidthMm / 2;
  // 背の中心からの距離: 背幅の端、表紙のセンター、小口側の仕上がり線
  const offsetsMm = [spineEdgeMm, spineEdgeMm + coverWidthMm / 2, spineEdgeMm + coverWidthMm];
  const centerMm = canvasWidthMm / 2;
  const guidePositionsMm = offsetsMm.flatMap((offsetMm) => [
    centerMm - offsetMm,
    centerMm + offsetMm,
  ]);

  const hostControl = (script.executionContext as ExecutionContext).hostControl;
  const historyId = await hostControl.suspendHistory({
    documentID: document.id,
    name: "表紙ガイドを追加",
  });
  let commit = false;
  try {
    for (const positionMm of guidePositionsMm) {
      const positionPx = app.convertUnits(positionMm, MM, PIXELS, document.resolution);
      document.guides.add(constants.Direction.VERTICAL, positionPx);
    }
    commit = true;
  } finally {
    await hostControl.resumeHistory(historyId, commit);
  }
}

try {
  await main();
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  await core.showAlert(`表紙ガイドを実行できませんでした。\n${message}`);
}
