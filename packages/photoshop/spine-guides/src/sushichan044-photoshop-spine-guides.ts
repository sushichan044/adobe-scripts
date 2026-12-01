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

async function askSpineWidth(maxWidthMm: number): Promise<number | undefined> {
  const invalidWidth = "背幅には 0 より大きい数値を入力してください。";
  const spineWidthSchema = v.pipe(
    v.string(invalidWidth),
    v.trim(),
    v.nonEmpty("背幅を入力してください。"),
    v.toNumber(invalidWidth),
    v.gtValue(0, invalidWidth),
    v.ltValue(maxWidthMm, "背幅はキャンバスの幅より小さくしてください。"),
  );
  const dialog = document.createElement("dialog") as HTMLDialogElement;

  dialog.setAttribute("aria-label", "背幅ガイド");
  dialog.innerHTML = `
    <sp-textfield id="spine-width" type="number" required>
      <sp-label slot="label" isrequired="true">背幅 (mm)</sp-label>
    </sp-textfield>
    <sp-body id="spine-error" role="alert"></sp-body>
    <sp-button-group>
      <sp-button id="spine-cancel" variant="secondary">キャンセル</sp-button>
      <sp-button id="spine-add" variant="cta">ガイドを追加</sp-button>
    </sp-button-group>
  `;
  const input = dialog.querySelector("#spine-width");
  const error = dialog.querySelector("#spine-error");
  const cancel = dialog.querySelector("#spine-cancel");
  const add = dialog.querySelector("#spine-add");

  cancel.addEventListener("click", () => {
    dialog.close();
  });
  add.addEventListener("click", () => {
    const result = v.safeParse(spineWidthSchema, "value" in input ? input.value : undefined, {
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
  const canvasWidthMm = app.convertUnits(document.width, PIXELS, MM, document.resolution);
  const widthMm = await askSpineWidth(canvasWidthMm);
  if (widthMm === undefined) return;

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

  const centerMm = canvasWidthMm / 2;
  const halfSpineMm = widthMm / 2;
  const guidePositionsMm = [centerMm - halfSpineMm, centerMm + halfSpineMm];

  const hostControl = (script.executionContext as ExecutionContext).hostControl;
  const historyId = await hostControl.suspendHistory({
    documentID: document.id,
    name: "背幅ガイドを追加",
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
  await core.showAlert(`背幅ガイドを実行できませんでした。\n${message}`);
}
