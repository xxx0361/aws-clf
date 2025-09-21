#!/usr/bin/env python3
"""
AWS CLF学習統計更新スクリプト
学習記録から統計情報を抽出してREADMEを更新
"""

import os
import re
from datetime import datetime, timedelta
import glob

def parse_study_logs():
    """学習記録ファイルから統計情報を抽出"""
    logs_dir = os.path.join(os.path.dirname(__file__), "..", "logs")
    log_files = glob.glob(os.path.join(logs_dir, "????-??-??.md"))

    total_minutes = 0
    study_days = 0
    completed_sections = 0
    recent_logs = []

    for log_file in sorted(log_files, reverse=True):
        with open(log_file, 'r', encoding='utf-8') as f:
            content = f.read()

        # 学習時間を抽出
        time_match = re.search(r'学習時間\*\*:\s*(\d+)時間(\d+)分|学習時間\*\*:\s*(\d+)分', content)
        if time_match:
            if time_match.group(1):  # X時間Y分の形式
                hours = int(time_match.group(1))
                minutes = int(time_match.group(2))
                total_minutes += hours * 60 + minutes
            elif time_match.group(3):  # X分の形式
                total_minutes += int(time_match.group(3))
            study_days += 1

        # 完了セクション数を抽出
        section_match = re.search(r'完了セクション\*\*:\s*(\d+)個', content)
        if section_match:
            sections = int(section_match.group(1))
            completed_sections = max(completed_sections, sections)

        # 最近の記録として追加（上位5件）
        if len(recent_logs) < 5:
            date = os.path.basename(log_file).replace('.md', '')
            recent_logs.append(f"- [{date}](logs/{date}.md)")

    return {
        'total_hours': total_minutes // 60,
        'total_minutes': total_minutes % 60,
        'study_days': study_days,
        'completed_sections': completed_sections,
        'recent_logs': recent_logs
    }

def update_readme(stats):
    """READMEファイルを更新"""
    readme_path = os.path.join(os.path.dirname(__file__), "..", "README.md")

    with open(readme_path, 'r', encoding='utf-8') as f:
        content = f.read()

    # 統計情報を更新
    total_time = f"{stats['total_hours']}時間{stats['total_minutes']}分" if stats['total_hours'] > 0 else f"{stats['total_minutes']}分"

    content = re.sub(r'- 総学習時間: .*', f"- 総学習時間: {total_time}", content)
    content = re.sub(r'- 学習日数: .*', f"- 学習日数: {stats['study_days']}日", content)
    content = re.sub(r'- 完了セクション: .*', f"- 完了セクション: {stats['completed_sections']}個", content)

    # 最近の学習記録セクションを更新
    recent_section = "## 🗓️ 最近の学習記録\n\n"
    if stats['recent_logs']:
        recent_section += "\n".join(stats['recent_logs']) + "\n"
    else:
        recent_section += "まだ学習記録がありません。\n"

    content = re.sub(r'## 🗓️ 最近の学習記録.*?(?=##|$)', recent_section, content, flags=re.DOTALL)

    with open(readme_path, 'w', encoding='utf-8') as f:
        f.write(content)

    print(f"✅ README.mdを更新しました")
    print(f"📊 総学習時間: {total_time}")
    print(f"📊 学習日数: {stats['study_days']}日")
    print(f"📊 完了セクション: {stats['completed_sections']}個")

def main():
    """メイン処理"""
    stats = parse_study_logs()
    update_readme(stats)

if __name__ == "__main__":
    main()