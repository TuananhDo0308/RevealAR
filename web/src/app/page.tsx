import Link from "next/link";
import { ArrowRight, Layers, QrCode, ScanLine, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="border-b">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2 font-semibold">
            <span className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <ScanLine className="size-4" />
            </span>
            <span>RevealAR</span>
          </Link>

          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" render={<Link href="/login" />}>
              Đăng nhập
            </Button>
            <Button size="sm" render={<Link href="/register" />}>
              Bắt đầu miễn phí
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center px-4 py-16 text-center sm:px-6">
        <Badge variant="secondary" className="mb-4 gap-1.5">
          <Sparkles className="size-3.5" />
          WebAR Spatial Cards SaaS
        </Badge>

        <h1 className="max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">
          Biến mọi bức ảnh, poster, menu thành thẻ AR không gian 3D
        </h1>

        <p className="mt-4 max-w-2xl text-base text-muted-foreground sm:text-lg">
          Upload ảnh mục tiêu, chọn template hoặc kéo thả thẻ thông tin ngay
          trên trình duyệt, xuất mã QR và để khách hàng quét trực tiếp không cần
          cài app.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button size="lg" render={<Link href="/register" />}>
            Tạo tài khoản miễn phí
            <ArrowRight className="size-4" />
          </Button>
          <Button
            size="lg"
            variant="outline"
            render={<Link href="/dashboard" />}
          >
            Vào Dashboard
          </Button>
        </div>

        <div className="mt-16 grid w-full gap-4 text-left sm:grid-cols-3">
          <Card>
            <CardHeader>
              <Layers className="mb-2 size-5 text-primary" />
              <CardTitle className="text-base">
                Template + Drag & Drop
              </CardTitle>
              <CardDescription>
                Chọn sẵn 4 mẫu thẻ đẹp chuẩn VisionOS/Heritage rồi tự do kéo thả
                vị trí và kích thước quanh bức ảnh.
              </CardDescription>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader>
              <ScanLine className="mb-2 size-5 text-primary" />
              <CardTitle className="text-base">
                WebAR Khử Rung 2 Tầng
              </CardTitle>
              <CardDescription>
                Quét trực tiếp trên Safari & Chrome di động, thẻ bám chắc không
                rung nhờ thuật toán chống rung 60 FPS.
              </CardDescription>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader>
              <QrCode className="mb-2 size-5 text-primary" />
              <CardTitle className="text-base">
                Xuất QR & Đo Lượt Quét
              </CardTitle>
              <CardDescription>
                Tự compile file nhận diện ảnh trên trình duyệt, tải QR đi in và
                theo dõi lượt quét theo thời gian thực.
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      </main>
    </div>
  );
}
