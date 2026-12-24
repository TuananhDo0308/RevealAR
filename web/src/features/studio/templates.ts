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

  if (type === "price") {
    const card = createBlockByType(
      "card",
      accentColor,
      position ?? { x: 0.68, y: -0.22 },
    );
    card.label = "Thẻ Giá / Menu";
    card.width = 0.52;
    card.height = 0.3;
    const childZ = round2(card.z + 0.005);

    const name: SpatialBlock = {
      id: generateBlockId("text"),
      type: "text",
      label: "Tên gói / Sản phẩm",
      parentId: card.id,
      visible: true,
      x: round2(card.x - 0.08),
      y: round2(card.y + 0.08),
      z: childZ,
      width: 0.3,
      height: 0.07,
      rotationY: card.rotationY,
      style: {
        accentColor,
        opacity: 0.9,
        fontSize: 12,
        fontWeight: "medium",
        textAlign: "left",
        textColor: "#d4d4d8",
      },
      content: { text: "Phiên bản đặc biệt" },
    };

    const discount: SpatialBlock = {
      ...createBlockByType("badge", accentColor),
      parentId: card.id,
      label: "Nhãn giảm giá",
      x: round2(card.x + 0.14),
      y: round2(card.y + 0.08),
      z: childZ,
      width: 0.16,
      height: 0.08,
      rotationY: card.rotationY,
      content: { badgeText: "-25%" },
    };

    const priceVal: SpatialBlock = {
      id: generateBlockId("text"),
      type: "text",
      label: "Giá bán",
      parentId: card.id,
      visible: true,
      x: round2(card.x - 0.05),
      y: round2(card.y - 0.04),
      z: childZ,
      width: 0.36,
      height: 0.11,
      rotationY: card.rotationY,
      style: {
        accentColor,
        opacity: 1,
        fontSize: 22,
        fontWeight: "bold",
        textAlign: "left",
        textColor: "#ffffff",
      },
      content: { text: "490.000đ" },
    };

    const oldPrice: SpatialBlock = {
      id: generateBlockId("text"),
      type: "text",
      label: "Giá gốc",
      parentId: card.id,
      visible: true,
      x: round2(card.x + 0.14),
      y: round2(card.y - 0.05),
      z: childZ,
      width: 0.18,
      height: 0.07,
      rotationY: card.rotationY,
      style: {
        accentColor,
        opacity: 0.6,
        fontSize: 11,
        fontWeight: "normal",
        textAlign: "right",
        textColor: "#a1a1aa",
      },
      content: { text: "650.000đ" },
    };

    return [card, name, discount, priceVal, oldPrice];
  }

  if (type === "rating") {
    const card = createBlockByType(
      "card",
      accentColor,
      position ?? { x: -0.62, y: -0.36 },
    );
    card.label = "Đánh giá 5★";
    card.width = 0.48;
    card.height = 0.2;
    const childZ = round2(card.z + 0.005);

    const stars: SpatialBlock = {
      id: generateBlockId("text"),
      type: "text",
      label: "Số sao",
      parentId: card.id,
      visible: true,
      x: round2(card.x - 0.09),
      y: card.y,
      z: childZ,
      width: 0.24,
      height: 0.1,
      rotationY: card.rotationY,
      style: {
        accentColor: "#f59e0b",
        opacity: 1,
        fontSize: 16,
        fontWeight: "bold",
        textAlign: "left",
        textColor: "#fbbf24",
      },
      content: { text: "★★★★★" },
    };

    const score: SpatialBlock = {
      id: generateBlockId("text"),
      type: "text",
      label: "Điểm số",
      parentId: card.id,
      visible: true,
      x: round2(card.x + 0.12),
      y: round2(card.y + 0.03),
      z: childZ,
      width: 0.18,
      height: 0.08,
      rotationY: card.rotationY,
      style: {
        accentColor,
        opacity: 1,
        fontSize: 16,
        fontWeight: "bold",
        textAlign: "right",
        textColor: "#ffffff",
      },
      content: { text: "4.9" },
    };

    const count: SpatialBlock = {
      id: generateBlockId("text"),
      type: "text",
      label: "Lượt đánh giá",
      parentId: card.id,
      visible: true,
      x: round2(card.x + 0.1),
      y: round2(card.y - 0.04),
      z: childZ,
      width: 0.22,
      height: 0.06,
      rotationY: card.rotationY,
      style: {
        accentColor,
        opacity: 0.75,
        fontSize: 10,
        fontWeight: "normal",
        textAlign: "right",
        textColor: "#a1a1aa",
      },
      content: { text: "2.4k đánh giá" },
    };

    return [card, stars, score, count];
  }

  if (type === "stats") {
    const card = createBlockByType(
      "card",
      accentColor,
      position ?? { x: -0.68, y: 0.28 },
    );
    card.label = "Thẻ Số liệu (KPI)";
    card.width = 0.44;
    card.height = 0.26;
    const childZ = round2(card.z + 0.005);

    const value: SpatialBlock = {
      id: generateBlockId("text"),
      type: "text",
      label: "Giá trị KPI",
      parentId: card.id,
      visible: true,
      x: card.x,
      y: round2(card.y + 0.03),
      z: childZ,
      width: 0.36,
      height: 0.12,
      rotationY: card.rotationY,
      style: {
        accentColor,
        opacity: 1,
        fontSize: 28,
        fontWeight: "bold",
        textAlign: "center",
        textColor: accentColor,
      },
      content: { text: "98%" },
    };

    const desc: SpatialBlock = {
      id: generateBlockId("text"),
      type: "text",
      label: "Mô tả KPI",
      parentId: card.id,
      visible: true,
      x: card.x,
      y: round2(card.y - 0.06),
      z: childZ,
      width: 0.38,
      height: 0.07,
      rotationY: card.rotationY,
      style: {
        accentColor,
        opacity: 0.85,
        fontSize: 11,
        fontWeight: "medium",
        textAlign: "center",
        textColor: "#d4d4d8",
      },
      content: { text: "Khách hàng hài lòng" },
    };

    return [card, value, desc];
  }

  if (type === "social") {
    const card = createBlockByType(
      "card",
      accentColor,
      position ?? { x: 0.66, y: 0.34 },
    );
    card.label = "Liên hệ / MXH";
    card.width = 0.58;
    card.height = 0.17;
    card.style.borderRadius = 999;
    const childZ = round2(card.z + 0.005);

    const handle: SpatialBlock = {
      id: generateBlockId("text"),
      type: "text",
      label: "Tên tài khoản",
      parentId: card.id,
      visible: true,
      x: round2(card.x - 0.1),
      y: card.y,
      z: childZ,
      width: 0.3,
      height: 0.09,
      rotationY: card.rotationY,
      style: {
        accentColor,
        opacity: 1,
        fontSize: 13,
        fontWeight: "semibold",
        textAlign: "left",
        textColor: "#ffffff",
      },
      content: { text: "@revealar.vn" },
    };

    const followBtn: SpatialBlock = {
      ...createBlockByType("button", accentColor),
      parentId: card.id,
      label: "Nút Theo dõi",
      x: round2(card.x + 0.16),
      y: card.y,
      z: childZ,
      width: 0.2,
      height: 0.1,
      rotationY: card.rotationY,
      style: { accentColor, borderRadius: 999, opacity: 1 },
      content: {
        ctaLabel: "Theo dõi",
        ctaUrl: "https://instagram.com",
        ctaType: "url",
      },
    };

    return [card, handle, followBtn];
  }

  if (type === "audio") {
    const card = createBlockByType(
      "card",
      accentColor,
      position ?? { x: 0, y: -0.46 },
    );
    card.label = "Thuyết minh Audio";
    card.width = 0.66;
    card.height = 0.18;
    const childZ = round2(card.z + 0.005);

    const playPill: SpatialBlock = {
      ...createBlockByType("badge", accentColor),
      parentId: card.id,
      label: "Nút phát Audio",
      x: round2(card.x - 0.21),
      y: card.y,
      z: childZ,
      width: 0.18,
      height: 0.09,
      rotationY: card.rotationY,
      content: { badgeText: "▶ 01:24" },
    };

    const titleText: SpatialBlock = {
      id: generateBlockId("text"),
      type: "text",
      label: "Tiêu đề Audio",
      parentId: card.id,
      visible: true,
      x: round2(card.x + 0.08),
      y: round2(card.y + 0.03),
      z: childZ,
      width: 0.4,
      height: 0.07,
      rotationY: card.rotationY,
      style: {
        accentColor,
        opacity: 1,
        fontSize: 13,
        fontWeight: "semibold",
        textAlign: "left",
        textColor: "#ffffff",
      },
      content: { text: "Thuyết minh tự động" },
    };

    const subText: SpatialBlock = {
      id: generateBlockId("text"),
      type: "text",
      label: "Mô tả Audio",
      parentId: card.id,
      visible: true,
      x: round2(card.x + 0.08),
      y: round2(card.y - 0.03),
      z: childZ,
      width: 0.4,
      height: 0.06,
      rotationY: card.rotationY,
      style: {
        accentColor,
        opacity: 0.75,
        fontSize: 10,
        fontWeight: "normal",
        textAlign: "left",
        textColor: "#a1a1aa",
      },
      content: { text: "Nhấn để nghe giới thiệu" },
    };

    return [card, playPill, titleText, subText];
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
  theme: ThemePreset = "visionos",
): { frame: SpatialBlock; children: SpatialBlock[] } {
  const accent = block.style.accentColor || accentColor;
  const isHeritage = theme === "heritage";
  const isMinimal = theme === "minimal";
  const isProduct = theme === "product";

  const themeFill = isHeritage
    ? {
        fillType: "gradient" as const,
        fillColor: "#fdf7e4",
        fillGradientTo: "#f2e2b6",
        strokeColor: "#c69749",
        strokeWidth: 2,
      }
    : isMinimal
      ? {
          fillType: "solid" as const,
          fillColor: "#ffffff",
          fillOpacity: 0.97,
          strokeColor: "#18181b",
          strokeWidth: 1,
        }
      : isProduct
        ? {
            fillType: "gradient" as const,
            fillColor: "#091812",
            fillGradientTo: "#06100c",
            strokeColor: accent,
            strokeWidth: 1,
          }
        : {
            fillType: "gradient" as const,
            fillColor: "#18181b",
            fillGradientTo: "#09090b",
            strokeColor: "#ffffff",
            strokeWidth: 1,
          };

  const primaryTextColor = isHeritage
    ? "#2a1a0e"
    : isMinimal
      ? "#09090b"
      : "#fafafa";
  const mutedTextColor = isHeritage
    ? "#5b4129"
    : isMinimal
      ? "#52525b"
      : "#d4d4d8";

  const frame: SpatialBlock = {
    ...block,
    type: "card",
    collapsed: false,
    style: {
      ...block.style,
      fillType: block.style.fillType ?? themeFill.fillType,
      fillColor: block.style.fillColor ?? themeFill.fillColor,
      fillGradientTo: block.style.fillGradientTo ?? themeFill.fillGradientTo,
      fillGradientAngle: block.style.fillGradientAngle ?? 145,
      fillOpacity: block.style.fillOpacity ?? themeFill.fillOpacity ?? 0.9,
      strokeEnabled: block.style.strokeEnabled ?? true,
      strokeColor: block.style.strokeColor ?? themeFill.strokeColor,
      strokeWidth: block.style.strokeWidth ?? themeFill.strokeWidth,
    },
    content: {},
  };

  const children: SpatialBlock[] = [];
  const childZ = round2(block.z + 0.004);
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
        fontSize: block.type === "title" ? 16 : 14,
        fontWeight: "bold",
        textAlign: align,
        textColor: primaryTextColor,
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
        fontSize: 11,
        fontWeight: "normal",
        textAlign: align,
        textColor: mutedTextColor,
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
      z: round2(childZ + 0.002),
      width: padW,
      height: 0.11,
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

function decomposeStarterList(
  rawBlocks: SpatialBlock[],
  accentColor: string,
  theme: ThemePreset,
): SpatialBlock[] {
  return rawBlocks.flatMap((blk) => {
    if (blk.type === "title" || blk.type === "info" || blk.type === "cta") {
      const { frame, children } = detachBlockIntoChildLayers(
        blk,
        accentColor,
        theme,
      );
      return [frame, ...children];
    }
    return [blk];
  });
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
    createStarterBlocks: (title) =>
      decomposeStarterList(
        [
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
        "#6366f1",
        "visionos",
      ),
  },
  {
    id: "heritage",
    nameKey: "templates.heritage.name",
    descriptionKey: "templates.heritage.description",
    accentColor: "#aa221b",
    previewBg: "linear-gradient(135deg, #fdf7e4, #f2e2b6)",
    previewText: "#2a1a0e",
    previewBorder: "#c69749",
    createStarterBlocks: (title) =>
      decomposeStarterList(
        [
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
        "#aa221b",
        "heritage",
      ),
  },
  {
    id: "minimal",
    nameKey: "templates.minimal.name",
    descriptionKey: "templates.minimal.description",
    accentColor: "#18181b",
    previewBg: "#ffffff",
    previewText: "#09090b",
    previewBorder: "#e4e4e7",
    createStarterBlocks: (title) =>
      decomposeStarterList(
        [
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
        "#18181b",
        "minimal",
      ),
  },
  {
    id: "product",
    nameKey: "templates.product.name",
    descriptionKey: "templates.product.description",
    accentColor: "#059669",
    previewBg: "linear-gradient(135deg, #064e3b, #022c22)",
    previewText: "#ecfdf5",
    previewBorder: "rgba(52, 211, 153, 0.35)",
    createStarterBlocks: (title) =>
      decomposeStarterList(
        [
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
        "#059669",
        "product",
      ),
  },
  {
    id: "menu",
    nameKey: "templates.menu.name",
    descriptionKey: "templates.menu.description",
    accentColor: "#ea580c",
    previewBg: "linear-gradient(145deg, #271710, #160d09)",
    previewText: "#fff7ed",
    previewBorder: "rgba(251, 146, 60, 0.35)",
    createStarterBlocks: (title) =>
      decomposeStarterList(
        [
          {
            id: generateBlockId("title"),
            type: "title",
            label: "Tên món đặc trưng",
            visible: true,
            x: -0.14,
            y: 0.44,
            z: 0.04,
            width: 0.72,
            height: 0.18,
            rotationY: 0,
            style: { accentColor: "#ea580c", borderRadius: 16, opacity: 0.96 },
            content: {
              title: title || "Bò Wagyu Nướng Than Hoa",
              subtitle: "Chef's Signature • Phục vụ kèm sốt tiêu đen",
            },
          },
          {
            id: generateBlockId("badge"),
            type: "badge",
            label: "Giá món",
            visible: true,
            x: 0.42,
            y: 0.44,
            z: 0.08,
            width: 0.32,
            height: 0.13,
            rotationY: 0,
            style: { accentColor: "#ea580c", borderRadius: 999, opacity: 1 },
            content: { badgeText: "385.000đ" },
          },
          {
            id: generateBlockId("info"),
            type: "info",
            label: "Thành phần & Khẩu vị",
            visible: true,
            x: -0.8,
            y: -0.02,
            z: 0.06,
            width: 0.54,
            height: 0.56,
            rotationY: 14,
            style: { accentColor: "#ea580c", borderRadius: 16, opacity: 0.95 },
            content: {
              title: "Nguyên liệu tuyển chọn",
              body: "Thịt bò Wagyu A5 nướng vừa chín tới, giữ trọn vị ngọt mềm.",
              bullets: [
                "Năng lượng: 520 kcal",
                "Đề xuất rượu: Cabernet Sauvignon",
                "Thời gian chuẩn bị: 15 phút",
              ],
            },
          },
          {
            id: generateBlockId("cta"),
            type: "cta",
            label: "Gọi món / Đặt bàn",
            visible: true,
            x: 0.8,
            y: -0.02,
            z: 0.07,
            width: 0.54,
            height: 0.56,
            rotationY: -14,
            style: { accentColor: "#ea580c", borderRadius: 16, opacity: 0.95 },
            content: {
              title: "Ưu đãi gọi combo",
              body: "Tặng kèm 1 ly vang đỏ khi đặt bàn trước qua website.",
              ctaLabel: "Đặt bàn ngay",
              ctaUrl: "https://example.com",
              ctaType: "url",
            },
          },
        ],
        "#ea580c",
        "visionos",
      ),
  },
  {
    id: "event",
    nameKey: "templates.event.name",
    descriptionKey: "templates.event.description",
    accentColor: "#7c3aed",
    previewBg: "linear-gradient(145deg, #1e1038, #0f081e)",
    previewText: "#f5f3ff",
    previewBorder: "rgba(167, 139, 250, 0.35)",
    createStarterBlocks: (title) =>
      decomposeStarterList(
        [
          {
            id: generateBlockId("badge"),
            type: "badge",
            label: "Nhãn Sự kiện",
            visible: true,
            x: 0,
            y: 0.54,
            z: 0.09,
            width: 0.34,
            height: 0.11,
            rotationY: 0,
            style: { accentColor: "#7c3aed", borderRadius: 999, opacity: 1 },
            content: { badgeText: "LIVE • 2026" },
          },
          {
            id: generateBlockId("title"),
            type: "title",
            label: "Tiêu đề Sự kiện",
            visible: true,
            x: 0,
            y: 0.38,
            z: 0.05,
            width: 0.94,
            height: 0.18,
            rotationY: 0,
            style: { accentColor: "#7c3aed", borderRadius: 16, opacity: 0.95 },
            content: {
              title: title || "Design & Tech Summit 2026",
              subtitle: "18:00 — 21:30 • Trung tâm Hội nghị TP.HCM",
            },
          },
          {
            id: generateBlockId("info"),
            type: "info",
            label: "Lịch trình chính",
            visible: true,
            x: -0.8,
            y: -0.04,
            z: 0.06,
            width: 0.56,
            height: 0.56,
            rotationY: 14,
            style: { accentColor: "#7c3aed", borderRadius: 16, opacity: 0.94 },
            content: {
              title: "Lịch trình nổi bật",
              body: "Gặp gỡ hơn 20 diễn giả đầu ngành công nghệ & sáng tạo.",
              bullets: [
                "18:00 — Check-in & Triển lãm AR",
                "19:00 — Keynote: Spatial Web",
                "20:30 — Networking & Mini-game",
              ],
            },
          },
          {
            id: generateBlockId("cta"),
            type: "cta",
            label: "Đăng ký tham dự",
            visible: true,
            x: 0.8,
            y: -0.04,
            z: 0.08,
            width: 0.56,
            height: 0.56,
            rotationY: -14,
            style: { accentColor: "#7c3aed", borderRadius: 16, opacity: 0.94 },
            content: {
              title: "Giữ chỗ miễn phí",
              body: "Quét mã check-in nhanh tại cổng và nhận bộ quà tặng sự kiện.",
              ctaLabel: "Đăng ký RSVP",
              ctaUrl: "https://example.com",
              ctaType: "url",
            },
          },
        ],
        "#7c3aed",
        "visionos",
      ),
  },
  {
    id: "businessCard",
    nameKey: "templates.businessCard.name",
    descriptionKey: "templates.businessCard.description",
    accentColor: "#0ea5e9",
    previewBg: "linear-gradient(145deg, #0f172a, #020617)",
    previewText: "#f0f9ff",
    previewBorder: "rgba(56, 189, 248, 0.32)",
    createStarterBlocks: (title) =>
      decomposeStarterList(
        [
          {
            id: generateBlockId("title"),
            type: "title",
            label: "Họ tên & Chức danh",
            visible: true,
            x: 0,
            y: 0.44,
            z: 0.05,
            width: 0.92,
            height: 0.19,
            rotationY: 0,
            style: { accentColor: "#0ea5e9", borderRadius: 16, opacity: 0.96 },
            content: {
              title: title || "Nguyễn Minh Anh",
              subtitle: "Product Design Lead • RevealAR Studio",
            },
          },
          {
            id: generateBlockId("info"),
            type: "info",
            label: "Hồ sơ & Chuyên môn",
            visible: true,
            x: -0.8,
            y: -0.02,
            z: 0.06,
            width: 0.54,
            height: 0.54,
            rotationY: 14,
            style: { accentColor: "#0ea5e9", borderRadius: 16, opacity: 0.95 },
            content: {
              title: "Kinh nghiệm & Dự án",
              body: "8+ năm thiết kế sản phẩm số, WebAR tương tác và hệ thống Design System.",
              bullets: [
                "50+ chiến dịch AR thương hiệu",
                "Diễn giả Vietnam Design Week",
                "TP. Hồ Chí Minh, Việt Nam",
              ],
            },
          },
          {
            id: generateBlockId("cta"),
            type: "cta",
            label: "Liên hệ nhanh",
            visible: true,
            x: 0.8,
            y: -0.02,
            z: 0.08,
            width: 0.54,
            height: 0.54,
            rotationY: -14,
            style: { accentColor: "#0ea5e9", borderRadius: 16, opacity: 0.95 },
            content: {
              title: "Kết nối trực tiếp",
              body: "Bấm bên dưới để lưu danh bạ hoặc nhắn Zalo trao đổi dự án ngay.",
              ctaLabel: "Nhắn Zalo ngay",
              ctaUrl: "0901234567",
              ctaType: "zalo",
            },
          },
        ],
        "#0ea5e9",
        "visionos",
      ),
  },
  {
    id: "realEstate",
    nameKey: "templates.realEstate.name",
    descriptionKey: "templates.realEstate.description",
    accentColor: "#d97706",
    previewBg: "linear-gradient(145deg, #1c1917, #0c0a09)",
    previewText: "#fefce8",
    previewBorder: "rgba(251, 191, 36, 0.35)",
    createStarterBlocks: (title) =>
      decomposeStarterList(
        [
          {
            id: generateBlockId("title"),
            type: "title",
            label: "Tên Dự án BĐS",
            visible: true,
            x: -0.14,
            y: 0.44,
            z: 0.05,
            width: 0.72,
            height: 0.19,
            rotationY: 0,
            style: { accentColor: "#d97706", borderRadius: 16, opacity: 0.96 },
            content: {
              title: title || "The Horizon Residence",
              subtitle: "Căn hộ ven sông • Bàn giao Quý IV/2026",
            },
          },
          {
            id: generateBlockId("badge"),
            type: "badge",
            label: "Giá khởi điểm",
            visible: true,
            x: 0.42,
            y: 0.44,
            z: 0.09,
            width: 0.34,
            height: 0.13,
            rotationY: 0,
            style: { accentColor: "#d97706", borderRadius: 999, opacity: 1 },
            content: { badgeText: "Từ 4.8 Tỷ" },
          },
          {
            id: generateBlockId("info"),
            type: "info",
            label: "Thông số căn hộ",
            visible: true,
            x: -0.82,
            y: -0.02,
            z: 0.06,
            width: 0.56,
            height: 0.58,
            rotationY: 14,
            style: { accentColor: "#d97706", borderRadius: 16, opacity: 0.95 },
            content: {
              title: "Mặt bằng & Tiện ích",
              body: "Tầm nhìn trực diện công viên trung tâm và sông Sài Gòn.",
              bullets: [
                "Diện tích: 78m² — 125m² (2–3 PN)",
                "Hồ bơi vô cực tầng 32",
                "Chiết khấu thanh toán sớm 8%",
              ],
            },
          },
          {
            id: generateBlockId("cta"),
            type: "cta",
            label: "Đặt lịch xem nhà mẫu",
            visible: true,
            x: 0.82,
            y: -0.02,
            z: 0.08,
            width: 0.56,
            height: 0.58,
            rotationY: -14,
            style: { accentColor: "#d97706", borderRadius: 16, opacity: 0.95 },
            content: {
              title: "Tham quan nhà mẫu",
              body: "Đặt lịch tham quan riêng cùng chuyên viên tư vấn dự án.",
              ctaLabel: "Đặt lịch ngay",
              ctaUrl: "https://example.com",
              ctaType: "url",
            },
          },
        ],
        "#d97706",
        "visionos",
      ),
  },
];

export function getTemplateById(id: ThemePreset): TemplateDefinition {
  return (
    STUDIO_TEMPLATES.find((t) => t.id === id) ?? STUDIO_TEMPLATES[0]
  );
}
