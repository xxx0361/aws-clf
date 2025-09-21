#!/usr/bin/env python3
"""
簡単なアイコン作成スクリプト
PIL（Pillow）を使用してアイコンを生成
"""

try:
    from PIL import Image, ImageDraw, ImageFont
    import os

    def create_icon(size, filename):
        # 背景色（AWS オレンジ）
        bg_color = "#FF9900"
        text_color = "white"

        # 画像作成
        img = Image.new('RGB', (size, size), bg_color)
        draw = ImageDraw.Draw(img)

        # テキスト描画
        text = "📚"
        font_size = size // 2

        try:
            # システムフォントを使用
            font = ImageFont.truetype("arial.ttf", font_size)
        except:
            # フォントが見つからない場合はデフォルト
            font = ImageFont.load_default()

        # テキスト位置計算
        bbox = draw.textbbox((0, 0), text, font=font)
        text_width = bbox[2] - bbox[0]
        text_height = bbox[3] - bbox[1]

        x = (size - text_width) // 2
        y = (size - text_height) // 2

        # テキスト描画
        draw.text((x, y), text, fill=text_color, font=font)

        # 保存
        img.save(filename)
        print(f"✅ アイコン作成: {filename}")

    # アイコンサイズ別に作成
    sizes = [16, 48, 128]
    for size in sizes:
        create_icon(size, f"icon-{size}.png")

    print("🎨 すべてのアイコンを作成しました！")

except ImportError:
    print("❌ Pillowがインストールされていません")
    print("📦 インストール: pip install Pillow")

except Exception as e:
    print(f"❌ アイコン作成エラー: {e}")