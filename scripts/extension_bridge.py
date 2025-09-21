#!/usr/bin/env python3
"""
ブラウザ拡張機能とGitシステムを連携するブリッジスクリプト
拡張機能からのJSONファイルを監視してGitコミットを実行
"""

import os
import json
import time
import glob
from datetime import datetime
import subprocess
import shutil

def monitor_downloads():
    """ダウンロードフォルダを監視してログファイルを処理"""
    # Edge/Chromeどちらでも対応
    possible_dirs = [
        os.path.expanduser("~/Downloads"),
        os.path.expanduser("~/Downloads"),  # Edge用
        "C:\\Users\\shink\\Downloads"       # 直接指定
    ]

    downloads_dir = None
    for dir_path in possible_dirs:
        if os.path.exists(dir_path):
            downloads_dir = dir_path
            break

    if not downloads_dir:
        downloads_dir = os.path.expanduser("~/Downloads")
    processed_files = set()

    print("🔍 ブラウザ拡張機能からのログファイルを監視中...")

    while True:
        # aws-clf-log-*.jsonファイルを検索
        log_files = glob.glob(os.path.join(downloads_dir, "aws-clf-log-*.json"))

        for log_file in log_files:
            if log_file not in processed_files:
                try:
                    process_log_file(log_file)
                    processed_files.add(log_file)
                except Exception as e:
                    print(f"❌ ログファイル処理エラー: {e}")

        time.sleep(5)  # 5秒ごとにチェック

def process_log_file(log_file):
    """ログファイルを処理してGitコミットを実行"""
    print(f"📁 ログファイルを処理中: {os.path.basename(log_file)}")

    # JSONファイルを読み込み
    with open(log_file, 'r', encoding='utf-8') as f:
        log_data = json.load(f)

    duration_minutes = log_data.get('duration', 0)
    log_date = log_data.get('date')

    if duration_minutes > 0:
        # 既存のPythonスクリプトを実行
        script_dir = os.path.dirname(__file__)
        log_script = os.path.join(script_dir, "log_study.py")

        try:
            # log_study.pyを実行
            result = subprocess.run([
                "python", log_script, str(duration_minutes)
            ], capture_output=True, text=True, cwd=os.path.dirname(script_dir))

            if result.returncode == 0:
                print(f"✅ {duration_minutes}分の学習記録をGitに保存しました")

                # 統計更新スクリプトも実行
                update_script = os.path.join(script_dir, "update_stats.py")
                subprocess.run(["python", update_script], cwd=os.path.dirname(script_dir))

            else:
                print(f"❌ Git保存エラー: {result.stderr}")

        except Exception as e:
            print(f"❌ スクリプト実行エラー: {e}")

    # 処理済みファイルを削除
    try:
        os.remove(log_file)
        print(f"🗑️ 処理済みログファイルを削除: {os.path.basename(log_file)}")
    except Exception as e:
        print(f"⚠️ ファイル削除警告: {e}")

def create_native_messaging_host():
    """Native Messaging Host設定を作成（オプション）"""
    host_config = {
        "name": "com.aws_clf.study_logger",
        "description": "AWS CLF Study Logger Native Host",
        "path": os.path.abspath(__file__),
        "type": "stdio",
        "allowed_origins": [
            "chrome-extension://extension-id-here/"
        ]
    }

    # Windows用設定ファイルパス
    config_dir = os.path.expanduser("~/AppData/Local/Google/Chrome/User Data/NativeMessagingHosts")
    os.makedirs(config_dir, exist_ok=True)

    config_file = os.path.join(config_dir, "com.aws_clf.study_logger.json")

    with open(config_file, 'w') as f:
        json.dump(host_config, f, indent=2)

    print(f"📝 Native Messaging Host設定を作成: {config_file}")

def main():
    """メイン処理"""
    print("🚀 AWS CLF学習記録ブリッジを開始")
    print("💡 Ctrl+Cで終了")

    try:
        monitor_downloads()
    except KeyboardInterrupt:
        print("\n👋 ブリッジを終了します")

if __name__ == "__main__":
    main()