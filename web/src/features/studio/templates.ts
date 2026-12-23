import { DEFAULT_TARGET_IMAGE } from "@/constants/studio";
import type {
  SpatialBlock,
  SpatialBlockType,
  TemplateDefinition,
  ThemePreset,
} from "@/types";

export function generateBlockId(prefix = "blk"): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 6)}`;
}

export function createBlockByType(
  type: SpatialBlockType,
  accentColor = "#2563eb",
  position?: { x: number; y: number }
): SpatialBlock {
  const id = generateBlockId(type);
  const withPos = (block: SpatialBlock): SpatialBlock =>
    position ? { ...block, x: position.x, y: position.y } : block;

  switch (type) {
    case "group":
      return withPos({
        id,
        type: "group",
        label: "Nhóm (Group)",
        visible: true,
        x: 0,
        y: 0,
        z: 0.05,
        width: 0.6,
        height: 0.4,
        rotationY: 0,
        style: { accentColor, borderRadius: 12, opacity: 1 },
        content: {},
      });
    case "text":
      return withPos({
        id,
        type: "text",
        label: "Chữ tự do",
        visible: true,
        x: 0,
        y: 0.42,
        z: 0.05,
        width: 0.64,
        height: 0.16,
        rotationY: 0,
        style: {
          accentColor,
          borderRadius: 8,
          opacity: 1,
          fontSize: 20,
          fontWeight: "bold",
          textAlign: "center",
          textColor: "#ffffff",
        },
        content: {
          text: "Nhập văn bản tự do",
        },
      });
    case "button":
      return withPos({
        id,
        type: "button",
        label: "Nút bấm (Button)",
        visible: true,
        x: 0,
        y: -0.44,
        z: 0.08,
        width: 0.44,
        height: 0.14,
        rotationY: 0,
        style: { accentColor, borderRadius: 12, opacity: 1 },
        content: {
          ctaLabel: "Khám phá ngay",
          ctaUrl: "https://example.com",
          ctaType: "url",
        },
      });
    case "card":
      return withPos({
        id,
        type: "card",
        label: "Khung thẻ (Card)",
        visible: true,
        x: 0.72,
        y: 0,
        z: 0.06,
        width: 0.56,
        height: 0.44,
        rotationY: 0,
        style: {
          accentColor,
          borderRadius: 16,
          opacity: 0.96,
          fillType: "gradient",
          fillColor: "#18181b",
          fillGradientTo: "#09090b",
          fillGradientAngle: 145,
          fillOpacity: 0.88,
          strokeEnabled: true,
          strokeColor: "#ffffff",
          strokeWidth: 1,
          strokeStyle: "solid",
          shadowEnabled: true,
          shadowColor: "#000000",
          shadowBlur: 28,
          shadowY: 12,
          backdropBlur: 16,
        },
        content: {},
      });
    case "video":
      return withPos({
        id,
        type: "video",
        label: "Video AR",
        visible: true,
        x: 0.74,
        y: 0,
        z: 0.07,
        width: 0.64,
        height: 0.4,
        rotationY: 0,
        style: { accentColor, borderRadius: 16, opacity: 0.98 },
        content: {
          title: "Video giới thiệu",
          videoUrl: "",
          imageUrl: "",
        },
      });
    case "divider":
      return withPos({
        id,
        type: "divider",
        label: "Đường kẻ (Divider)",
        visible: true,
        x: 0,
        y: -0.34,
        z: 0.04,
        width: 0.72,
        height: 0.05,
        rotationY: 0,
        style: { accentColor, borderRadius: 999, opacity: 0.85 },
        content: {},
      });
    case "audio":
      return withPos({
        id,
        type: "audio",
        label: "Thuyết minh Audio",
        visible: true,
        x: 0,
        y: -0.46,
        z: 0.07,
        width: 0.66,
        height: 0.17,
        rotationY: 0,
        style: { accentColor, borderRadius: 16, opacity: 0.96 },
        content: {
          title: "Thuyết minh tự động",
          subtitle: "Nhấn để nghe giới thiệu",
          audioDuration: "01:24",
        },
      });
    case "price":
      return withPos({
        id,
        type: "price",
        label: "Thẻ Giá / Menu",
        visible: true,
        x: 0.68,
        y: -0.22,
        z: 0.08,
        width: 0.48,
        height: 0.28,
        rotationY: -8,
        style: { accentColor, borderRadius: 16, opacity: 0.96 },
        content: {
          title: "Phiên bản đặc biệt",
          price: "490.000đ",
          originalPrice: "650.000đ",
          badgeText: "-25%",
        },
      });
    case "rating":
      return withPos({
        id,
        type: "rating",
        label: "Đánh giá 5★",
        visible: true,
        x: -0.62,
        y: -0.36,
        z: 0.07,
        width: 0.44,
        height: 0.18,
        rotationY: 8,
        style: { accentColor: "#f59e0b", borderRadius: 14, opacity: 0.96 },
        content: {
          rating: 4.9,
          reviewCount: "2.4k đánh giá",
        },
      });
    case "stats":
      return withPos({
        id,
        type: "stats",
        label: "Thẻ Số liệu (KPI)",
        visible: true,
        x: -0.68,
        y: 0.28,
        z: 0.07,
        width: 0.42,
        height: 0.24,
        rotationY: 10,
        style: { accentColor, borderRadius: 16, opacity: 0.95 },
        content: {
          statValue: "98%",
          statLabel: "Khách hàng hài lòng",
        },
      });
    case "social":
      return withPos({
        id,
        type: "social",
        label: "Liên hệ / MXH",
        visible: true,
        x: 0.66,
        y: 0.34,
        z: 0.07,
        width: 0.54,
        height: 0.16,
        rotationY: -8,
        style: { accentColor, borderRadius: 999, opacity: 0.96 },
        content: {
          title: "@revealar.vn",
          ctaLabel: "Theo dõi",
          ctaUrl: "https://instagram.com",
          ctaType: "url",
        },
      });
    case "title":
      return withPos({
        id,
        type: "title",
        label: "Thẻ Tiêu đề",
        visible: true,
        x: 0,
        y: 0.44,
        z: 0.04,
        width: 0.96,
        height: 0.2,
        rotationY: 0,
        style: { accentColor, borderRadius: 16, opacity: 0.96 },
        content: {
          title: "Tiêu đề nổi bật",
          subtitle: "Mô tả ngắn gọn xuất hiện phía trên bức ảnh",
        },
      });
    case "info":
      return withPos({
        id,
        type: "info",
        label: "Thẻ Thông tin",
        visible: true,
        x: -0.78,
        y: 0,
        z: 0.06,
        width: 0.56,
        height: 0.62,
        rotationY: 14,
        style: { accentColor, borderRadius: 16, opacity: 0.95 },
        content: {
          title: "Điểm nổi bật",
          body: "Giới thiệu nhanh câu chuyện hoặc thông số quan trọng.",
          bullets: [
            "Thông tin nổi bật thứ nhất",
            "Thông tin nổi bật thứ hai",
            "Thông tin nổi bật thứ ba",
          ],
        },
      });
    case "cta":
      return withPos({
        id,
        type: "cta",
        label: "Thẻ Hành động (CTA)",
        visible: true,
        x: 0.78,
        y: 0,
        z: 0.06,
        width: 0.56,
        height: 0.62,
        rotationY: -14,
        style: { accentColor, borderRadius: 16, opacity: 0.95 },
        content: {
          title: "Thông tin & Liên kết",
          body: "Mở cửa: 08:00 - 21:00\nĐịa chỉ: Trung tâm thành phố",
          ctaLabel: "Xem chỉ đường",
          ctaUrl: "https://maps.google.com",
          ctaType: "maps",
        },
      });
    case "badge":
      return withPos({
        id,
        type: "badge",
        label: "Nhãn / Giá nổi bật",
        visible: true,
        x: 0.44,
        y: -0.4,
        z: 0.08,
        width: 0.36,
        height: 0.13,
        rotationY: 0,
        style: { accentColor, borderRadius: 999, opacity: 1 },
        content: {
          badgeText: "NEW • 2026",
        },
      });
    default:
      return withPos({
        id,
        type: "image",
        label: "Thẻ Ảnh / Logo",
        visible: true,
        x: -0.5,
        y: -0.35,
        z: 0.06,
        width: 0.44,
        height: 0.32,
        rotationY: 0,
        style: { accentColor, borderRadius: 14, opacity: 1 },
        content: {
          title: "Logo / Ảnh",
          imageUrl: DEFAULT_TARGET_IMAGE,
        },
      });
  }
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * Figma-style composable factory: Card / Title / Info / CTA spawn a pure Card Frame
 * plus independent child Text (and Button) layers nested via parentId.
 */
export function createComposableBlocksByType(
  type: SpatialBlockType,
  accentColor = "#2f7cf6",
  position?: { x: number; y: number },
): SpatialBlock[] {
  if (type === "card" || type === "info") {
    const card = createBlockByType("card", accentColor, position);
    card.label = type === "info" ? "Thẻ Thông tin" : "Khung thẻ (Card)";
    const childZ = round2(card.z + 0.01);
    const padW = round2(card.width - 0.08);

    const heading: SpatialBlock = {
      id: generateBlockId("text"),
      type: "text",
      label: "Tiêu đề (Text)",
      parentId: card.id,
      visible: true,
      x: card.x,
      y: round2(card.y + card.height * 0.25),
      z: childZ,
      width: padW,
      height: 0.11,
      rotationY: card.rotationY,
      style: {
        accentColor,
        opacity: 1,
        fontSize: 16,
        fontWeight: "bold",
        textAlign: "left",
        textColor: "#fafafa",
        lineHeight: 1.25,
      },
      content: {
        text: type === "info" ? "Điểm nổi bật" : "Tiêu đề thẻ",
      },
    };

    const body: SpatialBlock = {
      id: generateBlockId("text"),
      type: "text",
      label: "Nội dung (Text)",
      parentId: card.id,
      visible: true,
      x: card.x,
      y: round2(card.y - card.height * 0.1),
      z: childZ,
      width: padW,
      height: round2(card.height * 0.48),
      rotationY: card.rotationY,
      style: {
        accentColor,
        opacity: 1,
        fontSize: 12,
        fontWeight: "normal",
        textAlign: "left",
        textColor: "#d4d4d8",
        lineHeight: 1.45,
      },
      content: {
        text:
          type === "info"
            ? "• Điểm nổi bật thứ nhất\n• Điểm nổi bật thứ hai"
            : "Chọn từng lớp Text để chỉnh font, màu sắc và vị trí tự do như Figma.",
      },
    };

    return [card, heading, body];
  }

  if (type === "title") {
    const card = createBlockByType(
      "card",
      accentColor,
      position ?? { x: 0, y: 0.44 },
    );
    card.label = "Thanh tiêu đề";
    card.width = 0.96;
    card.height = 0.22;
    const childZ = round2(card.z + 0.01);

    const heading: SpatialBlock = {
      id: generateBlockId("text"),
      type: "text",
      label: "Tiêu đề chính",
      parentId: card.id,
      visible: true,
      x: card.x,
      y: round2(card.y + 0.03),
      z: childZ,
      width: 0.86,
      height: 0.09,
      rotationY: 0,
      style: {
        accentColor,
        opacity: 1,
        fontSize: 18,
        fontWeight: "bold",
        textAlign: "center",
        textColor: "#ffffff",
      },
      content: { text: "Tiêu đề nổi bật" },
    };

    const subtitle: SpatialBlock = {
      id: generateBlockId("text"),
      type: "text",
      label: "Phụ đề",
      parentId: card.id,
      visible: true,
      x: card.x,
      y: round2(card.y - 0.05),
      z: childZ,
      width: 0.86,
      height: 0.07,
      rotationY: 0,
      style: {
        accentColor,
        opacity: 0.9,
        fontSize: 12,
        fontWeight: "normal",
        textAlign: "center",
        textColor: "#d4d4d8",
      },
      content: { text: "Mô tả ngắn phía trên bức ảnh" },
    };

    return [card, heading, subtitle];
  }

  if (type === "cta") {
    const card = createBlockByType(
      "card",
      accentColor,
      position ?? { x: 0.78, y: 0 },
    );
    card.label = "Thẻ Kêu gọi (CTA)";
    card.height = 0.54;
    const childZ = round2(card.z + 0.01);
    const padW = round2(card.width - 0.08);

    const heading: SpatialBlock = {
      id: generateBlockId("text"),
      type: "text",
      label: "Tiêu đề CTA",
      parentId: card.id,
      visible: true,
      x: card.x,
      y: round2(card.y + 0.16),
      z: childZ,
      width: padW,
      height: 0.09,
      rotationY: card.rotationY,
      style: {
        accentColor,
        opacity: 1,
        fontSize: 15,
        fontWeight: "bold",
        textAlign: "left",
        textColor: "#ffffff",
      },
      content: { text: "Thông tin & Liên hệ" },
    };

    const body: SpatialBlock = {
      id: generateBlockId("text"),
      type: "text",
      label: "Mô tả CTA",
      parentId: card.id,
      visible: true,
      x: card.x,
      y: round2(card.y + 0.01),
      z: childZ,
      width: padW,
      height: 0.16,
      rotationY: card.rotationY,
      style: {
        accentColor,
        opacity: 0.95,
        fontSize: 12,
        fontWeight: "normal",
        textAlign: "left",
        textColor: "#d4d4d8",
        lineHeight: 1.4,
      },
      content: { text: "Mở cửa: 08:00 - 21:00\nNhấn nút bên dưới để xem ngay." },
    };

    const btn: SpatialBlock = {
      ...createBlockByType("button", accentColor),
      parentId: card.id,
      label: "Nút hành động",
      x: card.x,
      y: round2(card.y - 0.16),
      z: round2(childZ + 0.005),
      width: padW,
      height: 0.12,
      rotationY: card.rotationY,
      content: {
        ctaLabel: "Xem chỉ đường",
        ctaUrl: "https://maps.google.com",
        ctaType: "maps",
      },
    };

    return [card, heading, body, btn];
  }

  return [createBlockByType(type, accentColor, position)];
}

/**
 * Detach a legacy pre-baked card (title / info / cta / card with text)
 * into a pure Card Frame + independent child Text & Button layers.
 */
export function detachBlockIntoChildLayers(
  block: SpatialBlock,
  accentColor: string,
): { frame: SpatialBlock; children: SpatialBlock[] } {
  const accent = block.style.accentColor || accentColor;
  const frame: SpatialBlock = {
    ...block,
    type: "card",
    collapsed: false,
    style: {
      ...block.style,
      fillType: block.style.fillType ?? "gradient",
      fillColor: block.style.fillColor ?? "#18181b",
      fillGradientTo: block.style.fillGradientTo ?? "#09090b",
      fillGradientAngle: block.style.fillGradientAngle ?? 145,
      fillOpacity: block.style.fillOpacity ?? 0.88,
      strokeEnabled: block.style.strokeEnabled ?? true,
      strokeColor: block.style.strokeColor ?? "#ffffff",
      strokeWidth: block.style.strokeWidth ?? 1,
    },
    content: {},
  };

  const children: SpatialBlock[] = [];
  const childZ = round2(block.z + 0.01);
  const padW = round2(Math.max(0.2, block.width - 0.08));
  const align = block.type === "title" ? "center" : "left";

  const hasTitle = Boolean(block.content.title?.trim());
  const bodyLines = [
    block.content.subtitle?.trim(),
    block.content.body?.trim(),
    ...(block.content.bullets ?? []).map((b) => `• ${b}`),
  ]
    .filter(Boolean)
    .join("\n");
  const hasBody = Boolean(bodyLines);
  const hasCta = block.type === "cta" && Boolean(block.content.ctaLabel?.trim());

  if (hasTitle) {
    children.push({
      id: generateBlockId("text"),
      type: "text",
      label: "Tiêu đề (Text)",
      parentId: frame.id,
      visible: block.visible,
      x: block.x,
      y: round2(block.y + block.height * (hasBody || hasCta ? 0.28 : 0)),
      z: childZ,
      width: padW,
      height: round2(Math.min(0.14, block.height * 0.34)),
      rotationY: block.rotationY,
      style: {
        accentColor: accent,
        opacity: 1,
        fontSize: block.type === "title" ? 18 : 15,
        fontWeight: "bold",
        textAlign: align,
        textColor: "#ffffff",
      },
      content: { text: block.content.title },
    });
  }

  if (hasBody) {
    children.push({
      id: generateBlockId("text"),
      type: "text",
      label: "Nội dung (Text)",
      parentId: frame.id,
      visible: block.visible,
      x: block.x,
      y: round2(
        block.y +
          block.height * (hasCta ? 0.0 : hasTitle ? -0.14 : 0),
      ),
      z: childZ,
      width: padW,
      height: round2(block.height * (hasCta ? 0.38 : 0.48)),
      rotationY: block.rotationY,
      style: {
        accentColor: accent,
        opacity: 0.95,
        fontSize: 12,
        fontWeight: "normal",
        textAlign: align,
        textColor: "#d4d4d8",
        lineHeight: 1.4,
      },
      content: { text: bodyLines },
    });
  }

  if (hasCta) {
    children.push({
      ...createBlockByType("button", accent),
      parentId: frame.id,
      label: "Nút CTA",
      visible: block.visible,
      x: block.x,
      y: round2(block.y - block.height * 0.3),
      z: round2(childZ + 0.005),
      width: padW,
      height: 0.12,
      rotationY: block.rotationY,
      content: {
        ctaLabel: block.content.ctaLabel,
        ctaUrl: block.content.ctaUrl,
        ctaType: block.content.ctaType ?? "url",
      },
    });
  }

  return { frame, children };
}

export const STUDIO_TEMPLATES: TemplateDefinition[] = [
  {
    id: "visionos",
    nameKey: "templates.visionos.name",
    descriptionKey: "templates.visionos.description",
    accentColor: "#6366f1",
    previewBg: "linear-gradient(135deg, #18181b, #09090b)",
    previewText: "#fafafa",
    previewBorder: "rgba(255,255,255,0.18)",
    createStarterBlocks: (title) => [
      {
        id: generateBlockId("title"),
        type: "title",
        label: "Thanh Tiêu đề trên",
        visible: true,
        x: 0,
        y: 0.45,
        z: 0.04,
        width: 0.96,
        height: 0.19,
        rotationY: 0,
        style: { accentColor: "#6366f1", borderRadius: 18, opacity: 0.92 },
        content: {
          title: title || "Trải nghiệm Spatial AR",
          subtitle: "Quét trực tiếp trên trình duyệt • VisionOS Glass",
        },
      },
      {
        id: generateBlockId("info"),
        type: "info",
        label: "Thẻ Điểm nổi bật (Trái)",
        visible: true,
        x: -0.82,
        y: 0,
        z: 0.07,
        width: 0.56,
        height: 0.62,
        rotationY: 14,
        style: { accentColor: "#6366f1", borderRadius: 18, opacity: 0.92 },
        content: {
          title: "Điểm nổi bật",
          body: "Thông tin tương tác hiển thị nổi ngay bên cạnh bức ảnh thật.",
          bullets: [
            "Khử rung 2 tầng 60 FPS",
            "Không cần tải ứng dụng",
            "Chạm vào thẻ để mở chi tiết",
          ],
        },
      },
      {
        id: generateBlockId("cta"),
        type: "cta",
        label: "Thẻ Tham quan & CTA (Phải)",
        visible: true,
        x: 0.82,
        y: 0,
        z: 0.07,
        width: 0.56,
        height: 0.62,
        rotationY: -14,
        style: { accentColor: "#6366f1", borderRadius: 18, opacity: 0.92 },
        content: {
          title: "Thông tin chi tiết",
          body: "Giờ mở cửa: 08:00 - 20:00\nVé tham quan: Miễn phí",
          ctaLabel: "Mở Google Maps",
          ctaUrl: "https://maps.google.com",
          ctaType: "maps",
        },
      },
    ],
  },
  {
    id: "heritage",
    nameKey: "templates.heritage.name",
    descriptionKey: "templates.heritage.description",
    accentColor: "#aa221b",
    previewBg: "linear-gradient(135deg, #fdf7e4, #f2e2b6)",
    previewText: "#2a1a0e",
    previewBorder: "#c69749",
    createStarterBlocks: (title) => [
      {
        id: generateBlockId("title"),
        type: "title",
        label: "Dải Tiêu đề Di sản",
        visible: true,
        x: 0,
        y: 0.45,
        z: 0.04,
        width: 0.98,
        height: 0.2,
        rotationY: 0,
        style: { accentColor: "#aa221b", borderRadius: 12, opacity: 0.98 },
        content: {
          title: title || "Di Sản Văn Hóa Việt Nam",
          subtitle: "Hồ sơ thuyết minh không gian 3D",
        },
      },
      {
        id: generateBlockId("info"),
        type: "info",
        label: "Thẻ Lịch sử (Trái)",
        visible: true,
        x: -0.82,
        y: 0,
        z: 0.06,
        width: 0.56,
        height: 0.64,
        rotationY: 12,
        style: { accentColor: "#aa221b", borderRadius: 12, opacity: 0.98 },
        content: {
          title: "Giá trị lịch sử",
          body: "Công trình kiến trúc mang dấu ấn văn hóa truyền thống đặc sắc.",
          bullets: [
            "Xây dựng từ thế kỷ XI",
            "Di tích quốc gia đặc biệt",
            "Điểm đến văn hóa tiêu biểu",
          ],
        },
      },
      {
        id: generateBlockId("cta"),
        type: "cta",
        label: "Thẻ Hướng dẫn tham quan (Phải)",
        visible: true,
        x: 0.82,
        y: 0,
        z: 0.06,
        width: 0.56,
        height: 0.64,
        rotationY: -12,
        style: { accentColor: "#aa221b", borderRadius: 12, opacity: 0.98 },
        content: {
          title: "Hướng dẫn tham quan",
          body: "Mở cửa: 07:30 - 17:30 hằng ngày\nHỗ trợ thuyết minh tự động",
          ctaLabel: "Chỉ đường tới di tích",
          ctaUrl: "https://maps.google.com",
          ctaType: "maps",
        },
      },
    ],
  },
  {
    id: "minimal",
    nameKey: "templates.minimal.name",
    descriptionKey: "templates.minimal.description",
    accentColor: "#18181b",
    previewBg: "#ffffff",
    previewText: "#09090b",
    previewBorder: "#e4e4e7",
    createStarterBlocks: (title) => [
      {
        id: generateBlockId("title"),
        type: "title",
        label: "Tiêu đề tối giản",
        visible: true,
        x: 0,
        y: 0.44,
        z: 0.03,
        width: 0.92,
        height: 0.18,
        rotationY: 0,
        style: { accentColor: "#18181b", borderRadius: 14, opacity: 0.98 },
        content: {
          title: title || "Bộ sưu tập Mùa Hè",
          subtitle: "Thiết kế tinh gọn • Dễ đọc mọi góc nhìn",
        },
      },
      {
        id: generateBlockId("info"),
        type: "info",
        label: "Thông tin chi tiết",
        visible: true,
        x: -0.8,
        y: 0,
        z: 0.05,
        width: 0.54,
        height: 0.58,
        rotationY: 10,
        style: { accentColor: "#18181b", borderRadius: 14, opacity: 0.98 },
        content: {
          title: "Thông số chính",
          body: "Tóm tắt ngắn gọn các thông tin quan trọng nhất cho người xem.",
          bullets: [
            "Chất liệu cao cấp",
            "Bảo hành 12 tháng",
            "Giao hàng toàn quốc",
          ],
        },
      },
      {
        id: generateBlockId("cta"),
        type: "cta",
        label: "Liên hệ / Đặt lịch",
        visible: true,
        x: 0.8,
        y: 0,
        z: 0.05,
        width: 0.54,
        height: 0.58,
        rotationY: -10,
        style: { accentColor: "#18181b", borderRadius: 14, opacity: 0.98 },
        content: {
          title: "Liên hệ ngay",
          body: "Đặt lịch trải nghiệm hoặc nhận tư vấn trực tiếp.",
          ctaLabel: "Truy cập Website",
          ctaUrl: "https://example.com",
          ctaType: "url",
        },
      },
    ],
  },
  {
    id: "product",
    nameKey: "templates.product.name",
    descriptionKey: "templates.product.description",
    accentColor: "#059669",
    previewBg: "linear-gradient(135deg, #064e3b, #022c22)",
    previewText: "#ecfdf5",
    previewBorder: "rgba(52, 211, 153, 0.35)",
    createStarterBlocks: (title) => [
      {
        id: generateBlockId("badge"),
        type: "badge",
        label: "Nhãn Giá / Ưu đãi",
        visible: true,
        x: 0.42,
        y: 0.44,
        z: 0.09,
        width: 0.36,
        height: 0.13,
        rotationY: 0,
        style: { accentColor: "#059669", borderRadius: 999, opacity: 1 },
        content: {
          badgeText: "299.000đ • -20%",
        },
      },
      {
        id: generateBlockId("title"),
        type: "title",
        label: "Tên sản phẩm",
        visible: true,
        x: -0.18,
        y: 0.44,
        z: 0.04,
        width: 0.68,
        height: 0.18,
        rotationY: 0,
        style: { accentColor: "#059669", borderRadius: 16, opacity: 0.95 },
        content: {
          title: title || "Cà Phê Đặc Sản Rang Mộc",
          subtitle: "100% Arabica Cầu Đất • 250g",
        },
      },
      {
        id: generateBlockId("info"),
        type: "info",
        label: "Thành phần & Hương vị",
        visible: true,
        x: -0.82,
        y: -0.02,
        z: 0.06,
        width: 0.56,
        height: 0.6,
        rotationY: 14,
        style: { accentColor: "#059669", borderRadius: 16, opacity: 0.94 },
        content: {
          title: "Hương vị đặc trưng",
          body: "Rang vừa giữ trọn hậu ngọt tự nhiên và hương hoa quả chín.",
          bullets: [
            "Thu hoạch chín mọng 100%",
            "Rang mới mỗi tuần",
            "Phù hợp Pour-over & Espresso",
          ],
        },
      },
      {
        id: generateBlockId("cta"),
        type: "cta",
        label: "Nút Đặt mua ngay",
        visible: true,
        x: 0.82,
        y: -0.02,
        z: 0.08,
        width: 0.56,
        height: 0.6,
        rotationY: -14,
        style: { accentColor: "#059669", borderRadius: 16, opacity: 0.94 },
        content: {
          title: "Đặt hàng nhanh",
          body: "Miễn phí giao hàng cho đơn từ 2 gói. Tư vấn trực tiếp qua Zalo.",
          ctaLabel: "Mua ngay",
          ctaUrl: "https://example.com",
          ctaType: "url",
        },
      },
    ],
  },
];

export function getTemplateById(id: ThemePreset): TemplateDefinition {
  return (
    STUDIO_TEMPLATES.find((t) => t.id === id) ?? STUDIO_TEMPLATES[0]
  );
}
