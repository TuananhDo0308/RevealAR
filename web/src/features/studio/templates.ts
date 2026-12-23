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
        label: "Thẻ kính (Card)",
        visible: true,
        x: 0.72,
        y: 0,
        z: 0.06,
        width: 0.56,
        height: 0.48,
        rotationY: 0,
        style: { accentColor, borderRadius: 16, opacity: 0.94 },
        content: {
          title: "Thẻ nội dung",
          body: "Tùy chỉnh nội dung hoặc để trống làm khung nền.",
        },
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
