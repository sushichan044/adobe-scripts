import {
  app,
  HorizontalOrVertical,
  MeasurementUnits,
  PageSideOptions,
  RulerOrigin,
  ScriptLanguage,
  UIColors,
  UndoModes,
} from "indesign";
import type {
  Document,
  DocumentPreference,
  LayoutWindow,
  MasterSpread,
  StoryWindow,
  Window,
} from "indesign";

const LABEL = "bleedGuide";
const GUIDE_COLOR = UIColors.MAGENTA;

function findActiveMaster(): MasterSpread | null {
  const win = app.activeWindow;
  if (!isLayoutWindow(win)) return null;

  const spread = win.activeSpread;
  return spread.constructorName === "MasterSpread" ? spread : null;
}

function isLayoutWindow(win: Window | LayoutWindow | StoryWindow): win is LayoutWindow {
  return win.constructorName === "LayoutWindow";
}

function createBleedGuides(master: MasterSpread) {
  const doc = app.activeDocument;
  withSpreadPointCoordinates(doc, () => {
    const bleed = readBleed(doc.documentPreferences);
    removeOldGuides(master);

    const edge = spreadTrimBounds(master);
    const lr = sideOffsets(master, bleed);

    addGuide(master, HorizontalOrVertical.HORIZONTAL, edge.top - bleed.top);
    addGuide(master, HorizontalOrVertical.HORIZONTAL, edge.bottom + bleed.bottom);
    addGuide(master, HorizontalOrVertical.VERTICAL, edge.left - lr.left);
    addGuide(master, HorizontalOrVertical.VERTICAL, edge.right + lr.right);
  });
}

function withSpreadPointCoordinates<T>(doc: Document, fn: () => T): T {
  const vp = doc.viewPreferences;
  const saved = {
    h: vp.horizontalMeasurementUnits,
    v: vp.verticalMeasurementUnits,
    origin: vp.rulerOrigin,
    zero: doc.zeroPoint,
  };
  try {
    vp.horizontalMeasurementUnits = MeasurementUnits.POINTS;
    vp.verticalMeasurementUnits = MeasurementUnits.POINTS;
    vp.rulerOrigin = RulerOrigin.SPREAD_ORIGIN;
    doc.zeroPoint = [0, 0];
    return fn();
  } finally {
    vp.horizontalMeasurementUnits = saved.h;
    vp.verticalMeasurementUnits = saved.v;
    vp.rulerOrigin = saved.origin;
    doc.zeroPoint = saved.zero;
  }
}

type Bleed = ReturnType<typeof readBleed>;

function readBleed(dp: DocumentPreference) {
  return {
    top: dp.documentBleedTopOffset,
    bottom: dp.documentBleedBottomOffset,
    inside: dp.documentBleedInsideOrLeftOffset,
    outside: dp.documentBleedOutsideOrRightOffset,
    facing: dp.facingPages,
  };
}

function spreadTrimBounds(spread: MasterSpread) {
  const edge = { top: Infinity, left: Infinity, bottom: -Infinity, right: -Infinity };
  for (let p = 0; p < spread.pages.length; p++) {
    const [y1, x1, y2, x2] = spread.pages.item(p).bounds;
    if (y1 === undefined || x1 === undefined || y2 === undefined || x2 === undefined) {
      throw new Error("ページの bounds を取得できませんでした。");
    }
    edge.top = Math.min(edge.top, y1);
    edge.left = Math.min(edge.left, x1);
    edge.bottom = Math.max(edge.bottom, y2);
    edge.right = Math.max(edge.right, x2);
  }
  return edge;
}

function sideOffsets(spread: MasterSpread, bleed: Bleed) {
  if (!bleed.facing) {
    return { left: bleed.inside, right: bleed.outside };
  }
  const first = spread.pages.item(0);
  const last = spread.pages.item(spread.pages.length - 1);
  return {
    left: first.side === PageSideOptions.RIGHT_HAND ? bleed.inside : bleed.outside,
    right: last.side === PageSideOptions.LEFT_HAND ? bleed.inside : bleed.outside,
  };
}

function addGuide(spread: MasterSpread, orientation: HorizontalOrVertical, location: number) {
  const guide = spread.guides.add(undefined, { orientation, location });
  guide.label = LABEL;
  guide.guideColor = GUIDE_COLOR;
}

function removeOldGuides(spread: MasterSpread) {
  for (let i = spread.guides.length - 1; i >= 0; i--) {
    const guide = spread.guides.item(i);
    if (guide.label === LABEL) guide.remove();
  }
}

function showMessage(text: string) {
  const dialog = app.dialogs.add({ name: "裁ち落としガイド", canCancel: false });
  dialog.dialogColumns.add().staticTexts.add({ staticLabel: text });
  dialog.show();
  dialog.destroy();
}

function main() {
  if (app.documents.length === 0) {
    showMessage("ドキュメントを開いてから実行してください。");
    return;
  }

  const master = findActiveMaster();
  if (!master) {
    showMessage("ガイドを引きたい親ページを表示してから実行してください。");
    return;
  }

  app.doScript(
    () => {
      createBleedGuides(master);
    },
    ScriptLanguage.UXPSCRIPT,
    [],
    UndoModes.ENTIRE_SCRIPT,
    "裁ち落としガイドを作成",
  );
  showMessage(`親ページ「${master.name}」に裁ち落としガイドを作成しました。`);
}

main();
