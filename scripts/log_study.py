#!/usr/bin/env python3
"""
AWS CLF学習記録自動化スクリプト
使用方法: python log_study.py [学習時間(分)]
"""

import os
import sys
from datetime import datetime
import subprocess

def create_daily_log(study_minutes=0):
    """今日の学習記録ファイルを作成"""
    today = datetime.now().strftime("%Y-%m-%d")
    log_dir = os.path.join(os.path.dirname(__file__), "..", "logs")
    log_file = os.path.join(log_dir, f"{today}.md")

    # テンプレートファイルから読み込み
    template_file = os.path.join(log_dir, "template.md")

    if not os.path.exists(log_file):
        with open(template_file, 'r', encoding='utf-8') as f:
            content = f.read()

        # テンプレートの日付を置換
        content = content.replace("YYYY-MM-DD", today)

        # 学習時間が指定されている場合は置換
        if study_minutes > 0:
            hours = study_minutes // 60
            minutes = study_minutes % 60
            time_str = f"{hours}時間{minutes}分" if hours > 0 else f"{minutes}分"
            content = content.replace("X時間Y分", time_str)

        with open(log_file, 'w', encoding='utf-8') as f:
            f.write(content)

        print(f"✅ 学習記録ファイルを作成しました: {log_file}")
    else:
        print(f"📝 今日の学習記録ファイルは既に存在します: {log_file}")

    return log_file

def git_commit_log(log_file, study_minutes):
    """Git commit for the study log"""
    try:
        # Git add
        subprocess.run(["git", "add", log_file], check=True)

        # Commit message
        hours = study_minutes // 60
        minutes = study_minutes % 60

        if hours > 0:
            time_msg = f"{hours}時間{minutes}分" if minutes > 0 else f"{hours}時間"
        else:
            time_msg = f"{minutes}分"

        commit_msg = f"📚 AWS CLF学習記録 ({time_msg}) - {datetime.now().strftime('%Y-%m-%d')}"

        subprocess.run(["git", "commit", "-m", commit_msg], check=True)
        print(f"✅ Git commit完了: {commit_msg}")

    except subprocess.CalledProcessError as e:
        print(f"❌ Git操作でエラーが発生しました: {e}")

def main():
    """メイン処理"""
    study_minutes = 0

    if len(sys.argv) > 1:
        try:
            study_minutes = int(sys.argv[1])
        except ValueError:
            print("❌ 学習時間は数値(分)で入力してください")
            sys.exit(1)

    # 学習記録ファイル作成
    log_file = create_daily_log(study_minutes)

    # Git commit (学習時間が指定されている場合)
    if study_minutes > 0:
        git_commit_log(log_file, study_minutes)
        print(f"🎯 {study_minutes}分の学習記録をGitに保存しました！")
    else:
        print("💡 学習時間を指定する場合: python log_study.py [分数]")

if __name__ == "__main__":
    main()