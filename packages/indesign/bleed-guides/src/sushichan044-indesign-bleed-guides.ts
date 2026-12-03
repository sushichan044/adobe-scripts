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
  Page,
  Spread,
  StoryWindow,
  Window,
} from "indesign";

const LABEL = "bleedGuide";
const GUIDE_COLOR = UIColors.MAGENTA;

type Bleed = ReturnType<typeof readBleed>;

interface PageRect {
  page: Page<Spread>;
  top: number;
  left: number;
  bottom: number;
  right: number;
}

function findActiveSpread(): Spread | null {
  const win = app.activeWindow;
  if (!isLayoutWindow(win)) return null;

  const spread = win.activeSpread;
  return spread.constructorName === "Spread" ? spread : null;
}

function isLayoutWindow(win: Window | LayoutWindow | StoryWindow): win is LayoutWindow {
  return win.constructorName === "LayoutWindow";
}

function createBleedGuides(doc: Document, spread: Spread) {
  withSpreadPointCoordinates(doc, () => {
    const bleed = readBleed(doc.documentPreferences);
    removeOldGuides(spread);

    const rects = pageRects(spread);
    const leftmost = rects.reduce((a, b) => (b.left < a.left ? b : a));
    const rightmost = rects.reduce((a, b) => (b.right > a.right ? b : a));
    const top = Math.min(...rects.map((r) => r.top));
    const bottom = Math.max(...rects.map((r) => r.bottom));

    addGuide(spread, HorizontalOrVertical.HORIZONTAL, top - bleed.top);
    addGuide(spread, HorizontalOrVertical.HORIZONTAL, bottom + bleed.bottom);
    addGuide(
      spread,
      HorizontalOrVertical.VERTICAL,
      leftmost.left - leftBleedOf(leftmost.page, bleed),
    );
    addGuide(
      spread,
      HorizontalOrVertical.VERTICAL,
      rightmost.right + rightBleedOf(rightmost.page, bleed),
    );
  });
}

function pageRects(spread: Spread): PageRect[] {
  const rects: PageRect[] = [];
  for (let i = 0; i < spread.pages.length; i++) {
    const page = spread.pages.item(i);
    const [top, left, bottom, right] = page.bounds;
    if (top === undefined || left === undefined || bottom === undefined || right === undefined) {
      throw new Error("ページの bounds を取得できませんでした。");
    }
    rects.push({ page, top, left, bottom, right });
  }
  return rects;
}

function leftBleedOf(page: Page<Spread>, bleed: Bleed): number {
  return page.side === PageSideOptions.LEFT_HAND ? bleed.outside : bleed.inside;
}

function rightBleedOf(page: Page<Spread>, bleed: Bleed): number {
  return page.side === PageSideOptions.LEFT_HAND ? bleed.inside : bleed.outside;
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

function readBleed(dp: DocumentPreference) {
  return {
    top: dp.documentBleedTopOffset,
    bottom: dp.documentBleedBottomOffset,
    inside: dp.documentBleedInsideOrLeftOffset,
    outside: dp.documentBleedOutsideOrRightOffset,
  };
}

function addGuide(spread: Spread, orientation: HorizontalOrVertical, location: number) {
  const guide = spread.guides.add(undefined, { orientation, location });
  guide.label = LABEL;
  guide.guideColor = GUIDE_COLOR;
}

function removeOldGuides(spread: Spread) {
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

  const spread = findActiveSpread();
  if (!spread) {
    showMessage("ガイドを引きたいページを表示してから実行してください。");
    return;
  }

  const doc = app.activeDocument;
  app.doScript(
    () => {
      createBleedGuides(doc, spread);
    },
    ScriptLanguage.UXPSCRIPT,
    [],
    UndoModes.ENTIRE_SCRIPT,
    "裁ち落としガイドを作成",
  );
  showMessage("表示中のスプレッドに裁ち落としガイドを作成しました。");
}

main();
