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

async function askBleedWidth(maxWidthMm: number): Promise<number | undefined> {
  const invalidWidth = "塗り足し幅には 0 より大きい数値を入力してください。";
  const bleedWidthSchema = v.pipe(
    v.string(invalidWidth),
    v.trim(),
    v.nonEmpty("塗り足し幅を入力してください。"),
    v.toNumber(invalidWidth),
    v.gtValue(0, invalidWidth),
    v.ltValue(maxWidthMm, "塗り足し幅はキャンバスの短辺の半分より小さくしてください。"),
  );
  const dialog = document.createElement("dialog") as HTMLDialogElement;

  dialog.innerHTML = `
    <sp-textfield id="bleed-width" type="number" value="3">
      <sp-label slot="label" isrequired="true">塗り足し幅 (mm)</sp-label>
    </sp-textfield>
    <sp-body id="bleed-error" size="XS"></sp-body>
    <sp-button-group>
      <sp-button id="bleed-cancel" variant="secondary">キャンセル</sp-button>
      <sp-button id="bleed-add" variant="cta">ガイドを追加</sp-button>
    </sp-button-group>
  `;
  const input = dialog.querySelector("#bleed-width");
  const error = dialog.querySelector("#bleed-error");
  const cancel = dialog.querySelector("#bleed-cancel");
  const add = dialog.querySelector("#bleed-add");

  cancel.addEventListener("click", () => {
    dialog.close();
  });
  add.addEventListener("click", () => {
    const result = v.safeParse(bleedWidthSchema, "value" in input ? input.value : undefined, {
      abortPipeEarly: true,
    });
    if (!result.success) {
      error.textContent = result.issues[0].message;
      input.setAttribute("invalid", "");
      return;
    }
    dialog.close(result.output);
  });
  input.addEventListener("input", () => {
    input.removeAttribute("invalid");
    error.textContent = "";
  });

  document.body.appendChild(dialog);
  try {
    const result = await dialog.showModal({ lockDocumentFocus: true });
    return typeof result === "number" ? result : undefined;
  } finally {
    dialog.remove();
  }
}

async function main() {
  if (app.documents.length === 0) {
    await core.showAlert("ドキュメントを開いてから実行してください。");
    return;
  }

  const document = app.activeDocument;
  const { MM, PIXELS } = constants.Units;
  const { width, height, resolution } = document;
  const maxBleedMm = app.convertUnits(Math.min(width, height) / 2, PIXELS, MM, resolution);
  const bleedMm = await askBleedWidth(maxBleedMm);
  if (bleedMm === undefined) return;

  const [horizontal, vertical] = await action.batchPlay(
    ["rulerOriginH", "rulerOriginV"].map((property) => ({
      _obj: "get",
      _target: [{ _property: property }, { _ref: "document", _id: document.id }],
    })),
    {},
  );
  const originX = horizontal?.["rulerOriginH"];
  const originY = vertical?.["rulerOriginV"];
  if (typeof originX !== "number" || typeof originY !== "number") {
    await core.showAlert("定規の原点を取得できませんでした。");
    return;
  }
  if (originX !== 0 || originY !== 0) {
    await core.showAlert("定規の左上の交点をダブルクリックして原点を戻し、再実行してください。");
    return;
  }

  const insetPx = app.convertUnits(bleedMm, MM, PIXELS, resolution);
  const hostControl = (script.executionContext as ExecutionContext).hostControl;
  const historyId = await hostControl.suspendHistory({
    documentID: document.id,
    name: "塗り足しガイドを追加",
  });
  let commit = false;
  try {
    const { VERTICAL, HORIZONTAL } = constants.Direction;
    document.guides.add(VERTICAL, insetPx);
    document.guides.add(VERTICAL, width - insetPx);
    document.guides.add(HORIZONTAL, insetPx);
    document.guides.add(HORIZONTAL, height - insetPx);
    commit = true;
  } finally {
    await hostControl.resumeHistory(historyId, commit);
  }
}

try {
  await main();
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  await core.showAlert(`塗り足しガイドを実行できませんでした。\n${message}`);
}
