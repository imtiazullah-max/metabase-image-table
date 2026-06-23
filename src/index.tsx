import { useState } from "react";
import {
  defineConfig,
  type Column,
  type CreateCustomVisualization,
  type CustomVisualizationProps,
} from "@metabase/custom-viz";

// ─── Types ────────────────────────────────────────────────────────────────────

type ImageSize     = "small" | "medium" | "large" | "xlarge";
type ImageShape    = "square" | "rounded" | "circle" | "natural";
type ImageFit      = "cover" | "contain";
type DefaultView   = "table" | "gallery";
type GalleryCols   = "auto" | "2" | "3" | "4" | "5";

type Settings = {
  imageColumn?:      string;
  imageSize?:        ImageSize;
  imageShape?:       ImageShape;
  imageFit?:         ImageFit;
  accentColor?:      string;
  defaultView?:      DefaultView;
  galleryColumns?:   GalleryCols;
  showRowNumbers?:   boolean;
  showOtherColumns?: boolean;
};

type Col = Column;

// ─── Constants ────────────────────────────────────────────────────────────────

const IMAGE_SIZE_PX: Record<ImageSize, number> = {
  small:  40,
  medium: 72,
  large:  120,
  xlarge: 180,
};

const IMAGE_KEYWORDS = ["url", "image", "img", "photo", "picture", "thumbnail", "avatar", "logo", "icon", "poster", "cover"];

const NUMERIC_TYPES = ["type/Number", "type/Integer", "type/Float", "type/BigInteger", "type/Decimal"];

const GAP = 12;
const TOGGLE_H = 36;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function isNumericCol(c: Col): boolean {
  return NUMERIC_TYPES.some(t => c.base_type === t || c.effective_type === t);
}

function isLikelyImageCol(c: Col): boolean {
  const n = (c.name + " " + (c.display_name ?? "")).toLowerCase();
  return IMAGE_KEYWORDS.some(k => n.includes(k));
}

function isUrl(val: unknown): boolean {
  if (typeof val !== "string") return false;
  return val.startsWith("http://") || val.startsWith("https://");
}

function formatCell(value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "number") {
    if (Math.abs(value) >= 10_000) return new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(value);
    return value.toLocaleString(undefined, { maximumFractionDigits: 2 });
  }
  return String(value);
}

function hexToRgb(hex: string): [number, number, number] {
  const r = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return r ? [parseInt(r[1], 16), parseInt(r[2], 16), parseInt(r[3], 16)] : [80, 158, 227];
}

function withAlpha(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${alpha})`;
}

function imageRadius(shape: ImageShape, sizePx: number): string {
  if (shape === "circle")  return "50%";
  if (shape === "square")  return "0";
  if (shape === "natural") return "6px";
  return "8px"; // rounded
}

// ─── Broken image placeholder ─────────────────────────────────────────────────

function BrokenImage({ size, isDark }: { size: number; isDark: boolean }) {
  const bg  = isDark ? "#1e293b" : "#f1f5f9";
  const fg  = isDark ? "#475569" : "#94a3b8";
  return (
    <div style={{ width: size, height: size, background: bg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
      <svg width={size * 0.4} height={size * 0.4} viewBox="0 0 24 24" fill="none">
        <rect x="3" y="3" width="18" height="18" rx="2" stroke={fg} strokeWidth="1.5"/>
        <path d="M3 16l5-5 4 4 3-3 6 6" stroke={fg} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
        <circle cx="8.5" cy="8.5" r="1.5" fill={fg}/>
        <line x1="4" y1="4" x2="20" y2="20" stroke={fg} strokeWidth="1.5" strokeLinecap="round" opacity="0.5"/>
      </svg>
    </div>
  );
}

// ─── Image cell ───────────────────────────────────────────────────────────────

function ImageCell({ src, sizePx, shape, fit, isDark }: {
  src: string; sizePx: number; shape: ImageShape; fit: ImageFit; isDark: boolean;
}) {
  const [broken, setBroken] = useState(false);
  const radius = imageRadius(shape, sizePx);
  const isNatural = shape === "natural";

  if (broken || !isUrl(src)) return <BrokenImage size={sizePx} isDark={isDark} />;

  return (
    <img
      src={src}
      onError={() => setBroken(true)}
      style={{
        width:        isNatural ? "auto"   : sizePx,
        height:       sizePx,
        maxWidth:     isNatural ? sizePx * 2 : sizePx,
        objectFit:    isNatural ? "contain" : fit,
        borderRadius: radius,
        display:      "block",
        flexShrink:   0,
      }}
    />
  );
}

// ─── View Toggle ──────────────────────────────────────────────────────────────

function ViewToggle({ view, onTable, onGallery, accentColor, isDark }: {
  view: "table" | "gallery"; onTable: () => void; onGallery: () => void;
  accentColor: string; isDark: boolean;
}) {
  const border   = isDark ? "#334155" : "#e2e8f0";
  const mutedTxt = isDark ? "#94a3b8" : "#64748b";

  const btn = (active: boolean, label: string, onClick: () => void) => (
    <button onClick={onClick} style={{
      height: 26, padding: "0 12px", fontSize: 11, fontWeight: 600,
      borderRadius: 13,
      border: `1px solid ${active ? accentColor : border}`,
      background: active ? withAlpha(accentColor, 0.12) : "transparent",
      color: active ? accentColor : mutedTxt,
      cursor: "pointer", outline: "none", fontFamily: "inherit",
      transition: "all 0.15s",
    }}>{label}</button>
  );

  return (
    <div style={{
      display: "flex", alignItems: "center", justifyContent: "flex-end",
      gap: 6, height: TOGGLE_H, padding: "0 12px",
      borderBottom: `1px solid ${isDark ? "#1e293b" : "#f1f5f9"}`,
      flexShrink: 0,
    }}>
      {btn(view === "table",   "Table",   onTable)}
      {btn(view === "gallery", "Gallery", onGallery)}
    </div>
  );
}

// ─── Table View ───────────────────────────────────────────────────────────────

function TableView({ cols, rows, imageColIdx, otherColIdxs, sizePx, shape, fit,
  accentColor, isDark, showRowNumbers, showOther, tableH }: {
  cols: Col[]; rows: unknown[][]; imageColIdx: number; otherColIdxs: number[];
  sizePx: number; shape: ImageShape; fit: ImageFit; accentColor: string;
  isDark: boolean; showRowNumbers: boolean; showOther: boolean; tableH: number;
}) {
  const rowH       = sizePx + 16;
  const headerBg   = isDark ? "#1e293b" : withAlpha(accentColor, 0.07);
  const headerTxt  = isDark ? "#cbd5e1" : "#334155";
  const border     = isDark ? "#1e293b" : "#f1f5f9";
  const evenBg     = isDark ? "#0f172a" : "#f8fafc";
  const oddBg      = isDark ? "#111827" : "#ffffff";
  const cellTxt    = isDark ? "#e2e8f0" : "#0f172a";
  const mutedTxt   = isDark ? "#64748b" : "#94a3b8";

  const visibleOtherIdxs = showOther ? otherColIdxs : [];

  const thStyle = (align: "left" | "center"): React.CSSProperties => ({
    padding: "8px 12px", textAlign: align, fontSize: 11, fontWeight: 700,
    textTransform: "uppercase", letterSpacing: "0.05em", color: headerTxt,
    borderBottom: `2px solid ${accentColor}`,
    borderTop: `2px solid ${accentColor}`,
    background: headerBg, whiteSpace: "nowrap",
    // No sticky — it causes DOM traversal that triggers Metabase's sandbox protection
  });

  const tdStyle = (align: "left" | "right"): React.CSSProperties => ({
    padding: `8px 12px`, textAlign: align, fontSize: 13,
    borderBottom: `1px solid ${border}`,
    verticalAlign: "middle", color: cellTxt,
    maxWidth: 260, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
  });

  return (
    <div style={{ height: tableH, overflowY: "scroll", overflowX: "auto", display: "block" }}>
      <table style={{ borderCollapse: "collapse", width: "100%", tableLayout: "auto" }}>
        <thead>
          <tr>
            {showRowNumbers && <th style={thStyle("center")}>#</th>}
            <th style={thStyle("center")}>
              {cols[imageColIdx]?.display_name ?? cols[imageColIdx]?.name ?? "Image"}
            </th>
            {visibleOtherIdxs.map(ci => (
              <th key={ci} style={thStyle(isNumericCol(cols[ci]) ? "left" : "left")}>
                {cols[ci]?.display_name ?? cols[ci]?.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, ri) => (
            <tr key={ri} style={{ background: ri % 2 === 0 ? evenBg : oddBg, height: rowH }}>
              {showRowNumbers && (
                <td style={{ ...tdStyle("left"), textAlign: "center", color: mutedTxt, fontSize: 11, width: 36 }}>
                  {ri + 1}
                </td>
              )}
              <td style={{ padding: "8px 12px", borderBottom: `1px solid ${border}`, verticalAlign: "middle" }}>
                <ImageCell src={String(row[imageColIdx] ?? "")} sizePx={sizePx} shape={shape} fit={fit} isDark={isDark} />
              </td>
              {visibleOtherIdxs.map(ci => (
                <td key={ci} style={tdStyle(isNumericCol(cols[ci]) ? "right" : "left")}>
                  {formatCell(row[ci])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ─── Gallery View ─────────────────────────────────────────────────────────────

function GalleryView({ cols, rows, imageColIdx, otherColIdxs, sizePx, shape, fit,
  accentColor, isDark, numCols, galleryH }: {
  cols: Col[]; rows: unknown[][]; imageColIdx: number; otherColIdxs: number[];
  sizePx: number; shape: ImageShape; fit: ImageFit; accentColor: string;
  isDark: boolean; numCols: number; galleryH: number;
}) {
  const cardBg     = isDark ? "#1e293b" : "#ffffff";
  const cardBorder = isDark ? "#334155" : "#e2e8f0";
  const titleTxt   = isDark ? "#f1f5f9" : "#0f172a";
  const metaTxt    = isDark ? "#94a3b8" : "#64748b";
  const shadow     = isDark ? "0 2px 8px rgba(0,0,0,0.4)" : "0 1px 4px rgba(0,0,0,0.08)";

  // First non-image text col = card title; rest = key-value pairs
  const [titleIdx, ...kvIdxs] = otherColIdxs;
  const imgRadius = imageRadius(shape, sizePx);
  const imgRadiusTop = shape === "circle" || shape === "square" ? imgRadius
    : shape === "natural" ? "6px 6px 0 0" : "8px 8px 0 0";

  return (
    <div style={{ height: galleryH, overflowY: "auto", overflowX: "hidden" }}>
      <div style={{
        display: "flex", flexWrap: "wrap",
        gap: GAP, padding: GAP, alignContent: "flex-start",
      }}>
        {rows.map((row, ri) => {
          const imgSrc    = String(row[imageColIdx] ?? "");
          const cardImgH  = sizePx;
          const cardW     = `calc(${100 / numCols}% - ${GAP * (numCols - 1) / numCols}px)`;

          return (
            <div key={ri} style={{
              width: cardW, background: cardBg, borderRadius: 10,
              border: `1px solid ${cardBorder}`, boxShadow: shadow,
              overflow: "hidden", flexShrink: 0,
            }}>
              {/* Image */}
              <div style={{ width: "100%", height: cardImgH, overflow: "hidden", background: isDark ? "#0f172a" : "#f8fafc" }}>
                <ImageCell src={imgSrc} sizePx={cardImgH} shape={shape === "circle" ? "rounded" : shape} fit={fit} isDark={isDark} />
              </div>

              {/* Caption */}
              <div style={{ padding: "10px 12px 12px" }}>
                {titleIdx !== undefined && (
                  <div style={{ fontSize: 13, fontWeight: 700, color: titleTxt, marginBottom: 6, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {formatCell(row[titleIdx])}
                  </div>
                )}
                {kvIdxs.slice(0, 3).map(ci => (
                  <div key={ci} style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: metaTxt, marginTop: 3 }}>
                    <span style={{ fontWeight: 500 }}>{cols[ci]?.display_name ?? cols[ci]?.name}</span>
                    <span style={{ color: isNumericCol(cols[ci]) ? accentColor : metaTxt, fontWeight: isNumericCol(cols[ci]) ? 600 : 400 }}>
                      {formatCell(row[ci])}
                    </span>
                  </div>
                ))}
              </div>

              {/* Accent bottom bar */}
              <div style={{ height: 2, background: `linear-gradient(90deg, ${accentColor}, ${withAlpha(accentColor, 0)})` }} />
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Visualization ────────────────────────────────────────────────────────────

const createVisualization: CreateCustomVisualization<Settings> = ({ defineSetting }) => {
  const VisualizationComponent = ({
    series, settings, width, height, colorScheme,
  }: CustomVisualizationProps<Settings>) => {
    if (width == null || height == null) return null;

    const isDark       = colorScheme === "dark";
    const accentColor  = settings.accentColor ?? "#509EE3";
    const sizePx       = IMAGE_SIZE_PX[settings.imageSize ?? "medium"];
    const shape        = settings.imageShape ?? "rounded";
    const fit          = settings.imageFit ?? "cover";
    const showRownums  = settings.showRowNumbers ?? false;
    const showOther    = settings.showOtherColumns !== false;

    const [view, setView] = useState<"table" | "gallery">(settings.defaultView ?? "table");

    const data = series[0]?.data;
    const cols              = data?.cols ?? [];
    const rows: unknown[][] = data?.rows ?? [];

    // ── Detect image column ──
    const imageColName = settings.imageColumn
      ?? cols.find(isLikelyImageCol)?.name
      ?? cols.find(c => !isNumericCol(c))?.name;

    const imageColIdx   = cols.findIndex(c => c.name === imageColName);
    const otherColIdxs  = cols.map((_, i) => i).filter(i => i !== imageColIdx);

    if (rows.length === 0) return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width, height, fontSize: 13, color: isDark ? "#94a3b8" : "#64748b" }}>
        No data to display.
      </div>
    );

    // ── Gallery column count ──
    const gcSetting = settings.galleryColumns ?? "auto";
    let galleryCols: number;
    if (gcSetting !== "auto") galleryCols = parseInt(gcSetting);
    else if (width < 400)     galleryCols = 2;
    else if (width < 700)     galleryCols = 3;
    else if (width < 1000)    galleryCols = 4;
    else                      galleryCols = 5;

    const contentH = height - TOGGLE_H;

    return (
      <div style={{ width, height, display: "flex", flexDirection: "column", fontFamily: "inherit", background: isDark ? "#0f172a" : "#ffffff", borderRadius: 8 }}>
        <ViewToggle
          view={view}
          onTable={() => setView("table")}
          onGallery={() => setView("gallery")}
          accentColor={accentColor}
          isDark={isDark}
        />

        {view === "table" ? (
          <TableView
            cols={cols} rows={rows}
            imageColIdx={imageColIdx < 0 ? 0 : imageColIdx}
            otherColIdxs={otherColIdxs}
            sizePx={sizePx} shape={shape} fit={fit}
            accentColor={accentColor} isDark={isDark}
            showRowNumbers={showRownums} showOther={showOther}
            tableH={contentH}
          />
        ) : (
          <GalleryView
            cols={cols} rows={rows}
            imageColIdx={imageColIdx < 0 ? 0 : imageColIdx}
            otherColIdxs={otherColIdxs}
            sizePx={sizePx} shape={shape} fit={fit}
            accentColor={accentColor} isDark={isDark}
            numCols={galleryCols} galleryH={contentH}
          />
        )}
      </div>
    );
  };

  return defineConfig<Settings>({
    id: "image-table",
    getName: () => "Image Table",
    minSize: { width: 3, height: 3 },
    defaultSize: { width: 10, height: 6 },
    noHeader: false,

    checkRenderable(series) {
      const data = series[0]?.data;
      if (!data || data.rows.length === 0) throw new Error("No data to display.");
    },

    settings: {
      // ── Data ──
      imageColumn: defineSetting({
        id: "imageColumn", title: "Image URL column",
        getSection: () => "Data", widget: "field",
        getProps: s => {
          const cols = s[0]?.data.cols ?? [];
          return { columns: cols, options: cols.map(c => ({ name: c.display_name ?? c.name, value: c.name })) };
        },
      }),

      // ── Style ──
      imageSize: defineSetting({
        id: "imageSize", title: "Image size",
        getSection: () => "Style", widget: "select",
        getDefault: () => "medium" as ImageSize,
        getProps: () => ({ options: [
          { name: "Small  (40px)",  value: "small"  },
          { name: "Medium (72px)",  value: "medium" },
          { name: "Large  (120px)", value: "large"  },
          { name: "XL     (180px)", value: "xlarge" },
        ]}),
      }),
      imageShape: defineSetting({
        id: "imageShape", title: "Image shape",
        getSection: () => "Style", widget: "select",
        getDefault: () => "rounded" as ImageShape,
        getProps: () => ({ options: [
          { name: "Rounded corners", value: "rounded" },
          { name: "Square",          value: "square"  },
          { name: "Circle",          value: "circle"  },
          { name: "Natural ratio",   value: "natural" },
        ]}),
      }),
      imageFit: defineSetting({
        id: "imageFit", title: "Image fit",
        getSection: () => "Style", widget: "select",
        getDefault: () => "cover" as ImageFit,
        getProps: () => ({ options: [
          { name: "Cover (crop to fill)", value: "cover"   },
          { name: "Contain (letterbox)",  value: "contain" },
        ]}),
      }),
      accentColor: defineSetting({
        id: "accentColor", title: "Accent color",
        getSection: () => "Style", widget: "color", getDefault: () => "#509EE3",
      }),

      // ── Layout ──
      defaultView: defineSetting({
        id: "defaultView", title: "Default view",
        getSection: () => "Layout", widget: "select",
        getDefault: () => "table" as DefaultView,
        getProps: () => ({ options: [
          { name: "Table",   value: "table"   },
          { name: "Gallery", value: "gallery" },
        ]}),
      }),
      galleryColumns: defineSetting({
        id: "galleryColumns", title: "Gallery columns",
        getSection: () => "Layout", widget: "select",
        getDefault: () => "auto" as GalleryCols,
        getProps: () => ({ options: [
          { name: "Auto", value: "auto" },
          { name: "2",    value: "2"    },
          { name: "3",    value: "3"    },
          { name: "4",    value: "4"    },
          { name: "5",    value: "5"    },
        ]}),
      }),
      showRowNumbers: defineSetting({
        id: "showRowNumbers", title: "Show row numbers",
        getSection: () => "Layout", widget: "toggle", getDefault: () => false,
      }),
      showOtherColumns: defineSetting({
        id: "showOtherColumns", title: "Show other columns",
        getSection: () => "Layout", widget: "toggle", getDefault: () => true,
      }),
    },

    VisualizationComponent,
  });
};

export default createVisualization;
